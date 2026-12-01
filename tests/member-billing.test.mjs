import assert from 'node:assert/strict';
import test from 'node:test';
import Stripe from 'stripe';
import { createBillingHandler, createBillingServices, createWebhookHandler, ORIGIN } from '../netlify/lib/billing.mjs';
import { SESSION_COOKIE } from '../netlify/lib/member-access.mjs';

const token = 'a-valid-session-token-for-tests';
const stripeSigner = new Stripe('sk_test_placeholder');
test('billing stays inactive until explicitly enabled, even when credentials are present', () => {
  const env = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test', SUPABASE_SERVICE_ROLE_KEY: 'server-test-placeholder', STRIPE_SECRET_KEY: 'sk_test_placeholder' };
  assert.equal(createBillingServices(env).configured, false);
  assert.equal(createBillingServices({ ...env, STRIPE_BILLING_ENABLED: 'true' }).configured, true);
});
function fixture() {
  const calls = [];
  const services = {
    configured: true,
    env: { STRIPE_MOUNTAIN_PRICE_ID: 'price_mountain', STRIPE_CHECKOUT_ENABLED: 'true', STRIPE_WEBHOOK_SECRET: 'whsec_test_only' },
    auth: { user: async value => value === token ? { id: 'user-a' } : null, filters: async () => ['moonlit-mandala'] },
    customer: async user => { assert.equal(user, 'user-a'); return 'cus_authoritative'; },
    database: async (path, options) => calls.push({ path, body: JSON.parse(options.body) }),
    stripe: {
      webhooks: stripeSigner.webhooks,
      checkout: { sessions: {
        create: async (params, options) => { calls.push({ params, options }); return { url: 'https://checkout.stripe.com/c/pay/example' }; },
        retrieve: async () => ({ id: 'cs_paid', mode: 'payment', status: 'complete', payment_status: 'paid', customer: 'cus_authoritative', amount_total: 1000, currency: 'sgd', metadata: { smara_filter: 'mountain-mandala' }, line_items: { data: [{ quantity: 1, price: { id: 'price_mountain' } }] }, payment_intent: { id: 'pi_paid', latest_charge: { id: 'ch_paid', refunded: false, disputed: false } } }),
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
  assert.equal(calls[0].params.payment_intent_data, undefined);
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
  assert.equal(calls[0].path, 'rpc/record_smara_purchase');
  assert.equal(calls[0].body.p_customer, 'cus_authoritative');
  assert.equal(calls[0].body.user_id, undefined);
});
test('unpaid, setup and wrong-price sessions never grant a filter', async () => {
  for (const overrides of [{ payment_status: 'unpaid' }, { mode: 'setup' }, { line_items: { data: [{ quantity: 1, price: { id: 'price_wrong' } }] } }]) {
    const { services, calls, webhook } = fixture();
    const original = services.stripe.checkout.sessions.retrieve;
    services.stripe.checkout.sessions.retrieve = async () => ({ ...await original(), ...overrides });
    assert.equal((await createWebhookHandler(services)(webhook('checkout.session.completed'))).statusCode, 200);
    assert.equal(calls.length, 0);
  }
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
