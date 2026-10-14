# BlogPress.blog

## GitHub source publication and hosting status

This repository contains the BlogPress source corresponding to the tested Sites version 34, source commit `c18913075d836db610a89409a233da575cd1507e`. Its validation completed 13 automated suites (2,208 checks), TypeScript and the production build. Visual browser QA and real account/provider delivery remain unverified. Generated TypeScript build cache and runtime data are excluded.

The hosted application is https://blogpress.er-mdfaizan2k19.chatgpt.site . Publishing source to GitHub does not itself deploy to cPanel or update that hosted Site.

**This is a Cloudflare/Sites runtime project, not a cPanel-ready Node.js application.** It uses Cloudflare Workers, D1 (`DB`), R2 (`BUCKET`) and dispatch-owned ChatGPT identity. Its current start command runs Wrangler development; do not use it as a cPanel production startup command. Before cPanel deployment, port the server runtime, database access, uploads and identity/session handling; migrate existing data and verify the actual server's Node.js support. Keep production credentials outside the repository. Do not trust client-supplied `oai-authenticated-*` headers on standalone hosting.

The public Site's publishing updater accepts only active hosted administrators. The unattended task remains paused; see `SCHEDULER.md`. GitHub publication does not enable external login providers, delivery credentials or unattended publishing.

Multi-contributor publishing platform with protected administration, real persistent stories, moderation, profiles, links, following and saved reading lists.

Creator profiles use `/@handle` (for example `/@test`). Profile links, sharing, canonical metadata and sitemap entries use this format. Existing `/u/handle` URLs permanently redirect to the creator’s new URL. Handles stored in the database remain unchanged.

## Creator profiles and private settings

`/profile-settings` includes cover/photo uploads, five social destinations, private business email/WhatsApp controls, profile SEO and social sharing images, up to three ordered published-story pins, five additional topics, optional location/languages, five accent colours, wide/compact/hidden cover styles, the Stories/Links default tab and email preferences. Tabs have shareable `?tab=` URLs. QR codes encode the saved handle and actual site origin, export as PNG or SVG, and are generated locally without an external QR service.

Public profile responses strip hidden contact values at the server. Pinned IDs are validated for ownership/publication on save and suppressed publicly if unpublished later. Profile metadata includes canonical, Open Graph, Twitter and noindex settings; noindex profiles are omitted from the sitemap. Uploaded covers, social icons, business contact buttons, interests and pins render on `/@handle`.

Account controls include mutual content/interactions blocking, self-deactivation/reactivation and verification/deletion requests. Blocking removes mutual follows and pending notifications, hides both creators from signed-in platform views and denies following, commenting, saving and reactions. Public content is still available to anonymous visitors when hosting access is public. A self-deactivated account can reactivate itself; suspended, banned and deleted accounts cannot use this path to bypass administration.

`/admin/requests` is restricted to active administrators and records approval/rejection notes. Verification requires an active creator. Deletion needs a creator-confirmed request plus an administrator-confirmed handle; approval anonymizes the account and removes authored stories, links, follows, comments, reactions, bookmarks, related analytics, notifications and local email jobs. The identity tombstone prevents the same sign-in from recreating the removed account. Administrative audit/request records and R2 uploads are retained, as stated in both confirmation screens. Site owner and current reviewer accounts are protected. The profile request and block data are added by migration 0004; existing content is preserved on deployment.

## Story card videos

Featured and regular discovery, profile, saved and following cards show a playable YouTube iframe instead of the cover image when the story contains a valid YouTube embed. The first embedded video wins; a valid YouTube related-link URL is used when no embedded video is present. Arbitrary URLs, code examples and legacy plain-text embed syntax do not become players. Videos are lazy-loaded, do not autoplay, support fullscreen and stay outside story navigation links. Compact sidebar video cards expand to full width so player controls remain usable. The article cover visibility switch applies only to article headers; saved images remain available for sharing and cards without a video.

## Publishing reliability and discovery

