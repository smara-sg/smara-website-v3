# Filter shop and cart — 17 December 2026

The shop at `/buy-your-own/` is labelled **Get Yours Now**. The cart icon opens `/cart/` and shows its item count. Eight paid art filters can be selected once each. Moonlit Mandala remains the free confirmed-account gift. Waterfall Peace stays owner-only; the Waterfall and Kingfisher static artwork preview was moved to the hidden gallery. The collection IDs remain 260001–260010.

Guests can prepare a cart; checkout requires a confirmed SMARA account. Carts are stored per browser/account, with guest selections carried into sign-in. Currency is SGD or USD. Browser cart data never grants access or sets prices. Stripe Checkout uses only validated server-configured price IDs and the customer mapped to the verified Supabase user. Saving payment methods remains optional and handled by Stripe.

Verified, signed Stripe webhook events re-fetch the session and complete line items, check all selected products, currencies, quantities and totals, and call one atomic database function. Retries cannot duplicate orders or restore revoked grants. Charge-level refunds (including partial refunds) and disputes block the entire associated cart; independent valid purchases and the free gift remain intact. The success page checks the logged-in customer's order and waits for every grant before clearing only the purchased cart items. Sharing an experience URL does not transfer ownership.

## Activation still required

At inspection on 17 December the live shop reported `billingAvailable=false`. On 18 December, the Stripe webhook was created and its signing secret saved in Netlify as a protected production-only value (see progress below). The Stripe API key, Supabase service-role key, database cart migration and product prices are still pending. No live charge or real purchase fulfillment has been tested. Do not describe payments as active until the following are completed:

1. Sign in to the existing SMARA Supabase project `kphnffydjlszzzkildyg`. Apply `supabase/migrations/202612170001_filter_cart.sql` after the original account, gift and Stripe migrations. Run `supabase/tests/member-access.sql` and `supabase/tests/filter-cart.sql`; both roll back temporary test data.
2. Obtain the owner's one-time SGD/USD amounts. Create separate non-recurring Stripe prices for each paid filter. Do not invent prices. Store their IDs in `STRIPE_FILTER_PRICE_IDS` as a JSON object mapping each paid filter slug to `{ "sgd": "price_...", "usd": "price_..." }`. The old `STRIPE_MOUNTAIN_PRICE_ID` and `STRIPE_MOUNTAIN_USD_PRICE_ID` still work as fallback values.
3. Add `STRIPE_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and `STRIPE_WEBHOOK_SECRET` as server-only Netlify secret variables. Never add them to Vite variables, source, logs or public build output. Existing `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` remain in use.
4. Configure the existing Stripe account's webhook destination `https://smara.online/.netlify/functions/stripe-webhook` for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded` and `charge.dispute.created`.
5. After migration and configuration validation, enable `STRIPE_BILLING_ENABLED=true`, `STRIPE_CHECKOUT_ENABLED=true` and `STRIPE_CART_ENABLED=true`, then deploy. The cart flag prevents activating cart payments against the old single-item database schema.
6. Verify a Stripe test-mode purchase with two products and an authenticated test member. Verify grants, replay, refund, cancelled checkout, account switching, media denial for a different member and phone layouts. Do not make a real charge without the owner's action/authorization.

The member library and media entitlement allowlist now cover the nine shop filters. Members may fetch only their purchased private MP4s, never the hidden gallery, owner camera routes or Waterfall Peace. The existing public Tropical sample remains public. No camera segmentation, video/audio loops, recording or capture code was changed.

## Validation

TypeScript and production prerender build passed. Billing, authentication, catalog, QR and existing game/media tests passed. The original and new SQL migrations and rolled-back transaction checks also passed in a local PGlite PostgreSQL instance. Browser checks covered adding two items, cart badge, refresh persistence, SGD/USD selection, removal, sign-in return path and 390px layout. Local checks use no real payment, customer or live database records.

References: https://docs.stripe.com/checkout/fulfillment and https://docs.stripe.com/api/checkout/sessions/create

## Connection progress — 18 December 2026

- Signed in to the existing Stripe account **SMARA Pte Ltd**, account `acct_1UfEwU0HeAXqRRFg`, live mode, API version `2026-11-18.endive`. The live product list was empty; no prices have been invented or created.
- Created **SMARA art filter purchases**, destination `we_1Unua20HeAXqRRFgNwJ21dnZ`, at the existing SMARA webhook URL. It is **disabled** until setup and testing are complete. It listens for the four events listed above, using snapshot payloads from this account only.
- Saved its signing secret directly from Stripe's reveal UI into Netlify `STRIPE_WEBHOOK_SECRET`, with **Contains secret values** enabled. Only the **Production** deploy context has a value; other contexts remain empty. Netlify's free plan scopes protected secrets to Builds, Functions and Runtime; post-processing is excluded. No secret was placed in code, logs, documentation, terminal output or the clipboard.
- Prepared, but did **not** create, a restricted key named **SMARA website checkout (Netlify)** in the Stripe key wizard. Review shows seven permissions: Charges and Refunds (Read), Checkout Sessions (Write), Customer Portal (Write), Customers (Write), Payment Intents (Read), Prices (Read), Products (Read). All other permissions remain None. Final creation awaits the owner's approval. Store the eventual key in the production-only Netlify secret `STRIPE_SECRET_KEY` and keep checkout flags disabled until the remaining steps are verified.
- Supabase is currently signed out. The GitHub-linked `smara-sg` / `hello@smara.online` account previously showed no organizations and no access to project `kphnffydjlszzzkildyg`; it was signed out so the owner can use the original Supabase login. No new project was created and the live database migration has not been applied.
- Owner still needs to specify SGD/USD prices. Moonlit Mandala remains the confirmed-account welcome gift.
