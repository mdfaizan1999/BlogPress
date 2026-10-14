# BlogPress Social Media Hub

Creator route: `/social`. Editorial review: `/admin/social`.

## Working flows

- WhatsApp/Telegram manual share composers, copy captions/links, downloadable PNG story/quote/carousel cards.
- Verified, creator-scoped account connections. Telegram checks bot channel posting rights. Facebook discovers managed Pages; Instagram, LinkedIn, YouTube, Pinterest, X, Threads and Bluesky verify identity through their APIs.
- Encrypted credentials in D1 using AES-GCM and creator ID as associated data. No access tokens in state responses, logs or client bundles. Disconnect wipes local credentials and cancels queued/pending promotions. It does not revoke authorization at the provider; creators can also revoke in provider settings.
- Only the creator's published stories can be promoted. Untrusted creators submit captions/destinations for editorial approval under the platform's existing approval policy. Trusted creators and active editors/admins follow existing publishing permissions.
- Per-account caption, publicly accessible HTTPS image, destination and local-time scheduling. Original website destination requires the story's saved redirect toggle and URL. Direct original-website links bypass BlogPress tracking so external reading is not gated by the current Site audience.
- Queues claim jobs atomically, are bounded to 5 per publishing tick, recheck creator/content/account availability, deduplicate by account/story and never automatically retry unconfirmed provider delivery. The saved Site audience is preserved. Social services cannot fetch private Site media; use public HTTPS media or manual PNG downloads.
- YouTube, Instagram, Facebook Page, Threads and Bluesky imports stage up to 20 source items in Import & Sync. Creator rights confirmation, existing duplicate detection and review/apply-as-draft behavior remain in place. No automatic social imports or republishing. YouTube connection only requests read access; direct video uploads are not enabled.
- Tracked BlogPress links record deduplicated browser clicks, known-crawler exclusions and a 7-day browser-based reader-to-follower conversion. Manual shares and direct external destination links are not measured. Analytics are estimates, not audited unique people or all social-network engagement.

## Production setup

`BLOGPRESS_SOCIAL_ENCRYPTION_KEY` is a production secret. Preserve this value: rotation requires re-encrypting existing accounts first.

OAuth developer apps require approved products/scopes and exact redirect URI:
`https://blogpress.er-mdfaizan2k19.chatgpt.site/api/social/callback`

Configure pairs of secret runtime values through Sites:

| Platform | Client ID / secret keys | Required permissions |
| --- | --- | --- |
| LinkedIn | `BLOGPRESS_SOCIAL_LINKEDIN_CLIENT_ID`, `BLOGPRESS_SOCIAL_LINKEDIN_CLIENT_SECRET` | `openid profile w_member_social` |
| YouTube | `BLOGPRESS_SOCIAL_YOUTUBE_CLIENT_ID`, `BLOGPRESS_SOCIAL_YOUTUBE_CLIENT_SECRET` | `youtube.readonly` |
| Facebook | `BLOGPRESS_SOCIAL_FACEBOOK_CLIENT_ID`, `BLOGPRESS_SOCIAL_FACEBOOK_CLIENT_SECRET` | `pages_show_list pages_read_engagement pages_manage_posts` |
| Instagram | `BLOGPRESS_SOCIAL_INSTAGRAM_CLIENT_ID`, `BLOGPRESS_SOCIAL_INSTAGRAM_CLIENT_SECRET` | `instagram_business_basic instagram_business_content_publish` |
| Threads | `BLOGPRESS_SOCIAL_THREADS_CLIENT_ID`, `BLOGPRESS_SOCIAL_THREADS_CLIENT_SECRET` | `threads_basic threads_content_publish` |
| Pinterest | `BLOGPRESS_SOCIAL_PINTEREST_CLIENT_ID`, `BLOGPRESS_SOCIAL_PINTEREST_CLIENT_SECRET` | `user_accounts:read boards:read pins:read pins:write`; creator supplies board ID |
| X | `BLOGPRESS_SOCIAL_X_CLIENT_ID`, `BLOGPRESS_SOCIAL_X_CLIENT_SECRET` | `tweet.read tweet.write users.read offline.access`; usage charges apply |

`BLOGPRESS_META_GRAPH_VERSION` defaults to `v24.0`. Review supported Meta versions before changing it. OAuth state is creator-bound, encrypted, single-use and expires in 10 minutes. X uses PKCE. Private Sites retain their sign-in boundary. Expired or revoked provider tokens need reconnecting. Provider approval and real external-account delivery cannot be established by isolated tests.

Advanced connection accepts provider-issued tokens for creators who already have them. Telegram needs a bot token and channel ID; Bluesky accepts an existing session token. These are not generic username/password logins. Tokens are verified before encrypted storage.

The current publishing tick includes `socialProcessed` and `socialErrors`, and GET exposes `socialBatchLimit: 5`. Check these fields alongside existing publishing/import/newsletter/email fields. Use the existing hourly task; do not create another updater schedule.

## Validation

`node scripts/test-social.mjs` uses isolated Miniflare D1, mocked identity and mocked provider requests. `node scripts/test-platform.mjs` covers the existing approval/import/delivery platform flows. No live accounts or stories are created by tests.
