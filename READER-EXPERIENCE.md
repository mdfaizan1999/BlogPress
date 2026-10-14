# Reader experience — phase one

Delivered routes: `/search`, `/reading`, `/content-health`. Creator workspace contains Content Health; reader routes use their own reading navigation. Existing Creator Studio, editorial review, imports, sharing and scheduling remain in place.

## Search

Migration `0012_fantastic_dreadnoughts.sql` adds an FTS5 external-content index and insert/update/delete triggers. It rebuilds the index for existing articles. These objects are handwritten in that migration; retain them when editing future Drizzle schema migrations. Search joins the index to published posts, active profiles and bilateral block checks **before** returning snippets/counts. Unpublished indexed rows are never search results. The query is normalized to at most eight quoted prefix tokens; user input cannot supply FTS operators or SQL.

Filters: topic/tag, creator handle, creator-declared article language, estimated reading time. Twenty results per page; no full article text is returned by the search API. Article languages are set in Content Health, defaulting to Not specified for old articles. This is a language label, not translation.

## Reader mode and consent

Light/dark/sepia, 16–26px text, spacing and focus mode are available on the article page. Continue Reading and personalization are both off by default. Signed-in readers, including reader-role accounts without creator privileges, save their own settings and up to 100 reading checkpoints in D1. Guest settings/checkpoints stay in browser local storage. Guest history is not transferred to a signed-in account.

Checkpoints require current publication, an active author, no bilateral block and a matching article revision. Position is saved after reader scrolling, periodically and on page leave. Resume is a manual button on the article page; updates invalidate old checkpoints. Disabling Continue Reading deletes history; clearing history retains the consent preference. Account deletion removes reader settings and checkpoints. Requests carry the expected signed-in account ID to reject writes during account changes. Private reader responses use no-store.

## Smart For You

Only the Recommended sort of the For You discovery tab uses opt-in personalization. It ranks visible stories using declared interests, recency and (when Continue Reading is enabled) topic affinity and a completed-story penalty. Off means no reading-history scoring. Existing follow/topic/editorial/engagement ordering remains available. Trending and Editor's Picks retain their existing definitions.

This is transparent rules-based ranking, not an AI model. Reader history is not derived from anonymous creator analytics.

## Content Health

Creators see their own articles only. Manual checks examine at most six unique destinations per article, two in parallel, with a five-minute cooldown and a 90-second lease. Checks validate HTTPS/public DNS; HEAD requests do not follow redirects. 404/410 are broken, redirects need review, 401/403/429 are restricted, and unsupported addresses/network errors are unverified. Internal media paths require story preview; these are not falsely labeled checked. Extra links are disclosed for manual review.

Reports preserve the checked revision and indicate when content changed. Ninety-day update reminders are advisory. Checks do not edit content, approve stories, republish, queue campaigns or modify social destinations. No scheduler contract changes are required.

## Validation

`node scripts/test-reader-experience.mjs`: isolated D1/Worker tests, mock external link probes, index rebuild/update/delete, body/Hindi search, filters, private drafts and approvals, account/block isolation, consent deletion, revision conflict, checkpoint geometry, health ownership/cooldown/batch limits and safe redirects. Existing platform, social and discovery regression suites also run. No production test articles or real social deliveries are created.

Next phases remain PWA/push, audio, translations, polls, collaboration inbox, payments and controlled title/cover experiments. Real Social Hub delivery still requires provider developer credentials and verification.
