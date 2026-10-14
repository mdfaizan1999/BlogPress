# Installable BlogPress and story push notifications

## Reader controls

Open `/reading`. Install BlogPress using the available browser install button, or the browser's home-screen menu. iPhone/iPad users must open the installed home-screen app on a supported OS/browser before enabling push. Installation and notifications are optional and are independent of email/newsletter preferences.

Story alerts require an active signed-in reader profile, an explicit click, browser notification permission and a current push subscription. They are limited to creators the reader follows. Up to five devices may be registered. Readers can remove any of their own devices or disable alerts in the current browser.

## PWA and privacy

The manifest includes 192/512 PNG icons, standalone display, scope and start URL. `/sw.js` is served with no-cache and root scope. Its versioned offline cache contains only an offline fallback and shared icons; article pages, APIs, admin/creator pages and authenticated responses are never cached. Online navigation remains network-first; offline navigation displays the fallback, not saved articles.

The fallback is requested at `/offline` because hosted HTML assets canonicalize `/offline.html` with a redirect. Pre-cache rejects redirecting assets; the worker readiness wait has a timeout instead of hanging notification setup.

The worker stores only the current account identifier in a local IndexedDB record for notification isolation. Account transitions close old notifications and unsubscribe the previous browser endpoint. Account messages are serialized. Sign-out navigation clears the account and browser subscription. Incoming alerts must match the active account and native subscription endpoint hash. Notification clicks stay on a BlogPress story route. Lock-screen previews use generic text without creator/article titles.

## Delivery

`push_subscriptions` stores encrypted subscription endpoints/keys with account-bound authenticated encryption. Only approved known browser push-service HTTPS domains are accepted; redirects and arbitrary hosts are rejected. Account deletion removes subscriptions/jobs. Unfollow, block, inactive accounts, unpublication or device removal cancel queued alerts.

Publication hooks queue an alert only for current opt-in subscriptions, without historical catch-up. A unique story/device event key prevents duplicate alerts on repeated processing or edits. `/api/publishing-tick` processes up to five eligible push jobs and returns `pushProcessed`, `pushErrors`; GET includes `pushBatchLimit: 5`. Existing publication/email/newsletter/social limits and approval rules remain in place.

Jobs are claimed before delivery and checked again immediately before sending. HTTP 2xx means push-service acceptance, not confirmed device display. HTTP 404/410 removes expired subscriptions. Rejections are failed; transport failures or interrupted workers become unknown and are never automatically retried. No automatic test notifications are sent.

Runtime values (configured using Sites secrets, never in source):

| Key | Purpose |
| --- | --- |
| `BLOGPRESS_VAPID_PUBLIC_KEY` | Browser subscription application key |
| `BLOGPRESS_VAPID_PRIVATE_KEY` | Secret VAPID signing key; do not rotate on ordinary deployments |
| `BLOGPRESS_VAPID_SUBJECT` | HTTPS Site contact identifier |
| `BLOGPRESS_SOCIAL_ENCRYPTION_KEY` | Existing server-only authenticated-encryption secret; retained |

`@block65/webcrypto-web-push` supplies RFC 8291 aes128gcm encryption and RFC 8292 authentication using Web Crypto. Supported push services include FCM, Mozilla, Apple Web Push and Windows notification endpoints. Other endpoints fail closed.

## Validation and limits

`node scripts/test-pwa-push.mjs` runs isolated Worker/D1 tests with synthetic subscriptions, independently decrypts the real encrypted payload, and verifies consent, ownership, device limits, no draft/history alerts, duplicate prevention, blocking/unfollow/opt-out, expired subscriptions, unknown no-retry, five-job batches, manifest and worker syntax, and network-only private pages. Provider delivery is mocked; no real notifications are sent.

Visual browser QA and real install/permission/device delivery are not verified in this environment because the browser QA skill required by the Sites workflow is unavailable. Installation/push depend on browser and device support. Delivery uses the existing hourly updater; it is not a minute-level alert guarantee.

## Social Hub status

Existing social encryption is configured. OAuth app credentials are still required for Meta, Google/YouTube, LinkedIn, Pinterest, X and Threads; real account connection and real delivery have not been verified. Refer to `SOCIAL.md`. Keep provider secrets in Sites runtime secret configuration, never in chat/source/browser code. No provider app credentials were fabricated and no social test posts were sent.

Primary references:
- https://developer.mozilla.org/en-US/docs/Web/API/Push_API
- https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API
- https://github.com/block65/webcrypto-web-push
- https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers
