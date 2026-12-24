import assert from 'node:assert/strict';
import test from 'node:test';
import Stripe from 'stripe';
import { createBillingHandler, createBillingServices, createWebhookHandler, ORIGIN } from '../netlify/lib/billing.mjs';
import { SESSION_COOKIE } from '../netlify/lib/member-access.mjs';

const token = 'a-valid-session-token-for-tests';
const stripeSigner = new Stripe('sk_test_placeholder');
test('server database requests use modern secret keys only as apikey, with legacy JWT compatibility', async () => {
  for (const modern of [true, false]) {
    const databaseKey = modern ? 'sb_secret_test_only_placeholder' : 'legacy-service-role-placeholder';
    const env = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', STRIPE_SECRET_KEY: 'sk_test_placeholder', STRIPE_BILLING_ENABLED: 'true', [modern ? 'SUPABASE_SECRET_KEY' : 'SUPABASE_SERVICE_ROLE_KEY']: databaseKey };
    const calls = [];
    const services = createBillingServices(env, async (url, options) => { calls.push({ url, options }); return new Response('[]'); });
    assert.equal(services.configured, true);
    await services.database('stripe_customers?select=customer_id');
    assert.equal(calls[0].options.headers.apikey, databaseKey);
    assert.equal(calls[0].options.headers.Authorization, modern ? undefined : `Bearer ${databaseKey}`);
  }
});
test('a new customer is persisted when PostgREST returns an empty 201 response', async () => {
  const env = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', SUPABASE_SECRET_KEY: 'sb_secret_test_only_placeholder', STRIPE_SECRET_KEY: 'sk_test_placeholder', STRIPE_BILLING_ENABLED: 'true' };
  let stored = false;
  let created = 0;
  const services = createBillingServices(env, async (_url, options) => {
    if (options.method === 'POST') {
      assert.match(options.headers.Prefer, /return=minimal/);
      assert.deepEqual(JSON.parse(options.body), { user_id: 'user-new', customer_id: 'cus_new' });
      stored = true;
      return new Response(null, { status: 201 });
    }
    return Response.json(stored ? [{ customer_id: 'cus_new' }] : []);
  });
  services.stripe.customers.create = async () => { created++; return { id: 'cus_new' }; };
  assert.equal(await services.customer('user-new'), 'cus_new');
  assert.equal(await services.customer('user-new'), 'cus_new');
  assert.equal(created, 1);
});
test('billing stays inactive until explicitly enabled, even when credentials are present', () => {
  const env = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', SUPABASE_SERVICE_ROLE_KEY: 'server-test-placeholder', STRIPE_SECRET_KEY: 'sk_test_placeholder' };
  assert.equal(createBillingServices(env).configured, false);
  assert.equal(createBillingServices({ ...env, STRIPE_BILLING_ENABLED: 'true' }).configured, true);
});
function fixture() {
  const calls = [];
  const services = {
    configured: true,
    env: { STRIPE_MOUNTAIN_PRICE_ID: 'price_mountain', STRIPE_CHECKOUT_ENABLED: 'true', STRIPE_CART_ENABLED: 'true', STRIPE_WEBHOOK_SECRET: 'whsec_test_only' },
    auth: { user: async value => value === token ? { id: 'user-a' } : null, filters: async () => ['moonlit-mandala'] },
    customer: async user => { assert.equal(user, 'user-a'); return 'cus_authoritative'; },
    database: async (path, options) => calls.push({ path, body: JSON.parse(options.body) }),
    stripe: {
      webhooks: stripeSigner.webhooks,
      prices: { retrieve: async id => ({ id, active: true, unit_amount: 1000, currency: id.endsWith('_usd') ? 'usd' : 'sgd' }) },
      checkout: { sessions: {
        create: async (params, options) => { calls.push({ params, options }); return { url: 'https://checkout.stripe.com/c/pay/example' }; },
        listLineItems: async () => ({ data: [{ quantity: 1, price: { id: 'price_mountain' }, amount_total: 1000, currency: 'sgd' }], has_more: false }),
        retrieve: async () => ({ id: 'cs_paid', mode: 'payment', status: 'complete', payment_status: 'paid', customer: 'cus_authoritative', amount_total: 1000, currency: 'sgd', metadata: { smara_filter: 'mountain-mandala' }, line_items: { data: [{ quantity: 1, price: { id: 'price_mountain' }, amount_total: 1000, currency: 'sgd' }] }, payment_intent: { id: 'pi_paid', latest_charge: { id: 'ch_paid', refunded: false, disputed: false } } }),
      } },
      billingPortal: { sessions: { create: async params => { calls.push({ params }); return { url: 'https://billing.stripe.com/example' }; } } },
      charges: { retrieve: async () => ({ payment_intent: 'pi_disputed', disputed: true }) },
    },
  };
  const request = body => ({ httpMethod: 'POST', headers: { origin: ORIGIN, cookie: `${SESSION_COOKIE}=${token}` }, body: JSON.stringify(body) });
  const webhook = (type, object = { id: 'cs_paid' }) => {
    const body = JSON.stringify({ id: 'evt_example', type, data: { object } });
    return { httpMethod: 'POST', headers: { 'stripe-signature': stripeSigner.webhooks.generateTestHeaderString({ payload: body, secret: services.env.STRIPE_WEBHOOK_SECRET }) }, body };
  };
  return { services, calls, request, webhook };
}

