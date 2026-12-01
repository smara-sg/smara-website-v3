import Stripe from 'stripe';
import { cookieToken, createMemberService, privateHeaders } from './member-access.mjs';

export const ORIGIN = 'https://smara.online';
export const mountainPrices = env => ({ sgd: env.STRIPE_MOUNTAIN_PRICE_ID, usd: env.STRIPE_MOUNTAIN_USD_PRICE_ID });
export const reply = (statusCode, body) => ({ statusCode, headers: privateHeaders, body: JSON.stringify(body) });

export function createBillingServices(env = process.env, fetcher = fetch) {
  const auth = createMemberService({ url: env.SUPABASE_URL, key: env.SUPABASE_PUBLISHABLE_KEY, fetcher });
  const configured = auth.configured && !!env.SUPABASE_SERVICE_ROLE_KEY && !!env.STRIPE_SECRET_KEY && env.STRIPE_BILLING_ENABLED === 'true';
  const stripe = env.STRIPE_SECRET_KEY ? new Stripe(env.STRIPE_SECRET_KEY, { maxNetworkRetries: 2, timeout: 10000 }) : null;
  async function database(path, options = {}) {
    const response = await fetcher(`${env.SUPABASE_URL}/rest/v1/${path}`, {
      ...options, signal: AbortSignal.timeout(10000), cache: 'no-store',
      headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`, 'Content-Type': 'application/json', ...options.headers },
    });
    if (!response.ok) throw new Error('Database request failed');
    return response.status === 204 ? null : response.json();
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

export function createBillingHandler(services) {
  return async event => {
    if (event.httpMethod !== 'POST') return reply(405, { error: 'Method not allowed' });
    if (event.headers?.origin !== ORIGIN) return reply(403, { error: 'Request not allowed' });
    if (!services.configured) return reply(503, { error: 'Payments are being set up. Please check back shortly.' });
    const token = cookieToken(event.headers?.cookie);
    const user = await services.auth.user(token);
    if (!user) return reply(401, { error: 'Please sign in first.' });
    let body;
    try { if ((event.body?.length ?? 0) > 2048) throw new Error(); body = JSON.parse(event.body || '{}'); }
    catch { return reply(400, { error: 'Invalid request' }); }
    if (!['add', 'manage', 'purchase'].includes(body.action)) return reply(400, { error: 'Invalid request' });
    try {
      const currency = body.currency ?? 'sgd';
      const priceId = ['sgd', 'usd'].includes(currency) ? mountainPrices(services.env)[currency] : undefined;
      if (body.action === 'purchase') {
        if (body.filter !== 'mountain-mandala' || !priceId || services.env.STRIPE_CHECKOUT_ENABLED !== 'true') return reply(409, { error: 'This filter is not available to purchase yet.' });
        const owned = await services.auth.filters(token, user);
        if (!owned) return reply(503, { error: 'Your collection could not be checked. Please try again.' });
        if (owned.includes(body.filter)) return reply(409, { error: 'This filter is already in your collection.' });
      }
      const customer = await services.customer(user.id);
      const bucket = Math.floor(Date.now() / 600000);
      if (body.action === 'manage') {
        const portal = await services.stripe.billingPortal.sessions.create({ customer, return_url: `${ORIGIN}/account/`, ...(services.env.STRIPE_PORTAL_CONFIGURATION_ID ? { configuration: services.env.STRIPE_PORTAL_CONFIGURATION_ID } : {}) });
        return reply(200, { url: portal.url });
      }
      const params = body.action === 'add' ? {
        mode: 'setup', customer, currency: 'sgd', payment_method_types: ['card'],
        setup_intent_data: { usage: 'on_session' },
        custom_text: { submit: { message: 'Save this payment method for future purchases you choose to make from SMARA. No charge is made now.' } },
        success_url: `${ORIGIN}/account/?payment_method=saved`, cancel_url: `${ORIGIN}/account/`,
      } : {
        mode: 'payment', customer, payment_method_types: ['card'],
        line_items: [{ price: priceId, quantity: 1 }],
        saved_payment_method_options: { payment_method_save: 'enabled', payment_method_remove: 'enabled' },
        client_reference_id: user.id, metadata: { smara_filter: 'mountain-mandala' },
        success_url: `${ORIGIN}/my-filters/?purchase=processing`, cancel_url: `${ORIGIN}/buy-your-own/`,
      };
      const session = await services.stripe.checkout.sessions.create(params, { idempotencyKey: `smara-${body.action}-${user.id}-${priceId ?? 'setup'}-${bucket}` });
      return reply(200, { url: session.url });
    } catch { return reply(503, { error: 'We couldn’t open Stripe. Please try again shortly.' }); }
  };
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
        const session = await services.stripe.checkout.sessions.retrieve(object.id, { expand: ['line_items', 'payment_intent.latest_charge'] });
        if (session.mode !== 'payment' || session.payment_status !== 'paid' || session.status !== 'complete') return reply(200, { received: true });
        const items = session.line_items?.data ?? [];
        const expectedPrice = mountainPrices(services.env)[session.currency];
        if (!expectedPrice || session.metadata?.smara_filter !== 'mountain-mandala' || items.length !== 1 || items[0].price?.id !== expectedPrice || items[0].quantity !== 1 || !(session.amount_total > 0) || !session.customer) return reply(200, { received: true });
        const intent = session.payment_intent;
        if (!intent || typeof intent !== 'object' || !intent.latest_charge || typeof intent.latest_charge !== 'object') throw new Error('Incomplete payment');
        const charge = intent.latest_charge;
        if (charge.refunded || charge.disputed) {
          await services.database('rpc/block_smara_payment', { method: 'POST', body: JSON.stringify({ p_intent: intent.id, p_reason: charge.refunded ? 'refunded' : 'disputed' }) });
        }
        await services.database('rpc/record_smara_purchase', { method: 'POST', body: JSON.stringify({ p_session: session.id, p_customer: typeof session.customer === 'string' ? session.customer : session.customer.id, p_intent: intent.id, p_filter: 'mountain-mandala', p_price: items[0].price.id, p_amount: session.amount_total, p_currency: session.currency }) });
      } else if (notification.type === 'charge.refunded' || notification.type === 'charge.dispute.created') {
        const charge = notification.type === 'charge.refunded' ? object : await services.stripe.charges.retrieve(object.charge);
        if (charge.payment_intent && (charge.refunded || charge.disputed)) await services.database('rpc/block_smara_payment', { method: 'POST', body: JSON.stringify({ p_intent: typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.payment_intent.id, p_reason: charge.refunded ? 'refunded' : 'disputed' }) });
      }
      return reply(200, { received: true });
    } catch { return reply(503, { error: 'Delivery could not be completed; retry required' }); }
  };
}