Creator Studio autosaves unfinished edits after two seconds of inactivity to an owner-only recovery copy. Copies do not change the saved story or its publication state. Studio lists up to 20 recovery copies, including new stories with incomplete text and edits to published stories. Optimistic recovery versions reject competing tab saves; the saved story also checks its base update time. Saving/publishing clears only the matching recovery version. A tab close warns when changes remain unsaved. Private revision history retains the latest 20 saved versions; restoring fills the editor and requires an explicit save/publish. Copies and revisions preserve tags, cover preference and YouTube Markdown. Account/story deletion removes related recovery/history data.

The editor supports up to eight Unicode story tags and a timezone-aware publication date (default Asia/Kolkata). Schedule routes contributors through the existing approval policy. Editors approve a future request into `scheduled`; a late approval publishes immediately. Scheduled content stays absent from public profiles, feeds, metadata and sitemaps until due. Active creators with publishing roles are required at execution. Suspension/deactivation pauses execution; cancellation returns to draft and clears the timestamp. Dates are stored in UTC and displayed in the chosen timezone.

Due stories are processed on platform/story/sitemap requests and by the linked hourly publishing task, without republishing the Site. The endpoint processes at most 50 approved due stories per batch; database transactions prevent duplicate publication notices. An outbox makes opt-in email queueing retryable. Background processing is hourly, not an exact-minute timer: an earlier visit processes due stories immediately; email delivery may wait for the next check and still requires the existing provider configuration. See `SCHEDULER.md` for unattended access and verification.

Readers can follow topics or tags; Following combines followed creators and topic matches. Discover includes real weekly Trending, topic-filtered Editor’s Picks and tag search. Trending excludes samples and scores distinct engaged readers (at least five seconds), recent likes from other active users and distinct recent commenters. Counts are deduplicated by browser/account but are not a complete bot-detection system. Existing reactions have no invented historical timestamps. Community highlights creators who joined in the last 30 days. Related stories use matching topics/tags and preserve playable video cards.

Migration 0008 adds these records and fields without replacing existing content. Scheduled publishing never makes the hosting audience public.

## Publishing and audience growth

- `/studio`: per-article **Show cover image in article** switch in creator and administrator editors. Default on for new/existing stories; turning it off hides only the article header cover, preserving the saved image for cards and sharing. YouTube embeds remain visible. The preference persists across drafts, publication, edits and reloads; clients that omit it preserve the existing setting. Migration 0007 adds the preference without replacing content. Controlled Markdown editor with formatting toolbar, undo/redo, write/preview, uploaded images, YouTube embeds and existing draft/review workflows. The visible YouTube video button opens a URL input with video preview and safe cursor insertion; watch/share/Shorts/live/embed links are normalized to a canonical video URL. Multiple videos can be saved in a story. Playback uses YouTube’s privacy-enhanced iframe with fullscreen and no automatic playback. Private or embedding-disabled videos remain subject to YouTube playback restrictions. Legacy stories remain plain text until edited with formatting. Raw HTML is never executed.
- `/seo` and `/admin/seo`: per-story slug, title, description, social image, noindex, search/social previews. Published story routes emit canonical, Open Graph and Twitter metadata. `/sitemap.xml` excludes private, removed, suspended-author and noindex stories. Existing story ID links remain valid. Update `lib/site-origin.ts` when connecting a custom domain.
- `/analytics` and `/admin/analytics`: actual views, approximate readers, visible reading time, scroll engagement, source categories and per-story activity for 7/30/90-day windows. Sample stories and author views are excluded. Anonymous HttpOnly cookies identify a browser for approximately 30 days; a story/browser visit is deduplicated per 30-minute UTC bucket. No IP addresses or full referral URLs are stored. Analytics begins at feature launch; no historical traffic is fabricated.
- `/email` and `/admin/email`: optional story/editorial preferences, delivery configuration, queue status and bounded manual retries. Only trusted sign-in account emails are recipients. Opt-out and content/account restrictions cancel pending messages.

## Creator AdSense

`/earnings` lets each active contributor save their own public AdSense Publisher ID and responsive story/profile slot IDs, submit for platform review, confirm Google approval for the actual hosting domain, pause/resume placements, and remove the connection. Passwords, account access tokens, arbitrary ad scripts and financial data are never collected. IDs are validated on the server; requests always use the signed-in creator, ignoring supplied account IDs.