test('billing rejects cross-site requests and unauthenticated customers before opening Stripe', async () => {
  const { services, calls, request } = fixture();
  const handler = createBillingHandler(services);
  assert.equal((await handler({ ...request({ action: 'add' }), headers: { origin: 'https://other.example' } })).statusCode, 403);
  assert.equal((await handler({ ...request({ action: 'add' }), headers: { origin: ORIGIN } })).statusCode, 401);
  assert.equal(calls.length, 0);
});
test('the server chooses the customer and price; browser overrides cannot change checkout', async () => {
  const { services, calls, request } = fixture();
  const result = await createBillingHandler(services)(request({ action: 'purchase', filter: 'mountain-mandala', customer: 'cus_attacker', price: 'price_free', user_id: 'victim', amount: 1 }));
  assert.equal(result.statusCode, 200);
  assert.equal(calls[0].params.customer, 'cus_authoritative');
  assert.deepEqual(calls[0].params.line_items, [{ price: 'price_mountain', quantity: 1 }]);
  assert.equal(calls[0].params.client_reference_id, 'user-a');
  assert.equal(calls[0].params.saved_payment_method_options.payment_method_save, 'enabled');
  assert.deepEqual(calls[0].params.managed_payments, { enabled: false });
  assert.deepEqual(calls[0].params.allowed_payment_method_types, ['card']);
  assert.equal(calls[0].params.payment_method_types, undefined);
  assert.equal(calls[0].params.payment_intent_data, undefined);
});
test('checkout retries reuse a key only while the complete Stripe request is unchanged', async t => {
  t.mock.method(Date, 'now', () => 1798000000000);
  const { services, calls, request } = fixture();
  const handler = createBillingHandler(services);
  const purchase = request({ action: 'purchase', filter: 'mountain-mandala' });
  await handler(purchase);
  await handler(purchase);
  assert.equal(calls[0].options.idempotencyKey, calls[1].options.idempotencyKey);
  services.customer = async () => 'cus_corrected_mapping';
  await handler(purchase);
  assert.notEqual(calls[0].options.idempotencyKey, calls[2].options.idempotencyKey);
});
test('free gifts, unfinished products, existing purchases and disabled checkout cannot be charged', async () => {
  const { services, calls, request } = fixture();
  const handler = createBillingHandler(services);
  for (const filter of ['moonlit-mandala', 'waterfall-kingfisher', 'unknown']) assert.equal((await handler(request({ action: 'purchase', filter }))).statusCode, 409);
  services.auth.filters = async () => ['mountain-mandala'];
  assert.equal((await handler(request({ action: 'purchase', filter: 'mountain-mandala' }))).statusCode, 409);
  services.env.STRIPE_CHECKOUT_ENABLED = 'false';
  assert.equal((await handler(request({ action: 'purchase', filter: 'mountain-mandala' }))).statusCode, 409);
  assert.equal(calls.length, 0);
});
test('saving a payment method uses setup mode without a charge or off-session billing', async () => {
  const { services, calls, request } = fixture();
  assert.equal((await createBillingHandler(services)(request({ action: 'add' }))).statusCode, 200);
  assert.equal(calls[0].params.mode, 'setup');
  assert.deepEqual(calls[0].params.managed_payments, { enabled: false });
  assert.deepEqual(calls[0].params.allowed_payment_method_types, ['card']);
  assert.equal(calls[0].params.payment_method_types, undefined);
  assert.equal(calls[0].params.setup_intent_data.usage, 'on_session');
  assert.equal(calls[0].params.line_items, undefined);
  assert.match(calls[0].params.custom_text.submit.message, /No charge is made now/);
});
test('SGD and USD map to separate owner-configured prices; other currencies are rejected', async () => {
  const { services, calls, request } = fixture();
  services.env.STRIPE_MOUNTAIN_USD_PRICE_ID = 'price_mountain_usd';
  const handler = createBillingHandler(services);
  assert.equal((await handler(request({ action: 'purchase', filter: 'mountain-mandala', currency: 'usd' }))).statusCode, 200);
  assert.deepEqual(calls[0].params.line_items, [{ price: 'price_mountain_usd', quantity: 1 }]);
  assert.equal((await handler(request({ action: 'purchase', filter: 'mountain-mandala', currency: 'eur' }))).statusCode, 409);
  assert.equal(calls.length, 1);
});
test('payment-method management always returns to the account on SMARA', async () => {
  const { services, calls, request } = fixture();
  await createBillingHandler(services)(request({ action: 'manage', return_url: 'https://other.example' }));
  assert.equal(calls[0].params.return_url, ORIGIN + '/account/');
});
test('webhooks reject forged or stale signatures and changed raw payloads', async () => {
  const { services, calls, webhook } = fixture();
  const handler = createWebhookHandler(services);
  const event = webhook('checkout.session.completed');
  assert.equal((await handler({ ...event, body: event.body + ' ' })).statusCode, 400);
  assert.equal((await handler({ ...event, headers: { 'stripe-signature': stripeSigner.webhooks.generateTestHeaderString({ payload: event.body, secret: services.env.STRIPE_WEBHOOK_SECRET, timestamp: 1 }) } })).statusCode, 400);
  assert.equal(calls.length, 0);
});
test('signed checkout notifications re-check Stripe and pass only the customer mapping to the purchase grant', async () => {
  const { services, calls, webhook } = fixture();
  assert.equal((await createWebhookHandler(services)(webhook('checkout.session.completed', { id: 'cs_paid', metadata: { user_id: 'victim' } }))).statusCode, 200);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, 'rpc/record_smara_cart');
  assert.equal(calls[0].body.p_customer, 'cus_authoritative');
  assert.equal(calls[0].body.user_id, undefined);
});
test('unpaid and setup sessions never grant a filter', async () => {
  for (const overrides of [{ payment_status: 'unpaid' }, { mode: 'setup' }]) {
    const { services, calls, webhook } = fixture();
    const original = services.stripe.checkout.sessions.retrieve;
    services.stripe.checkout.sessions.retrieve = async () => ({ ...await original(), ...overrides });
    assert.equal((await createWebhookHandler(services)(webhook('checkout.session.completed'))).statusCode, 200);
    assert.equal(calls.length, 0);
  }
});
test('wrong-price paid sessions fail closed and request webhook retry', async () => {
  const { services, calls, webhook } = fixture();
  services.stripe.checkout.sessions.listLineItems = async () => ({ data: [{ quantity: 1, price: { id: 'price_wrong' }, amount_total: 1000, currency: 'sgd' }] });
  assert.equal((await createWebhookHandler(services)(webhook('checkout.session.completed'))).statusCode, 503);
  assert.equal(calls.length, 0);
});
test('database delivery failures ask Stripe to retry instead of acknowledging a lost purchase', async () => {
  const { services, webhook } = fixture();
  services.database = async () => { throw new Error('Unavailable'); };
  assert.equal((await createWebhookHandler(services)(webhook('checkout.session.completed'))).statusCode, 503);
});
test('refunded purchases are blocked before grant and disputes are looked up on Stripe', async () => {
  const { services, calls, webhook } = fixture();
  const original = services.stripe.checkout.sessions.retrieve;
  services.stripe.checkout.sessions.retrieve = async () => ({ ...await original(), payment_intent: { id: 'pi_refunded', latest_charge: { refunded: true } } });
  await createWebhookHandler(services)(webhook('checkout.session.completed'));
  assert.equal(calls[0].path, 'rpc/block_smara_payment');
  assert.equal(calls[0].body.p_intent, 'pi_refunded');
  await createWebhookHandler(services)(webhook('charge.dispute.created', { charge: 'ch_disputed' }));
  assert.equal(calls.at(-1).body.p_intent, 'pi_disputed');
});

