# Administrator-managed website appearance

Open `/admin/appearance`. Active administrators can edit theme presets, accent/page/card/text colours, body and heading fonts, card corners/spacing, desktop story columns, content width and homepage/footer copy. Site Settings retains site-name, description and logo management.

The local preview shows unsaved settings. Enable customized appearance and save to apply. Discard restores the saved draft; Restore default loads the original appearance for review, and requires Save to apply. New page loads receive persisted settings from D1; existing browser tabs refresh to pick up changes. Changes require no redeployment.

The dedicated `appearance` admin API action saves only one existing `site_settings` key plus an audit record. It enforces an active admin role, same-origin request and current actor; creators, readers and editors cannot change site appearance. The server accepts allowlisted colours/fonts/layout options, enforces text contrast of at least 4.5:1 and picks an appropriate foreground for accent buttons. Homepage/footer copy is rendered as React text. Arbitrary CSS, HTML, scripts, remote fonts or layout sizes are not accepted.

Customization preserves editorial approvals, creator accents, reader-controlled reading themes, sharing, ad delivery configuration and publishing schedules. Mobile grid breakpoints remain responsive; column selection affects large desktop layouts. Invalid legacy appearance data falls back to defaults. No migration or credential change is needed, and the default deployment retains the existing design until an administrator saves customization.

Validation: `scripts/test-appearance.mjs` uses isolated identities/databases to verify access, validation, rendering, unchanged policy/ad settings, independent Site Settings saves, audit history and restoration. Visual browser QA is skipped at the owner's request.

Article pages apply the reader's saved theme, text size, spacing and focus mode without displaying appearance dropdowns or toggles. Those private controls, including saved reading-position consent, live in `/profile-settings?tab=appearance` and save independently through the reader preferences API. `/reading` remains the Continue Reading/history and discovery page and links to Profile Settings for appearance. The article keeps only its progress indicator and an eligible resume button.
