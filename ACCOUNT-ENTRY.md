# Login and Sign Up

`/login` and `/signup` provide responsive account entry screens inspired by the supplied reference. Anonymous visitors see Sign Up and Log In buttons in the platform header. Existing signed-in visitors retain their account controls.

Authentication uses the existing Sites ChatGPT sign-in integration. The pages do not collect passwords, implement a second identity store or advertise unconfigured Google/Facebook login. Authentication uses normal top-level anchors. Login preserves a validated same-origin return destination; unsafe destinations and account-entry loops fall back to the homepage.

Sign Up returns authenticated visitors to `/studio?setup=profile`. For an active visitor without a profile, Studio opens the existing name/handle form. Saving that form creates the profile using the existing permissions and validation. Sign-in does not automatically insert a profile, approve content or modify roles. Existing profiles continue to their own profile; inactive accounts are shown their current status without a private-feature entry button. Switching accounts uses the hosted sign-out flow.

Both entry pages are dynamic and marked no-index. The existing Site audience is preserved; visitors must still have Site access while sharing is restricted. `scripts/test-account-entry.mjs` uses isolated request identities and a local database to test links, return-path safety and profile state. Browser and real-account interaction testing remains separate.

## Forgot password

Login includes a Forgot password link to `/forgot-password`. This responsive page directs visitors to ChatGPT and the official OpenAI Help Center to recover the identity used by BlogPress. It does not collect an email or password, send reset emails, create reset tokens, or change an account. The page explains that the Site access-denied screen is a sharing restriction and is not resolved by changing a password. No separate BlogPress password store is implemented. Recovery completion takes place with the identity provider and requires the account holder.

## Admin Login & Signup setup

`/admin/authentication` is limited to active administrators (including the owner). It exposes the hosted ChatGPT login status, signup/login/recovery links and a saved new-profile registration switch. The dedicated `registration` action requires same-origin requests, the current actor and an exact boolean payload; it updates only `registrationEnabled` and records an audit event. Existing accounts remain usable while signup is paused; the owner keeps the existing profile-setup exemption. Public account-entry pages now reflect paused registration.

Direct Email/Password, Google and Facebook authentication are explicitly unavailable on this hosting. The admin can now save Google and Facebook credential setup drafts. No login activation switches or OAuth callback handlers are provided. Sites owns identity and has no supported external-provider configuration in the current tool surface. A supported hosting identity integration must be established before implementing those providers and linking them to existing records. This setup does not change Site audience, invitations, roles or delivery settings.

## Google and Facebook credential drafts

Each provider has an App ID, a write-only App Secret and an editable HTTPS Callback URL in `/admin/authentication`. Google App ID is its OAuth Client ID. The callback value is a configuration draft, not a deployed endpoint. A saved draft never changes login methods or starts provider requests.

`/api/login-providers` requires a current active administrator; writes additionally require the exact origin, matching actor and version. Setup is encrypted in separate private `site_settings` keys using the existing runtime `BLOGPRESS_SOCIAL_ENCRYPTION_KEY` with provider-specific AES-GCM associated data. Existing keys are not rotated. Only allowlisted redacted fields and `hasSecret` leave the server; no ciphertext or secret is returned, included in public Site settings or recorded in logs. Missing/corrupt encryption fails closed without overwriting saved credentials.

Blank secret input preserves the existing secret. Replacement and explicit removal are supported. Changing a configured App ID requires replacing or removing its saved secret. Optimistic revisions and a conditional database write reject stale changes; the audit event is recorded only with a successful save. Draft fields can be incomplete while the supported login integration is pending.

Validation: `scripts/test-login-providers.mjs` uses isolated D1 records, dummy secrets and prohibited external fetches. It covers permission/origin/actor restrictions, encryption and redaction, preservation/replacement/removal, malformed callbacks, stale/concurrent writes, storage failures and unchanged public settings. Real OAuth delivery/login and browser QA are not claimed.
