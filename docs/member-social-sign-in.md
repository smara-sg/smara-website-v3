# One SMARA account with linked profiles

Requested 1 December 2026: email and Google as the preferred sign-in methods; optional social profiles linked after registration; filters and purchases remain on one member account.

## Implemented

- Account settings have private Instagram, Facebook/Meta and TikTok profile links. `member_profiles.user_id` is the primary key, so there is one profile record per member and one field per platform. Members may only read/edit/delete their own row. URL normalisation and database constraints reject other domains, scripts, credentials and extra paths. Links are self-entered, not verified identities or posting authorisations; do not use them for purchase access, account merging or uniqueness checks.
- `202612010001_member_social_profiles.sql` has been applied to the SMARA Supabase project. The owner SQL transaction test `supabase/tests/member-social-profiles.sql` passed: own-row access, cross-member isolation, write restrictions and URL checks. Test data was rolled back.
- `LinkedSignIns` uses Supabase `linkIdentity()` while already signed in. It does not create a new SMARA user or move purchases. It is hidden unless both its provider is active and `AUTH_IDENTITY_LINKING_ENABLED=true`. No identity unlink or last-login removal is offered.
- Google is the prominent social sign-in. Facebook/Meta, when enabled, sits under “Other sign-in options”. Email is always available. Sign-up copy asks existing members to sign in first and link additional options afterwards.

## Provider setup still required

- Google Cloud project `gothic-depth-516406-g9` (SMARA) was created under the owner's selected account. The owner completed Google's API User Data Policy agreement and created the `SMARA website sign-in` web client. Origin is `https://smara.online`; callback is the SMARA Supabase `/auth/v1/callback`. Google client credentials were saved directly into the Supabase Google provider, which now shows enabled. Supabase **Allow manual linking** is also enabled. Nonce checks remain enabled; users without an email remain disallowed. No credentials are committed here.
- Google remains in **Testing**: the Cloud Audience page blocks publication until branding is complete. A factual privacy notice and footer link are prepared locally for owner review, and are not yet published. Google and linking flags in Netlify remain off until public provider availability and a real sign-in test are verified. Facebook remains disabled.
- Supabase automatically links supported verified identities sharing an email. Different-email linking requires a signed-in member, successful provider authorisation, Supabase **Allow manual linking**, and the matching Netlify linking flag. Enable the flag only after verifying that backend setting. Never merge based on an unverified email or profile URL.
- Facebook/Meta requires its own developer app and any required public-app review. This means Facebook Login, not a generic login for every Meta-owned service.
- Instagram's current Instagram Login API is intended for professional/business/creator accounts. Ordinary consumer Instagram accounts can add a profile link here, not use the professional API as a general SMARA sign-in.
- TikTok Login Kit needs a separate developer app, keys, callback registration and any required approval. No TikTok OAuth callback or “Continue with TikTok” button is live; adding a TikTok profile URL does not enable TikTok login.

## Duplicate-account limits

Keep one canonical Supabase user ID for all grants and purchases. Supabase identity uniqueness and verified-email linking prevent the same supported login from being assigned to multiple member IDs. Different emails and identities can still belong to the same human; this system cannot guarantee one account per person without stronger identity verification. Do not enforce uniqueness on self-entered social URLs, because that would let someone squat another person's profile. Do not invent an automatic account/purchase merge for already-separate accounts.

Sources: https://supabase.com/docs/guides/auth/auth-identity-linking ; https://supabase.com/docs/guides/auth/social-sign-in/auth-google ; https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login ; https://developers.tiktok.com/docs/en/login-kit-web
