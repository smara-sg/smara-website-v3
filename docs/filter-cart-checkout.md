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

## Owner decisions and setup — 19 December 2026

The owner confirmed **S$59.90 per paid filter, one-time, SGD only**. Moonlit Mandala stays free. Eight live Stripe products and prices were created and read back through Stripe's price API: all are active, `one_time`, currency `sgd`, and amount `5990` minor units. No payment was taken. No waterfall product was created.

| Filter | Product | SGD price |
| --- | --- | --- |
| Mountain Mandala · 260002 | `prod_VpsuhNbjvj6yfX` | `price_1UoD8X0HeAXqRRFg7DQz1uYK` |
| Tropical Mandala · 260003 | `prod_VpsvXAgIKLiNah` | `price_1UoD9Y0HeAXqRRFgcz4VCZEz` |
| Rainforest Mandala · 260004 | `prod_Vpsvfh82JUBxgE` | `price_1UoD9g0HeAXqRRFggjISGyAM` |
| Beach Doorway · 260005 | `prod_Vpsvz7nSqZLDYZ` | `price_1UoD9j0HeAXqRRFgI9u1I0eJ` |
| Mountain Mist · 260006 | `prod_VpsvIA7l5zTZQs` | `price_1UoD9r0HeAXqRRFgMsv1x6sq` |
| Sun and Sea · 260007 | `prod_VpsvCQj4sIFk9V` | `price_1UoD9u0HeAXqRRFgrariF4LK` |
| Dancing Lights · 260009 | `prod_VpsvOMd60Z9Y4T` | `price_1UoDA20HeAXqRRFgwvxNZFZR` |
| Snow Cones · 260010 | `prod_VpsvbAs3HulHmo` | `price_1UoDA50HeAXqRRFgOIxZLUcf` |

Saved this slug-to-SGD-price mapping to Netlify `STRIPE_FILTER_PRICE_IDS`, **production context only**, and verified the saved variable. The checkout flag is still false; the Stripe API key and account-database configuration are still required. The UI offers only SGD and normalizes a previously saved USD cart to SGD.

The owner chose a **fresh Supabase project** under the accessible SMARA account and accepted that existing members may need to register again. Created the **SMARA** organization on the **Free** plan, organization reference `gkofgemmwzqtsotinprj`. Prepared a project named **SMARA Members and Shop**, region **Southeast Asia (Singapore)**, Data API enabled, automatic RLS enabled, automatic API grants disabled. The owner must enter/generate the new database password and submit the project form; the project itself has **not** been created yet. GitHub repository integration is optional and was not enabled.

Keep the original production Supabase configuration and current customer accounts intact until the replacement database has all five migrations, tested RLS, confirmed-email welcome gifts, custom SMTP and Google sign-in configured. Do not switch the existing Google provider flag to a new project without working credentials and an updated OAuth callback. Do not copy the old project reference into the new project's configuration. No new database credential has been entered or saved by the agent.

The owner temporarily opened `/hiddenpage/` on 18 December. The edge gate now automatically overrides that temporary public preview when **either** `STRIPE_CHECKOUT_ENABLED` or `STRIPE_CART_ENABLED` becomes true. Owner tools then require the owner password; member video access requires a verified purchase or welcome grant. This prevents the temporary preview from bypassing paid access when checkout opens. The current preview remains open while checkout is disabled.

Live review on 19 December confirmed nine shop cards (eight paid plus the free gift), no waterfall in the shop, functional add/remove cart and badge, and a signed-in member library containing Moonlit Mandala. Cleared the test cart item after review. The checkout/media safeguard and existing catalog/auth/billing checks passed (39 tests); TypeScript and client/SSR/prerender production builds passed. Stripe test payments, new-project provisioning and cutover remain pending.

Later inspection on 19 December confirmed the restricted key **SMARA website checkout (Netlify)** now exists in Stripe (created 18 December, limited permissions, no recorded use, masked ending `tPof`). Do **not** create another automatically. Its secret is not present in Netlify, and Stripe's existing-key action menu has no reveal action. Ask the owner to enter their saved key directly into the production-only Netlify secret, or have them rotate the existing key and leave the new-key result open for secure UI transfer. No key was revealed, copied, rotated or created during this inspection. Netlify confirmed production commit `1b25a7302bbe047ea13788d31f650f07e24e5152` published, deployment `6b25e9437b4ab2c17983e016`.

## Replacement database configured — 19 December 2026

