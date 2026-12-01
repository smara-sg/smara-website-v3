# SMARA member accounts — email release live

Updated 1 December 2026. The SMARA Supabase Free project (kphnffydjlszzzkildyg, Tokyo) now has the four migrations below applied, including private member social profiles. Its five public application tables have RLS enabled. Database transaction tests passed for welcome gifts, purchase replay, refund ordering, restricted write privileges and cross-member isolation; test records were rolled back. Site URL is https://smara.online and callback URLs are /account/ plus /account/?**. Email confirmation remains enabled and the server minimum password length is 10. Netlify smaraonline now has SUPABASE_URL and the verified public publishable key in all scopes/contexts; Google/Facebook and paid checkout flags are explicitly false. Custom SMTP was saved by the owner and verified after reload on 1 December 2026: Resend is enabled with an encrypted stored password. End-to-end delivery is not yet tested. Google/Facebook credentials, Stripe credentials/webhook, product amounts, and real sign-up/payment tests are still pending. Netlify hides the existing RESEND_API_KEY and has no local-development value, so it cannot be recovered there. The approved Resend key "SMARA Supabase account emails" (7b3c9da2-6b64-4049-8812-71d8c1d32f1f) has Sending access restricted to smara.online. The owner entered the key in Supabase directly. SMTP uses SMARA <noreply@smara.online>, smtp.resend.com, port 465, username resend. No secret was placed in source or this document. Existing public sample camera and owner Basic-auth working page remain separate. Free email accounts and the private member library were published on 1 December 2026 in production commit 356e8e0fb6a04e4e570a8c4286c71583af314c83 (Netlify deployment 6b0e55696781ce177723e2b1). Registration controls are enabled on https://smara.online/account/. Production checks passed: account/config 200, anonymous library and protected Moonlit video 401, cross-site session 403, shop has no prices and billingAvailable=false. Owner registration, real confirmation delivery, sign-in and opening the gift still need end-to-end testing. Google/Facebook login, saved methods and paid checkout remain inactive.

## Included

- `/account/`: email/password registration, confirmation, login, reset, recovery, sign-out; Google and Facebook OAuth appear only when enabled in configuration.
- `/my-filters/`: private collection read from verified server-side access grants.
- `/my-filters/camera/?filter=moonlit-mandala` and `mountain-mandala`: account and entitlement check before mounting the existing camera; backing MP4s are protected again at the edge.
- Cookie bridge: Supabase verifies the access token before an HttpOnly, Secure, host-only, SameSite=Lax cookie is set. POST/DELETE require the exact SMARA Origin. JWT expiry limits cookie duration; auth refresh events update the cookie.
- No browser insert/update permission on purchase grants. Database row policies limit customers to their own unexpired, unrevoked filters. Server reads also explicitly scope by verified user ID. Owner working tools remain owner-only even for paid customers.
- Auth SDK is a separate lazy chunk. AR video originals stay on existing hosting, not in Supabase storage.

## Required owner setup before activation

1. The existing SMARA **Free** project was selected by the owner. Keep its region and free plan; no paid upgrade was made. Do not commit credentials.
2. Already applied: `supabase/migrations/202611250001_member_filter_access.sql`, `202611250002_free_moonlit_welcome.sql`, and `202611290001_stripe_purchases.sql` in the owner SQL editor. Confirm RLS is enabled and that anonymous/authenticated users cannot insert, update or delete grants. The second migration grants **Moonlit Mandala** as the exclusive free account welcome gift after email confirmation, including verified Google/Facebook users. It also backfills confirmed members. Existing grants and revocations are preserved; browser metadata cannot choose or grant a gift.
3. Set Supabase Auth Site URL to `https://smara.online`; allow `https://smara.online/account/` as the callback URL. Preserve the callback query string. Enable email confirmation. Set minimum password length to at least 10 on the server too.
4. Configure custom SMTP, e.g. the existing Resend service and a verified `smara.online` sender. Supabase's default sender is only for testing and cannot deliver public sign-ups. Test confirmations and password recovery to an external address.
5. Google: create an OAuth web client in the owner's Google Cloud project; use the project's exact Supabase `/auth/v1/callback` URL. Enable the provider in Supabase with its client ID and secret. Publish the Google consent configuration for the intended audience. Request only basic identity/email scope.
6. Facebook: configure a Facebook Login application in the owner's Meta developer account, with the exact Supabase callback. Supply required public privacy/data-deletion information and complete any Meta requirements for a live application. Add its app ID and app secret in Supabase. Instagram is not equivalent to Facebook identity login.
7. Set these variables in Netlify (Functions **and Edge Functions** scopes): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `AUTH_GOOGLE_ENABLED=true`, `AUTH_FACEBOOK_ENABLED=true`. Provider flags must remain false until actually working. Use a public publishable/legacy anon key, never a secret/service-role key. Provider secrets belong only in Supabase provider settings. No service-role key is needed for login or reading grants. Billing does require `SUPABASE_SERVICE_ROLE_KEY` in **Functions only**; never expose it through public configuration, build-time VITE variables, or client bundles.
8. Verify the build/deploy against this branch in a controlled environment. The session endpoint currently allows production Origin `https://smara.online`; local layout previews deliberately cannot create real media sessions.