test('a multi-filter cart uses only server prices, records every item in one atomic grant, and preserves cart identity', async () => {
  const { services, calls, request, webhook } = fixture();
  services.env.STRIPE_FILTER_PRICE_IDS = JSON.stringify({ 'beach-doorway': { sgd: 'price_door' } });
  const handler = createBillingHandler(services);
  const result = await handler(request({ action: 'purchase', filters: ['mountain-mandala','beach-doorway'], amount: 1, price: 'price_fake' }));
  assert.equal(result.statusCode, 200);
  assert.deepEqual(calls[0].params.line_items, [{ price: 'price_door', quantity: 1 },{ price: 'price_mountain', quantity: 1 }]);
  assert.deepEqual(JSON.parse(calls[0].params.metadata.smara_filters), ['beach-doorway','mountain-mandala']);
  assert.match(calls[0].params.success_url, /session_id=\{CHECKOUT_SESSION_ID\}/);
  const firstKey = calls[0].options.idempotencyKey;
  await handler(request({ action: 'purchase', filters: ['mountain-mandala'] }));
  assert.notEqual(firstKey, calls[1].options.idempotencyKey);
  services.stripe.checkout.sessions.retrieve = async () => ({ id: 'cs_multi', mode: 'payment', status: 'complete', payment_status: 'paid', customer: 'cus_authoritative', amount_total: 2000, currency: 'sgd', metadata: { smara_filters: '["beach-doorway","mountain-mandala"]' }, payment_intent: { id: 'pi_multi', latest_charge: { refunded: false, disputed: false } } });
  services.stripe.checkout.sessions.listLineItems = async () => ({ data: [{ quantity: 1, price: { id: 'price_door' }, amount_total: 1000, currency: 'sgd' },{ quantity: 1, price: { id: 'price_mountain' }, amount_total: 1000, currency: 'sgd' }] });
  calls.length=0;
  assert.equal((await createWebhookHandler(services)(webhook('checkout.session.completed'))).statusCode, 200);
  assert.equal(calls.length,1);
  assert.equal(calls[0].path,'rpc/record_smara_cart');
  assert.deepEqual(calls[0].body.p_items.map(item=>item.filter_slug),['beach-doorway','mountain-mandala']);
  assert.equal(calls[0].body.p_amount,2000);
});
test('duplicate, free, hidden waterfall and unsupported cart selections never open Stripe', async () => {
  const { services, calls, request } = fixture();
  for (const filters of [[],['mountain-mandala','mountain-mandala'],['moonlit-mandala'],['waterfall-peace'],['waterfall-kingfisher'],['unknown']]) {
    assert.equal((await createBillingHandler(services)(request({action:'purchase',filters}))).statusCode,409);
  }
  assert.equal(calls.length,0);
});
test('a deactivated or wrong-currency Stripe price cannot be purchased', async () => {
  for (const override of [{ active:false },{currency:'usd'},{recurring:{interval:'month'}},{unit_amount:0}]) {
    const { services, calls, request } = fixture();
    services.stripe.prices.retrieve=async ()=>({active:true,currency:'sgd',unit_amount:1000,...override});
    assert.equal((await createBillingHandler(services)(request({action:'purchase',filters:['mountain-mandala']}))).statusCode,409);
    assert.equal(calls.length,0);
  }
});
test('order status belongs to the signed-in customer and waits for every entitlement', async () => {
  const { services, request } = fixture();
  services.database=async ()=>[{customer_id:'cus_authoritative'}];
  services.stripe.checkout.sessions.retrieve=async ()=>({customer:'cus_authoritative',client_reference_id:'user-a',mode:'payment',status:'complete',payment_status:'paid',metadata:{smara_filters:'["mountain-mandala","beach-doorway"]'}});
  const handler=createBillingHandler(services);
  services.auth.filters=async ()=>['mountain-mandala'];
  assert.equal(JSON.parse((await handler(request({action:'status',session:'cs_test_paid'}))).body).status,'pending');
  services.auth.filters=async ()=>['mountain-mandala','beach-doorway'];
  assert.equal(JSON.parse((await handler(request({action:'status',session:'cs_test_paid'}))).body).status,'ready');
  services.database=async ()=>[{customer_id:'cus_other'}];
  assert.equal((await handler(request({action:'status',session:'cs_test_paid'}))).statusCode,403);
});
