# BlogPress regression fixes — 14 October 2026

## Reproduced and fixed

- Discover filters from an old account could carry over when the account changed outside Discover and the reader returned. Preferences now belong to the storage identity; callbacks from the old identity cannot write the new account's position or filters.
- Switching Grid/Swipe view could replace the current story position with a previously restored position. Stored filters now contain only filter fields; story/index/scroll position stay separate.
- Delayed reading-progress responses could restore locally cleared or disabled history. Client operations invalidate older progress requests. Server clear and preference changes rotate an opaque history revision in the existing preference JSON; progress writes check that revision both before and inside the conditional SQL write. The revision is server-generated, scoped to the reader and contains no credentials. Existing legacy preferences remain readable without a migration.

An already-open tab with an older history revision may receive a reload notice after preferences/history change in another tab or device. It must not retry old progress automatically.

## Checks

Run each `scripts/test-*.mjs` file with Node and `node node_modules/typescript/bin/tsc --noEmit --incremental false`. The new `scripts/test-client-state.mjs` uses deterministic hook/effect and response fixtures; it does not run a browser or contact production. `scripts/test-reader-experience.mjs` covers rejected stale revisions after clear and disable/re-enable, accepted current revisions, caller-supplied revision isolation and legacy preferences.

Live read-only checks covered public pages/search/PWA files and missing-identity protection on private APIs. No production test users, stories, comments, messages or deliveries were added. Browser visual QA, real signed-in role testing and provider/device delivery remain separate verification limits.

Public Site sharing and the paused publishing automation are preserved. The publishing updater remains limited to active hosted administrators; these fixes do not establish unattended service authorization.
