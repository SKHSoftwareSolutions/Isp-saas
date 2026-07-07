# Deploying Rabta to production

A repeatable, from-scratch path to a live production deployment. Follow it in
order the first time; after that, ordinary changes just need a `git push` to
`main` (Netlify auto-deploys) plus `supabase db push` for any new migrations.

## 1. Create the production Supabase project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) → **New
   project**. Pick a strong database password and save it somewhere safe
   (a password manager, not a chat or doc) — you'll need it for `supabase link`.
2. Note the **project ref** (in the project URL,
   `https://supabase.com/dashboard/project/<ref>`) and the **API URL** +
   **anon key** + **service role key** from Project Settings → API.

### Link the CLI and push migrations

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

This applies every file in `supabase/migrations/` in order, including the
`cron_automation` migration that sets up `pg_cron`/`pg_net`/Vault and schedules
the four cron Edge Functions. After it finishes, regenerate types once more
against the production project to be sure they match exactly:

```bash
npx supabase gen types typescript --linked > src/lib/database.types.ts
```

### Deploy Edge Functions and set their secrets

```bash
npx supabase functions deploy payment-reminders generate-invoices overdue-sweep router-health whatsapp-webhook

npx supabase secrets set \
  ENCRYPTION_KEY=<same value as your app's ENCRYPTION_KEY> \
  CRON_SECRET=<a new random shared secret> \
  WHATSAPP_VERIFY_TOKEN=<a string you choose> \
  WHATSAPP_APP_SECRET=<from your Meta app settings — see docs/whatsapp-setup.md>
```

Then store the same `CRON_SECRET` value in the database itself, which is
what `pg_cron`'s scheduled HTTP calls actually read from (see
`set_cron_secret()` in the `cron_automation` migration):

```sql
-- Run once via the SQL Editor in the Supabase dashboard, or psql:
select set_cron_secret('paste-the-same-CRON_SECRET-value-here');
```

## 2. Netlify

1. Go to [app.netlify.com](https://app.netlify.com) → **Add new site → Import
   an existing project**, pick the GitHub repo.
2. Build settings: Netlify auto-detects `netlify.toml` in this repo, which
   already sets `command = "npm run build"` and loads
   `@netlify/plugin-nextjs` (installed as a dev dependency) — no manual
   configuration needed here.
3. Under **Site settings → Environment variables**, add every variable from
   `.env.example` with real production values:

   | Variable | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your production project's API URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your production anon key |
   | `SUPABASE_SERVICE_ROLE_KEY` | Your production service role key — **never** expose this with a `NEXT_PUBLIC_` prefix |
   | `NEXT_PUBLIC_APP_URL` | Your final production URL (custom domain once you have one — see §3) |
   | `ENCRYPTION_KEY` | Same value set as the Edge Function secret above |
   | `CRON_SECRET` | Same value set as the Edge Function secret + stored in Vault above |
   | `RESEND_API_KEY` / `GMAIL_SMTP_USER` / `GMAIL_SMTP_APP_PASSWORD` | See §4 |
   | `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` / `_SECRET` | See docs/google-oauth-setup.md |

4. Deploy. Netlify gives you a `*.netlify.app` URL immediately — good enough
   to smoke-test (docs/smoke-test.md) before pointing a real domain at it.

## 3. Custom domain

1. In Netlify: **Site settings → Domain management → Add a domain**.
2. Add your apex domain (e.g. `rabta.pk`) and `www.rabta.pk`. Netlify shows
   you the DNS records to add at your registrar — typically an `A`/`ALIAS`
   record for the apex and a `CNAME` for `www`.
3. Set the primary domain (Netlify redirects the other to it — pick apex or
   `www`, doesn't matter which as long as it's consistent). **HTTPS is
   automatic**: Netlify provisions a Let's Encrypt certificate once DNS
   propagates, and forces HTTPS by default — no config needed.
4. Update `NEXT_PUBLIC_APP_URL` in Netlify's env vars to the final domain
   (`https://rabta.pk`, no trailing slash) and redeploy.
5. **Confirm sitemap/robots serve on the real domain** — both already derive
   from `NEXT_PUBLIC_APP_URL` (see `src/lib/seo.ts`), so once step 4 is done
   just visit `https://rabta.pk/sitemap.xml` and `https://rabta.pk/robots.txt`
   and check the URLs inside point at your real domain, not `localhost` or
   the `*.netlify.app` one.

## 4. Email for production (signup codes, password resets)

Two options — see `docs/email-setup.md` for full detail on both:

- **Gmail SMTP** (what's configured in dev): free, no domain needed, ~500
  emails/day cap. Fine to launch with.
- **Resend + your domain** (recommended once you have one): verify your
  domain's SPF/DKIM records in Resend, then flip `supabase/config.toml`'s
  `[auth.email.smtp]` block to the Resend settings in that doc and
  `supabase config push`.

## 5. Supabase Auth production settings

```bash
supabase config push
```

pushes everything already in `supabase/config.toml`, but double-check these
before you do, since they're easy to leave pointed at `localhost`:

- `site_url` → your production URL (`https://rabta.pk`)
- `additional_redirect_urls` → `["https://rabta.pk/**"]`
- `[auth.external.google]` → `enabled = true` once you have real credentials
  (docs/google-oauth-setup.md), with the Supabase callback URL
  (`https://<project-ref>.supabase.co/auth/v1/callback`) added in Google
  Cloud Console
- `[auth.email.smtp]` → Gmail or Resend per §4, not Supabase's default shared
  mailer (rate-limited to a handful of emails/hour)

## 6. Preflight check

Before every deploy (and automatically in CI on push to `main` — see
`.github/workflows/ci.yml`):

```bash
npm run preflight
```

Confirms required env vars are set, the database is reachable, and every
local migration has been pushed to the linked remote project. CI's preflight
step needs a `SUPABASE_ACCESS_TOKEN` repo secret (a personal access token
from [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens))
to link and check migration status non-interactively.

## 7. Post-deploy smoke test

See `docs/smoke-test.md` — walk through it once after every production
deploy that touches auth, billing, or the public pages.

## 8. Search engine submission

1. **Google Search Console**: go to
   [search.google.com/search-console](https://search.google.com/search-console),
   add your domain as a property (DNS verification, or the HTML-file method
   if you'd rather not touch DNS again), then **Sitemaps → Add a new
   sitemap** → submit `sitemap.xml`.
2. **Bing Webmaster Tools**: go to
   [www.bing.com/webmasters](https://www.bing.com/webmasters) — it can
   import your Search Console property directly (much faster than
   re-verifying), or verify separately the same way. Submit `sitemap.xml`
   there too.

## 9. Uptime monitoring

1. Go to [uptimerobot.com](https://uptimerobot.com) (free tier is enough) →
   **Add New Monitor**.
2. Monitor type: **HTTP(s)**. URL: `https://rabta.pk/api/health`. Interval:
   5 minutes (free tier default).
3. Add an alert contact (email, or Slack/Telegram if you use them) so you
   actually get notified — the health check is only useful if someone sees
   it fire.