## Required real-project validation

Create two test accounts. Both must receive Moonlit Mandala automatically only after confirmation. Grant only account A **Mountain Mandala** in the owner's database. A must see/open Mountain Mandala, and B must receive no grant for it and be denied its direct MP4 even with A's shared URL. An unconfirmed account must not get the gift. Repeating confirmation or login must not duplicate a gift or restore a revoked grant. Verify anonymous requests, revoked grants, expired grants, expired sessions, login refresh, sign-out, Range requests, Google, Facebook, email confirmation, and password recovery. Automated mocks validate failure handling but cannot prove a project's live RLS/provider/SMTP settings.

## Free-account offer

The owner selected **Moonlit Mandala** as the exclusive free filter for free account holders. The sign-up heading, tabs, submit button, navigation labels and locked collection prompt now say “free account”. The offer reads: “Create your free account and unlock Moonlit Mandala — an exclusive free AR filter, just for members. No purchase needed.” It is the member welcome gift, not a payment-dependent unlock. The gift still requires a confirmed account and retains server-side media protection. The free-account offer is now published with email registration. Complete the real-project owner sign-up, confirmation, recovery and camera checks; Google/Facebook and paid checkout are still pending.

## Stripe checkout draft — not activated

- Official Stripe SDK, signed raw-body webhook verification, server-selected customer/price, confirmed-user session checks, and optional Stripe card saving. Card numbers never enter SMARA's database. Setup mode does not charge or authorize off-session billing.
- `/account/` has add/manage payment methods. Stripe customer portal must enable payment-method updates. Set `STRIPE_PORTAL_CONFIGURATION_ID` if using a dedicated portal configuration.
- Only Mountain Mandala can be purchased. Configure one-time prices with `STRIPE_MOUNTAIN_PRICE_ID` (SGD) and optionally `STRIPE_MOUNTAIN_USD_PRICE_ID` (USD). The UI offers SGD/USD only when their configured Stripe prices are active and valid. Amounts are still awaiting the owner. No charge or paid product has been created.
- Functions-only settings: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, price IDs and `STRIPE_CHECKOUT_ENABLED=true` only after validation. Keep checkout disabled until then. `STRIPE_BILLING_ENABLED=true` must also be explicitly enabled only after billing is connected and validated; until then payment settings are hidden and billing endpoints remain inactive.
- Endpoint: `https://smara.online/.netlify/functions/stripe-webhook`. Subscribe to `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, and `charge.dispute.created`.
- Payment receipts are mapped to an authenticated member through the trusted `stripe_customers` table. `record_smara_purchase` is service-role-only and idempotent. Refund/dispute blocks handle out-of-order delivery; replay cannot restore manually revoked access. Full refunds and disputes remove the affected Stripe grant; partial refunds retain access. The welcome gift is preserved.
- The return page polls verified entitlements for up to 30 seconds. It never grants access from query parameters. Test-mode checkout, webhook retry, cancelled/failed payment, refunds and duplicate deliveries still need end-to-end validation before live activation.

Connect verified payment-provider webhooks only after products/prices are decided. Associate each purchase with a verified SMARA user ID, verify webhook authenticity, make grants idempotent, and handle refunds/revocations server-side. Do not trust customer-supplied filter slugs or a successful-return URL as proof of payment. Waterfall is only a static placeholder; do not sell working access until its camera/video exists. Before activation, establish the store's privacy, refund, access-duration and account-deletion practices.

## Plan limits checked

Supabase Free includes 50,000 monthly active users and a 500 MB database. Free projects pause after one week of inactivity. Video-hosting bandwidth still belongs to the existing website plan. SMTP and payment providers have their own quotas/fees. Do not upgrade or enable paid add-ons without the owner's approval.

References: https://supabase.com/pricing ; https://supabase.com/docs/guides/auth/auth-smtp ; https://supabase.com/docs/guides/auth/social-sign-in/auth-google ; https://supabase.com/docs/guides/auth/social-sign-in/auth-facebook

## Keep filters close

`/my-filters/` includes home-screen instructions and a standalone web manifest starting at the private library. This is an app-like shortcut, not an offline promise: internet is required for sign-in and loading videos. There is no service worker caching private videos or grants. Test home-screen installation on real iOS/Android devices.

## Social profiles and one-account linking

Instagram, Facebook/Meta and TikTok private profile links are now implemented and their RLS migration is applied. See `member-social-sign-in.md` for platform limitations, identity linking, and pending Google Cloud first-use setup. Profile URLs do not prove ownership or grant sign-in/purchase access.