`/admin/ads` links to `/admin/creator-ads`. Only active administrators can review connections and enable the separate creator delivery switch. It defaults off. Live eligibility requires an active creator, platform approval, the creator’s Google domain-approval confirmation, enabled placements and enabled platform delivery. Publisher/slot changes reset platform review; review decisions use the submitted setup version to reject stale reviews. Admin approval is not Google approval. Account deletion removes its ad configuration.

`/ads.txt` deduplicates valid platform and reviewed active-creator publisher IDs. Reviewed connections appear here even while paused or waiting for Google approval, allowing Google verification before delivery. Hosting access is currently owner-private; a public, approved hosting domain and any required certified CMP/privacy setup are prerequisites for real ad delivery. `/@handle` paths are not separately registered AdSense sites. Update `lib/site-origin.ts` when moving to a custom domain and obtain Google approval for that domain.

Creator tags use only the author’s publisher and slot on published stories and profiles with published content, excluding drafts and samples. Discover retains its platform publisher; legacy platform story units are preserved but no longer served. Public route navigation and navigation away from an ad-loaded document reload the page to avoid sharing one publisher’s loaded Google runtime with another creator. Opening the editor after ads load moves to Creator Studio. Ads require an explicit page-local visitor opt-in before the Google script loads; this button is not a certified CMP. Configure any required Google-certified consent platform before enabling delivery. Use manual responsive ad units and disable Auto ads to retain the placement boundaries.

Google reports earnings and handles payments for each creator account; BlogPress does not import revenue, split payments, or claim a Google partnership or Better Ads certification. Integration tests use dummy IDs and do not request Google ads.

## Email setup

Set `RESEND_API_KEY` in secure Sites environment variables. Verify the sender with Resend, then set its name/email in `/admin/email` and enable delivery. Secrets are never accepted in the UI or saved in D1. Delivery defaults off. Opt-in preferences apply to future events, including events queued while delivery is paused.

After successful platform/admin changes, the Worker processes at most five queued jobs in the background. Admins can also process a batch manually. Resend acceptance is recorded as `accepted`; there is no webhook or inbox-delivery claim. Failed requests need an explicit retry, limited to three attempts and the first 23 hours. Idempotency keys and frozen payloads protect retries; interrupted `sending` jobs require provider review and are not resent automatically. Every email links to a confirmation page for unsubscribe, preventing link scanners from changing preferences on GET.

## Validation

`node node_modules/typescript/bin/tsc --noEmit`

`node scripts/test-platform.mjs` runs isolated Miniflare integration checks against a fresh D1 database. Provider requests use a mock fetch function; tests never send email. Test identity and helper routes only exist in the generated, ignored test Worker. Production uses dispatch-owned ChatGPT authentication and `BLOGPRESS_OWNER_EMAIL` for owner access.

Existing migrations are immutable; growth tables and content format are added by migrations 0002 and 0003. No production content is replaced or seeded by tests. Hosting access remains owner-private; public crawlability requires separately authorized audience changes.

---

# vinext-starter

