import Stripe from 'stripe';
import { createHash } from 'node:crypto';
import { cookieToken, createMemberService, privateHeaders } from './member-access.mjs';
import { priceCatalog, selectedFilters } from './shop-catalog.mjs';

export const ORIGIN = 'https://smara.online';
export const mountainPrices = env => priceCatalog(env)['mountain-mandala'] ?? {};
export const reply = (statusCode, body) => ({ statusCode, headers: privateHeaders, body: JSON.stringify(body) });

export function createBillingServices(env = process.env, fetcher = fetch) {
  const auth = createMemberService({ url: env.SUPABASE_URL, key: env.SUPABASE_PUBLISHABLE_KEY, fetcher });
  const databaseKey = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;
  const configured = auth.configured && !!databaseKey && !!env.STRIPE_SECRET_KEY && env.STRIPE_BILLING_ENABLED === 'true';
  const stripe = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY, { maxNetworkRetries: 2, timeout: 10000 }) : null;
  async function database(path, options = {}) {
    const response = await fetcher(`${env.SUPABASE_URL}/rest/v1/${path}`, {
      ...options, signal: AbortSignal.timeout(10000), cache: 'no-store',
      headers: { apikey: databaseKey, ...(databaseKey?.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${databaseKey}` }), 'Content-Type': 'application/json', ...options.headers },
    });
    if (!response.ok) throw new Error('Database request failed');
    const body = await response.text();
    return body.trim() ? JSON.parse(body) : null;
  }
  async function customer(userId) {
    const query = `stripe_customers?user_id=eq.${encodeURIComponent(userId)}&select=customer_id`;
    const existing = await database(query);
    if (existing[0]) return existing[0].customer_id;
    const created = await stripe.customers.create({ metadata: { smara_user_id: userId } }, { idempotencyKey: `smara-customer-${userId}` });
    await database('stripe_customers?on_conflict=user_id', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ user_id: userId, customer_id: created.id }) });
    const stored = await database(query);
    if (!stored[0]) throw new Error('Customer not saved');
    return stored[0].customer_id;
  }
  return { env, auth, stripe, configured, database, customer };
}

// The browser never supplies Stripe prices, totals, customer IDs or access grants.
export function createBillingHandler(services) {
  return async event => {
    if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
    if (event.headers?.origin !== ORIGIN) return reply(403, { error: 'Request not allowed' });
    if (!services.configured) return reply(503, { error: 'Payments are being set up. Please check back shortly.' });
    const token = cookieToken(event.headers?.cookie);
    const user = await services.auth.user(token);
    if (!user) return reply(401, { error: 'Please sign in first.' });
    let body;
    try { if ((event.body?.length ?? 0) > 2048) throw new Error(); body = JSON.parse(event.body || '{}'); if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error(); }
    catch { return reply(400, { error: 'Invalid request' }); }
    if (!['add', 'manage', 'purchase', 'status'].includes(body.action)) return reply(400, { error: 'Invalid request' });
    try {
      if (body.action === 'status') {
        if (typeof body.session !== 'string' || !/^cs_[A-Za-z0-9_]{5,240}$/.test(body.session)) return reply(400, { error: 'Invalid order' });
        const session = await services.stripe.checkout.sessions.retrieve(body.session);
        const customers = await services.database(`stripe_customers?user_id=eq.${encodeURIComponent(user.id)}&select=customer_id`);
        const customer = typeof session.customer === 'string' ? session.customer : session.customer?.id;
        if (!customers?.[0] || customer !== customers[0].customer_id || session.client_reference_id !== user.id) return reply(403, { error: 'This order does not belong to your account.' });
        const slugs = sessionFilters(session);
        if (!slugs || session.mode !== 'payment') return reply(400, { error: 'Invalid order' });
        const owned = await services.auth.filters(token, user);
        if (!owned) throw new Error('Collection unavailable');
        const paid = session.payment_status === 'paid' && session.status === 'complete';
        return reply(200, { status: paid && slugs.every(slug => owned.includes(slug)) ? 'ready' : session.status === 'expired' ? 'cancelled' : 'pending', filters: slugs });
      }
      const currency = body.currency ?? 'sgd';
      const catalog = priceCatalog(services.env);
      let slugs, lineItems;
      if (body.action === 'purchase') {
        slugs = selectedFilters(body);
        if (!slugs || !['sgd', 'usd'].includes(currency) || services.env.STRIPE_CHECKOUT_ENABLED !== 'true' || services.env.STRIPE_CART_ENABLED !== 'true' || slugs.some(slug => !catalog[slug]?.[currency])) return reply(409, { error: 'One or more selected filters are not available in this currency yet.' });
        const owned = await services.auth.filters(token, user);
        if (!owned) return reply(503, { error: 'Your collection could not be checked. Please try again.' });
        if (slugs.some(slug => owned.includes(slug))) return reply(409, { error: 'A selected filter is already in your collection. Please remove it from your cart.' });
        if (new Set(slugs.map(slug => catalog[slug][currency])).size !== slugs.length) return reply(409, { error: 'The selected filter prices need to be updated. Please try again later.' });
        const prices = await Promise.all(slugs.map(slug => services.stripe.prices.retrieve(catalog[slug][currency])));
        if (prices.some(price => !price.active || price.recurring || price.type === 'recurring' || !Number.isSafeInteger(price.unit_amount) || price.unit_amount <= 0 || price.currency !== currency)) return reply(409, { error: 'A selected price is unavailable. Please refresh your cart.' });
        lineItems = slugs.map(slug => ({ price: catalog[slug][currency], quantity: 1 }));
      }
      const customer = await services.customer(user.id);
      if (body.action === 'manage') {
        const portal = await services.stripe.billingPortal.sessions.create({ customer, return_url: `${ORIGIN}/account/`, ...(services.env.STRIPE_PORTAL_CONFIGURATION_ID ? { configuration: services.env.STRIPE_PORTAL_CONFIGURATION_ID } : {}) });
        return reply(200, { url: portal.url });
      }
      const params = body.action === 'add' ? {
        mode: 'setup', customer, currency: 'sgd', allowed_payment_method_types: ['card'],
        managed_payments: { enabled: false },
        setup_intent_data: { usage: 'on_session' },
        custom_text: { submit: { message: 'Save this payment method for future purchases you choose to make from SMARA. No charge is made now.' } },
        success_url: `${ORIGIN}/account/?payment_method=saved`, cancel_url: `${ORIGIN}/account/`,
      } : {
        mode: 'payment', customer, allowed_payment_method_types: ['card'], line_items: lineItems,
        managed_payments: { enabled: false },
        saved_payment_method_options: { payment_method_save: 'enabled', payment_method_remove: 'enabled' },
        client_reference_id: user.id, metadata: { smara_filters: JSON.stringify(slugs) },
        success_url: `${ORIGIN}/my-filters/?purchase=processing&session_id={CHECKOUT_SESSION_ID}`, cancel_url: `${ORIGIN}/cart/?checkout=cancelled`,
      };
      const requestHash = createHash('sha256').update(JSON.stringify(params)).digest('hex').slice(0, 24);
      const session = await services.stripe.checkout.sessions.create(params, { idempotencyKey: `smara-${body.action}-${user.id}-${requestHash}-${Math.floor(Date.now() / 600000)}` });
      return reply(200, { url: session.url });
    } catch { return reply(503, { error: 'We couldn’t open Stripe. Please try again shortly.' }); }
  };
}
function sessionFilters(session) {
  try { return selectedFilters({ filters: session.metadata?.smara_filters ? JSON.parse(session.metadata.smara_filters) : [session.metadata?.smara_filter] }); }
  catch { return null; }
}
export function createWebhookHandler(services) {
  return async event => {
    if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
    if (!services.configured || !services.env.STRIPE_WEBHOOK_SECRET) return reply(503, { error: 'Payments not configured' });
    let notification;
    try {
      const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64') : Buffer.from(event.body || '', 'utf8');
      if (raw.length > 1048576) return reply(413, { error: 'Payload too large' });
      notification = services.stripe.webhooks.constructEvent(raw, event.headers?.['stripe-signature'], services.env.STRIPE_WEBHOOK_SECRET);
    } catch { return reply(400, { error: 'Invalid signature' }); }
    try {
      const object = notification.data.object;
      if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(notification.type)) {
        const session = await services.stripe.checkout.sessions.retrieve(object.id, { expand: ['payment_intent.latest_charge'] });
        if (session.mode !== 'payment' || session.payment_status !== 'paid' || session.status !== 'complete') return reply(200, { received: true });
        const slugs = sessionFilters(session);
        if (!slugs || !session.customer || !['sgd', 'usd'].includes(session.currency)) return reply(200, { received: true });
        const lines = await services.stripe.checkout.sessions.listLineItems(session.id, { limit: 100 });
        const items = lines.data ?? [];
        const catalog = priceCatalog(services.env);
        if (lines.has_more || items.length !== slugs.length || !(session.amount_total > 0)) throw new Error('Invalid line items');
        const grants = slugs.map(slug => {
          const expected = catalog[slug]?.[session.currency];
          if (!expected || slugs.filter(other => catalog[other]?.[session.currency] === expected).length !== 1) throw new Error('Ambiguous price');
          const item = items.find(item => item.price?.id === expected);
          if (!item || item.quantity !== 1 || item.currency !== session.currency || !Number.isSafeInteger(item.amount_total) || item.amount_total <= 0) throw new Error('Unexpected price');
          return { filter_slug: slug, price_id: expected, amount_total: item.amount_total };
        });
        if (new Set(items.map(item => item.price?.id)).size !== items.length || grants.reduce((sum, item) => sum + item.amount_total, 0) !== session.amount_total) throw new Error('Amount mismatch');
        const intent = session.payment_intent;
        if (!intent || typeof intent !== 'object' || !intent.latest_charge || typeof intent.latest_charge !== 'object') throw new Error('Incomplete payment');
        const charge = intent.latest_charge;
        if (charge.refunded || charge.disputed || charge.amount_refunded > 0) await services.database('rpc/block_smara_payment', { method: 'POST', body: JSON.stringify({ p_intent: intent.id, p_reason: charge.disputed ? 'disputed' : 'refunded' }) });
        await services.database('rpc/record_smara_cart', { method: 'POST', body: JSON.stringify({ p_session: session.id, p_customer: typeof session.customer === 'string' ? session.customer : session.customer.id, p_intent: intent.id, p_items: grants, p_amount: session.amount_total, p_currency: session.currency }) });
      } else if (notification.type === 'charge.refunded' || notification.type === 'charge.dispute.created') {
        const charge = notification.type === 'charge.refunded' ? object : await services.stripe.charges.retrieve(object.charge);
        // A charge-level refund/dispute blocks the order, including every item in a cart.
        if (charge.payment_intent && (charge.refunded || charge.disputed || charge.amount_refunded > 0)) await services.database('rpc/block_smara_payment', { method: 'POST', body: JSON.stringify({ p_intent: typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent.id, p_reason: charge.disputed ? 'disputed' : 'refunded' }) });
      }
      return reply(200, { received: true });
    } catch { return reply(503, { error: 'Delivery could not be completed; retry required' }); }
  };
}
