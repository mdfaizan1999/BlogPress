# BlogPress Google AdSense setup

The application code, encrypted token storage and callback route are included. The site owner must complete the Google-owned setup below before creators can connect.

1. In Google Cloud Console, create or select the BlogPress project and enable **AdSense Management API**.
2. Configure the OAuth consent screen with the public BlogPress name, support email, authorized domain, homepage, privacy-policy URL and terms URL.
3. Add only this scope: `https://www.googleapis.com/auth/adsense.readonly`.
4. Create a **Web application** OAuth client.
5. Add this exact authorized redirect URI:
   `https://blogpress-swipe-read.ahmadfaizuu1999.chatgpt.site/api/adsense/callback`
6. Add these production secrets to the Site environment and redeploy:
   - `GOOGLE_ADSENSE_CLIENT_ID`
   - `GOOGLE_ADSENSE_CLIENT_SECRET`

Already configured by the deployment:

- `GOOGLE_ADSENSE_REDIRECT_URI`
- `ADSENSE_TOKEN_ENCRYPTION_KEY` (secret, 32 random bytes)

If the production hostname changes to `blogpress.blog`, update both the Google authorized redirect URI and `GOOGLE_ADSENSE_REDIRECT_URI` to `https://blogpress.blog/api/adsense/callback` before creators connect.

Google approval is not bypassed. Each creator must use the Google consent screen, and Google remains responsible for account/site approval, ad serving and payments.
