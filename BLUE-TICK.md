# Creator blue tick

Creators request review from `/profile-settings?tab=verification`. They submit a short explanation and public links showing their identity and original work. The dedicated tab shows pending requests, cancellation, rejection reasons and verification history.

Administrators review requests at `/admin/requests`. Only active administrators can approve or reject. Approval sets the existing server-owned `profiles.verified` flag. Rejection requires a reason. Duplicate pending requests and repeated decisions are rejected. Creators cannot enable verification by sending a profile field.

Administrators can grant or revoke the flag from Users & Roles → Manage user → Blue tick. Verification is separate from role and trusted-publisher permissions; it does not bypass editorial approvals or grant administration.

The shared accessible blue badge appears beside approved creator identities on their profile, story cards and article bylines, creator directory and suggestions, existing swipe view, comments/replies, search results, reading lists, profile previews and the administrator's user list. Unverified creators and sample profiles receive no badge. Public read responses use the current server flag, so revocation is reflected on the next page load or data refresh.

No new schema, payment flow, automatic verification, external identity lookup or credential setup was added. Existing verification records, request history and sharing are preserved. Verification means BlogPress administrator approval; it does not imply verification by an external social platform.

Validation: `node scripts/test-blue-tick.mjs` exercises request/approval/rejection, server-owned state, access/origin/replay checks, public badge rendering and metadata, revocation and unchanged publishing permissions using isolated identities and databases. Platform, community and reader regression suites also cover affected flows. Visual browser QA is skipped as requested by the owner.