The owner created **SMARA Members and Shop**, project **`hqmrjagbahisaoqdmbdf`**, under SMARA organization `gkofgemmwzqtsotinprj`. The actual project is **Free / Nano, West EU (Ireland), eu-west-1**; it was not created in the previously prepared Singapore region. Keep the existing project instead of silently recreating it. Its dashboard is https://supabase.com/dashboard/project/hqmrjagbahisaoqdmbdf and its API URL is https://hqmrjagbahisaoqdmbdf.supabase.co.

Verified zero existing accounts before setup. Installed the final application schema corresponding to the five source migrations, in one transaction in the owner's SQL editor: `filter_access`, `member_profiles`, `stripe_customers`, `stripe_payment_blocks`, `stripe_purchases`, and `stripe_purchase_items`. Created the confirmed-account Moonlit gift trigger, own-row policies, service-only billing RPCs, atomic cart fulfillment and refund/dispute handling. The initial single-item functions were installed directly at their final cart-compatible definitions. All six tables report RLS enabled. This was manual SQL provisioning; do not claim Supabase's migration-history tracker contains the five migration records or blindly rerun the non-idempotent source migrations.

Ran combined real-project regression checks derived from the repository SQL tests. Passed: confirmed/unconfirmed welcome gifts, restricted grant privileges, atomic two-item purchases, duplicate delivery, refund revocation, replay after revocation, an early dispute, rejecting Waterfall Peace, own-profile reads/writes, rejecting another member's profile insert, safe URL constraints, cross-member reads/updates/deletes and anonymous access denial. The transaction rolled back; the final result explicitly reported **PASSED** and **retained_accounts=0**. No Stripe payment or email was sent by these database checks.

Saved and verified Auth Site URL `https://smara.online`, redirect allowlist `https://smara.online/account/` and `https://smara.online/account/?**`, and minimum password length **10**. Email signups and email confirmation are enabled; anonymous sign-in is disabled. Google, Facebook and manual identity linking remain disabled until configured and tested. Google callback for this project is `https://hqmrjagbahisaoqdmbdf.supabase.co/auth/v1/callback`.

Staged the new connection in Netlify using **production-context-only** variables `SMARA_NEXT_SUPABASE_URL`, `SMARA_NEXT_SUPABASE_PUBLISHABLE_KEY`, and `SMARA_NEXT_SUPABASE_SECRET_KEY`. The secret variable has **Contains secret values** enabled; the Free plan protects it in Builds, Functions and Runtime scopes. Existing project keys were read through Supabase's reveal UI and transferred directly to Netlify UI without printing them, using clipboard, putting them in files or source, or creating new credentials. The reveal was hidden again and transient browser key variables were cleared. The production `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` still point to the original project. **The replacement is not live.**

New billing code accepts `SUPABASE_SECRET_KEY` (preferred) with `SUPABASE_SERVICE_ROLE_KEY` as a legacy fallback. Modern `sb_secret_` keys are sent only on the `apikey` header; legacy service-role JWTs retain their Bearer header. Supabase's official migration guide says new keys are not JWTs. Both header modes passed automated checks; 40 targeted catalog/auth/billing/edge-gate tests passed. On cutover, rename the staged values to the active `SUPABASE_*` names, preserving old public configuration for rollback, only after new-project sign-in and email delivery are ready.

### Remaining owner connections

- **Google:** opened the existing Google Cloud project `gothic-depth-516406-g9`. The account `hkagoh@gmail.com` showed a new-user Terms screen, which was not accepted. Switched to the already signed-in **verytallartguy@gmail.com** account, which recognizes the SMARA project but displays **Google Cloud access blocked** until **2-step verification** is enabled (UI says enforcement began 16 December 2026). No MFA/account credentials were changed. The owner must enable 2-step verification before updating the existing OAuth client with the new Supabase callback and supplying its client credentials to the new project. Keep the old callback while the old production connection remains active.
- **Email:** Resend is signed out at https://resend.com/login, with Email/Password marked last-used. No supplied Supabase password was reused at Resend, no new Resend account was created, and no login or email was sent. The owner must sign into the existing Resend account or enter the saved sending-only SMTP key directly into the new Supabase SMTP form. Use the already verified `smara.online` domain, sender `SMARA <noreply@smara.online>`, host `smtp.resend.com`, port `465`, username `resend`; verify delivery before switching production.
- **Stripe:** the existing restricted key remains unchanged. Asked whether the owner saved it and can enter it directly in Netlify, or needs the existing key rotated. Do not create a duplicate, expose a key in chat, or rotate it before the owner's action. The webhook remains disabled and checkout flags remain disabled.

Reference: https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys
