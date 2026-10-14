# BlogPress unattended publishing and creator growth

**Unattended publishing is paused.** The Site became public on 9 October 2026. The updater now requires an active signed-in administrator. A Sites service bearer grants Site access but supplies no visitor identity and cannot authorize this public writer. Do not resume the existing hourly task until a supported, independently authenticated unattended path is implemented and verified. Do not use fake visitor identity headers, rotate credentials or change sharing to bypass this requirement.

Read `get_site` for the linked BlogPress Site and use its actual `current_live_url`. Keep service tokens in memory and send them only to that Site in the `OAI-Sites-Authorization` header; never print them, save them, or put them in schedule prompts. GET the contract first. If `serviceAccess` is false, do not attempt unattended POST or deliveries.

GET `/api/publishing-tick` returns the deployed contract without private records. POST the same endpoint with no body. The operation only advances already authorized data:

## Updater access boundary

All POST calls require complete hosted identity, an active administrator role and the exact same-origin Origin header. Missing or partial identities return 401; readers, creators, editors and inactive administrators return 403. A body is rejected; an authorization failure runs none of the publishing or delivery work. GET remains a read-only public contract with no private records and explicitly advertises `authorization: active-admin` and `serviceAccess: false`.

The Admin Dashboard provides a manual Run approved due work button. It uses the signed-in administrator, runs one bounded batch and never retries automatically. Inspect the result before requesting another batch. Keep existing editorial approvals, creator status and recipient opt-ins. It cannot approve submissions or republish stories. This manual path does not establish unattended readiness.

## Authorized work

- Up to 50 approved scheduled stories whose UTC publication time has arrived, with active publishing authors.
- Up to three verified WordPress connections with creator-enabled background sync, when their previous check was at least 55 minutes ago. Each connection fetches up to 20 public articles and stages changes for review. It never republishes or replaces creator stories. Ownership must have been verified with the public homepage meta tag. Remote source access uses public HTTPS, validated DNS and no redirects or credentials.
- Up to five due weekly digests and five approved, due campaigns. Digests include already published stories; campaigns preserve editorial approval and their saved subscriber segment. Newsletter subscriptions are independent of story-email preferences.
- Up to five creator-requested social promotions after their due time and required editorial approval, for active creators and still-published stories on verified connected accounts. Provider credentials stay encrypted; unconfirmed delivery is never retried automatically. Social content imports are manual and staged for review.
- Up to five reader-opt-in story push alerts on registered devices for followed active creators. Reader consent is independent of emails/newsletters. Drafts, pending stories, inactive or blocked accounts, removed subscriptions and unfollowed creators are ineligible. Unconfirmed push delivery is never retried automatically.
- Up to five opt-in email requests using existing delivery configuration. Inactive, blocked or unsubscribed recipients and unavailable creators/content are skipped. Provider acceptance does not establish inbox delivery. No messages are sent if delivery or provider setup is disabled.

Verify HTTP 200 and numeric nonnegative `published`, `emailProcessed`, `sourcesSynced`, `digestsQueued` and `campaignsQueued`, plus numeric nonnegative `socialProcessed` and `pushProcessed` and arrays `syncErrors`, `newsletterErrors`, `socialErrors` and `pushErrors`. Report nonempty error arrays with source/campaign IDs and the failure summary; source errors are also saved for creator review. Retry at most five total calls if any batch fills (`published=50`, `emailProcessed=5`, `sourcesSynced=3`, `digestsQueued=5` or `campaignsQueued=5` or `socialProcessed=5` or `pushProcessed=5`). A non-full following response is the readback that eligible work has drained for this run. Counts on a later call may be zero because the first call already processed it.

Do not supply content, account IDs, approvals, changed dates or recipients to the updater. Do not approve submissions, edit articles, change email/connection settings, add demonstration records, change sharing, or redeploy during routine runs. Preserve opt-ins, creator status and saved approval rules. Report failures only; send no routine success message.

The linked hourly task in Asia/Kolkata is paused because it cannot supply the required hosted administrator identity. Due work requires an explicit administrator run until unattended authorization is restored. Large WordPress blogs progress one 20-post page per eligible source check; manual sync can request the next page sooner. File imports require creator upload; no Blogger background sync is configured.
