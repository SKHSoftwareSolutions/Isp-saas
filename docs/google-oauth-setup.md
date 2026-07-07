# Setting up "Sign in with Google"

Rabta's login and signup pages show a "Continue with Google" button. Until
you finish this setup, the button is disabled at the Supabase level (Google
sign-ins will fail with an error) — nothing else is affected, and email/password
signup with OTP verification works regardless.

## 1. Create a Google Cloud OAuth client

1. Go to the [Google Cloud Console](https://console.cloud.google.com/) and
   create a new project (or pick an existing one) for Rabta.
2. Go to **APIs & Services → OAuth consent screen**. Choose **External**,
   fill in the app name ("Rabta"), support email, and your domain. Add the
   `.../auth/userinfo.email` and `.../auth/userinfo.profile` scopes (these are
   selected by default).
3. Go to **APIs & Services → Credentials → Create Credentials → OAuth client
   ID**. Choose **Web application**.
4. Under **Authorized redirect URIs**, add your Supabase project's callback
   URL — it's always:

   ```
   https://<your-supabase-project-ref>.supabase.co/auth/v1/callback
   ```

   You can find `<your-supabase-project-ref>` in your Supabase project URL
   (`NEXT_PUBLIC_SUPABASE_URL`).
5. Click **Create**. Copy the **Client ID** and **Client Secret** shown — you'll
   need both in the next step.

## 2. Give the credentials to Rabta

Set two secrets (never commit these to git):

```
supabase secrets set SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=your-client-id
supabase secrets set SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=your-client-secret
```

Then flip the switch in `supabase/config.toml`:

```toml
[auth.external.google]
enabled = true
client_id = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)"
secret = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)"
```

Push the config:

```
supabase config push
```

## 3. Try it out

1. Open `/login` or `/signup` and click **Continue with Google**.
2. After choosing a Google account, you're sent back to Rabta already signed
   in. If this is your first time signing in with that Google account, you'll
   land on `/onboarding` to enter your ISP's name, city, phone and your CNIC —
   Google doesn't give us a CNIC, so we still collect it once, here. If you
   already have an organization, you go straight to `/app`.

## Troubleshooting

- **"redirect_uri_mismatch" from Google** — the redirect URI in your Google
  Cloud OAuth client must match the Supabase callback URL *exactly*, including
  `https://` and no trailing slash.
- **Button click does nothing / instant error** — the app-level Google button
  fails immediately if `enabled = true` hasn't been pushed to your remote
  Supabase project yet, or the client ID/secret env vars aren't set. Check
  `supabase secrets list`.
- **Stuck on `/onboarding` after every Google sign-in** — this means the
  `create_organization` call failed after submitting the onboarding form;
  check the error message shown on the page, and confirm the CNIC is exactly
  13 digits.