A clean full-stack starter running on [vinext](https://github.com/cloudflare/vinext), with optional Cloudflare D1 and Drizzle support.

## Prerequisites

- Node.js `>=22.13.0`
- Portable: Windows, macOS, or Linux; no Bash required
- Managed Linux: managed Linux runtime with Bash, `flock`, `curl`, `sha256sum`, and GNU `timeout`
- Git is required only for publishing

## Sites Lifecycle

The Sites initializer copies the shared starter and selects managed-linux only when `SITES_MANAGED_LINUX_CONTAINER=1`; otherwise it selects portable. It saves the selection only in ignored `.sites-runtime/execution-profile.json`. Both profiles copy/configure first, then use the plugin's separate `install-dependencies.mjs` step to measure installation independently. Edit source under `app/` and follow the Sites skill for installation, preview, builds, and publishing.

Run `node <plugin-root>/scripts/configure-execution-profile.mjs` only when the profile is unknown for the current checkout and environment. Profile changes do not alter tracked source or require reinstalling otherwise-valid dependencies; restart an existing preview to use the new selection. Do not commit or upload `.sites-runtime/`.

This starter does not use `wrangler.jsonc`.

`install:ci` runs `npm ci` once against the shared lockfile, disables parent-workspace discovery, and includes required dev/optional dependencies despite production/omit settings. Sharp defaults to prebuilt binaries unless explicitly configured otherwise. Do not overlap installers.

- **Portable:** Preserve host HOME, npm cache, registry, proxy, temporary paths, retry/concurrency settings, and lifecycle-script policy. Use `--prefer-offline --no-audit --no-fund`.
- **Managed Linux:** Use the existing project-local HOME/cache/tmp setup and Linux install lock, tarball preflight, and timeout. Restore the image-seeded npm cache only when its lockfile hash matches; retain network fallback. Builds keep their existing timeout. These helpers are not invoked by the portable profile.

`scripts/sites-env.mjs` preserves the caller's HOME, npm cache, proxy, XDG, and temporary-directory configuration while defaulting Wrangler and Miniflare state to the checkout. If npm reports an unwritable cache, select a writable path with `npm_config_cache` for that install. The `dev` and `start` scripts also keep Wrangler logs inside the checkout. Generated `.sites-runtime/` and `.wrangler/` directories are disposable and ignored by Git.

On portable, `npm run dev` uses `vinext dev` with HMR, starting at port 5173. Vinext records the running server in ignored `.vinext/` state, rejects an ordinary duplicate launch, and recovers stale state after a stopped process; exactly simultaneous starts can race. Pass `--port <port>` or `--hostname <host>` after `npm run dev --` when needed; keep portable previews on loopback.

For browser QA on managed Linux, use `sites-preview start`. The project's dev script runs Vite and accepts the supervisor's `--host 0.0.0.0 --port 4173 --strictPort` arguments. The internal browser uses `http://terminal.local:4173/`; it is not a user-facing URL. The supervisor owns the preview lifecycle. The ignored local profile survives the supervisor's cleared process environment.

The portable profile simulates ChatGPT sign-in only for loopback development requests. Visit `/signin-with-chatgpt?return_to=/` to sign in as `local_seedy` (`seedy@sites.test`, display name `Seedy`) and `/signout-with-chatgpt?return_to=/` to sign out. The development cookie preserves that identity across server restarts. Mock auth is disabled in the managed-linux profile and is not included in production builds; hosted authentication remains dispatch-owned.

The Worker uses `vinext/server/fetch-handler`, including Vinext's config-aware image handling. After building, `npm start` runs that Worker locally through Wrangler on `127.0.0.1`, sharing `.wrangler/state` with dev preview and local D1 migrations; it does not deploy the site or simulate sign-in. Use the URL printed by the server. Pass `npm start -- --port <port>` to select a different built-preview port.

Local previews use Miniflare's placeholder `Request.cf` metadata without a network lookup. Set `CLOUDFLARE_CF_FETCH_ENABLED=true` to opt into fetching preview metadata; this setting does not change hosted request metadata.

Local tool usage metrics are disabled by default. Set `WRANGLER_SEND_METRICS=true` to opt in.

## Included Shape

- edit site code under `app/`
- `app/chatgpt-auth.ts` provides optional dispatch-owned ChatGPT sign-in helpers
- `.openai/hosting.json` declares optional Sites D1 and R2 bindings
- `vite.config.ts` simulates declared bindings for local development
- `db/index.ts` reads the D1 binding from the Cloudflare Worker environment
- `db/schema.ts` starts intentionally empty
- `@cloudflare/workers-types` provides Worker types; `cloudflare-env.d.ts` declares optional `DB`/`BUCKET` bindings—update these declarations if binding names change
- `examples/d1/` contains an optional D1 example surface
- `drizzle.config.ts` supports local migration generation when needed

## Workspace Auth Headers

Signed-in visitors receive both `oai-authenticated-user-id` and `oai-authenticated-user-email`. Private Sites require every visitor to sign in; public Sites may also have anonymous visitors, for whom neither header is present.

The user ID is stable for the same user on the same Site and different across Sites. Use it as the durable user key; use email and name for display or contact purposes.

SIWC-authenticated workspace sites may also receive `oai-authenticated-user-full-name` when the user's SIWC profile has a non-empty `name` claim. The full-name value is percent-encoded UTF-8 and is accompanied by `oai-authenticated-user-full-name-encoding: percent-encoded-utf-8`.

Treat the full name as optional and fall back to email when it is absent:

```tsx
import { headers } from "next/headers";

export default async function Home() {
  const requestHeaders = await headers();
  const userId = requestHeaders.get("oai-authenticated-user-id");
  const email = requestHeaders.get("oai-authenticated-user-email");
  const encodedFullName = requestHeaders.get("oai-authenticated-user-full-name");
  const fullName =
    encodedFullName &&
    requestHeaders.get("oai-authenticated-user-full-name-encoding") ===
      "percent-encoded-utf-8"
      ? decodeURIComponent(encodedFullName)
      : null;

  const displayName = fullName ?? email;
  // ...
}
```

## Optional Dispatch-Owned ChatGPT Sign-In

Import the ready-to-use helpers from `app/chatgpt-auth.ts` when the site needs optional or required ChatGPT sign-in:

- Use `getChatGPTUser()` for optional signed-in UI.
- Use the returned `userId` as the stable user key for user-owned records; do not use email as a durable identifier.
- Use `requireChatGPTUser(returnTo)` for server-rendered pages that should send anonymous visitors through Sign in with ChatGPT.
- In a Server Component, start sign-in with `<a href={chatGPTSignInPath(returnTo)} target="_top">`. The auth helper module is server-only; do not import it into a Client Component.
- Do not use `fetch`, XHR, a client-side router, or a framework link that can prefetch the sign-in route. SIWC must start as a top-level navigation.
- Never request the AuthAPI authorization endpoint directly. The dispatch-owned `/signin-with-chatgpt` route must start the SIWC flow.
- Use `chatGPTSignOutPath(returnTo)` for browser sign-out links or actions.
- Pass a same-origin relative `returnTo` path for the destination after sign-in or sign-out. The helper validates and safely encodes it.
- Mark protected pages with `export const dynamic = "force-dynamic"` because they depend on per-request identity headers.

Dispatch owns `/signin-with-chatgpt`, `/signout-with-chatgpt`, `/callback`, the OAuth cookies, and identity header injection. Do not implement app routes for those reserved paths. Routes that do not import and call the helper remain anonymous-compatible.

SIWC establishes identity only; it does not prove workspace membership. Use the Sites hosting platform's access policy controls for workspace-wide restrictions, or enforce explicit server-side membership or allowlist checks.

Use SIWC for account pages, user-specific dashboards, saved records, and write actions tied to the current ChatGPT user. Leave public content anonymous.

## Local D1 migrations

For a D1-backed local preview, generate SQL with `npm run db:generate`. Build once through the Sites skill's build entrypoint (or `npm run build` for standalone use) to generate `dist/server/wrangler.json`, rebuilding if bindings change. From the project root, apply each pending migration in order:

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_example.sql
```

Replace the filename with the pending migration and `DB` with your D1 binding name if different. Use `.wrangler/state`, not `.wrangler/state/v3`; Wrangler adds the versioned directories. Do not replay migrations already applied locally. This updates only the preview database; publishing applies production migrations separately.

## Diagnostic Commands

- `npm run install:ci`: perform the one locked dependency install
- `npm run dev`: start the Vite/Vinext development server
- `npm run build`: build the deployable Sites artifact
- `npm run start`: preview the built Worker locally with D1/R2 support
- `npm run db:generate`: generate Drizzle migrations after schema changes

When using the Sites plugin, follow its skill instructions for installation, builds, and publishing. These npm commands remain available for standalone use.

The portable build runs Vinext directly without a host `timeout` command. The managed-linux build uses `scripts/build-verified.sh` and its existing `SITES_BUILD_TIMEOUT` setting.

## Learn More

- [vinext Documentation](https://github.com/cloudflare/vinext)
- [Drizzle D1 Guide](https://orm.drizzle.team/docs/get-started/d1-new)
