# Reading lists and creator content tools

## Routes

| Route | Audience and behavior |
| --- | --- |
| `/reading-lists` | Active reader/creator: create, rename, remove and share their own lists |
| `/lists/<id>` | Owner for private lists; authorized Site visitors for a shared list |
| `/api/reading-lists` | Scoped reads/writes, current-account guard and exact-origin writes |
| `/api/comments` | Published story threads, author-owned deletion, creator-owned pin and optional in-app reply notices |
| `/creator-library` | Active creator: ZIP exports, RSS controls and correction-note history |
| `/calendar` | Active creator: read-only monthly view of their story, campaign and social schedules |
| `/feeds/<handle>` | RSS 2.0 excerpts for up to 50 eligible published creator stories |
| `/admin/corrections` | Active admin/editor correction review |
| `/api/creator-tools` | Creator-owned data/export/options; separately authorized editorial review and safe public correction reads |

Creator navigation contains Content Library and Editorial Calendar. Reading Lists live in reader navigation. Correction Review is in administration. Existing Site sharing remains unchanged: a shared list or feed on a private Site is not accessible to arbitrary external visitors/RSS services.

## Reading Lists

Lists start private. The first change to public requires explicit confirmation. Only the owner can edit a list, even when its share link is known. Limit: 30 lists per profile and 100 unique stories per list. Only database-backed eligible published stories are added; illustrative samples and unpublished/inactive content are excluded. List reads filter unavailable stories and bilateral blocks for both the curator and current reader. Inactive/deleted curators' lists are unavailable. Changing a list back to private revokes its shared read path. Deleting a list preserves the ordinary Saved stories bookmarks; removing an ordinary bookmark does not silently delete separate list entries.

## Threaded Comments

Existing comments migrate as roots; their text, timestamps and IDs stay intact. Replies are limited to two nested reply levels, at most 200 comments per story. A reply target must be visible, active and belong to the same published story. Hidden or blocked ancestors also hide descendants. Existing comment-pause and reporting/moderation controls remain in use. A story creator can pin one comment or reply; other creators and readers cannot pin on that story. Comment deletion removes its descendant replies and linked reply notifications through cascading references. Users can delete only their own comments; administration retains moderation tools.

Reply notifications are **in-app only**, independent of email, newsletter and browser Push. Consent defaults off. New reply notices target the parent comment's active author, excluding self-replies/blocks; disabling consent removes existing reply notices. Notifications link directly to their comment. No email or Push delivery was added for replies.

## Creator Export

The download is a UTF-8 ZIP containing manifest, creator profile, article JSON, individual Markdown/text stories, links, story SEO, correction-note history and media/link URL references. It contains the creator's own drafts and scheduled stories as well as published work. It excludes provider credentials, subscribers, other creators and analytics identities.

Exports are bounded to **50 stories per part**, with explicit parts and `X-Next-Offset`. All part files carry owner, offset and next-offset metadata. The ZIP includes no original image/video bytes; URL references are not a permanent backup of media. No remote URL is fetched. Keep personal archives private. For consistent multi-part downloads, finish editing before exporting; offsets may move if stories are added/deleted mid-export. Archives fail explicitly rather than silently truncating unusually large link/correction data. No restore/import endpoint is promised by this feature.

## Calendar and RSS

Calendar fetches only the signed-in creator's schedules. The selected display timezone changes the view, never saved dates or approvals. Pending events are labeled as awaiting approval. Mobile uses an agenda; desktop uses a month grid. It does not send or reschedule anything. Existing publishing updater limits/permissions stay unchanged.

RSS uses XML-escaped titles and plain excerpts, stable story GUIDs, publication dates, saved SEO slugs and the creator's existing external redirect choice. It excludes drafts/pending/scheduled stories, inactive/non-publishing creators and no-index stories. Feed access observes creator blocks and the Site's existing audience. Creators can pause their feed. RSS responses are private/no-store to avoid sharing a reader's block-filtered response. Feeds do not syndicate full article content or private revisions.

## Public Correction Notes

Notes do not edit article text or publish a draft. Only an active creator can submit a note for their own published story and its current revision. Existing publishing permissions determine immediate publication versus pending editorial review. Approval rechecks published content, active publishing author and unchanged revision. Repeated approval fails. Notes show only their text and publication date to readers; pending/rejected notes and private article revision history remain private. Creators can withdraw their own pending/published notes. Up to 30 active notes per story are supported. Publication changes, creator inactivity and blocks hide public notes with their story.

## Data and verification

Migration `0014_lyrical_champions.sql` adds nullable comment parent/notification references, a constant-default pin flag, privacy-scoped list/options tables and correction notes. Existing applied migrations are unchanged. The new parent/notification references explicitly cascade deletion. Account deletion removes list/settings data and story-linked records.

Run `node scripts/test-community-tools.mjs`, the existing platform/reader/social/PWA/feed suites, TypeScript and the production build. The new isolated suite covers legacy migration preservation, list confidentiality/sharing/blocking/caps, reply depth/ownership/pinning/consent/cascade, approval/revision gates, calendar ownership, RSS XML/exclusions and genuine ZIP generation with scoped batch contents. Tests create no production records or real deliveries. Browser visual/device QA is not verified here because the Sites-required control-browser skill is unavailable.

Correction review: if a story changes after submission, approval is blocked until the creator submits a fresh note. An authorized editor can still reject the stale note with a reason. Rejection leaves the article and public corrections unchanged.
