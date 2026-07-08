# Deploying to Netlify + SEO checklist

This covers taking Rabta from "pushed to GitHub" to a live, indexable
production site. Supabase is already done — the production project (`Isp-saas`,
ref `utbdbimvexufyeteyrvk`) is linked and every migration in
`supabase/migrations` is applied to it. What's left is Netlify + domain + a
few env vars.

## 1. Create the Netlify site

1. Go to [app.netlify.com](https://app.netlify.com) → **Add new site** →
   **Import an existing project** → **GitHub**.
2. Authorize the Netlify GitHub App if prompted, then pick the `Isp-saas`
   repo.
3. Build settings are auto-detected from `netlify.toml` (`npm run build`,
   `@netlify/plugin-nextjs`, Node 20) — leave them as-is.
4. Click **Deploy**. This first deploy will likely fail or serve a broken
   app — expected, since no environment variables are set yet.

## 2. Set environment variables

Netlify → **Site configuration → Environment variables**. Pull the real
values from `.env.local` (never commit that file) and from the Supabase
dashboard for this project:

| Variable | Where to get it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase dashboard → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | same page |
| `SUPABASE_SERVICE_ROLE_KEY` | same page — **never** exposed to the client, only used server-side |
| `NEXT_PUBLIC_APP_URL` | your production URL — start with the `*.netlify.app` one, update once the custom domain is live (§4) |
| `ENCRYPTION_KEY` | from `.env.local` |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` / `_SECRET` | from `.env.local` — see `docs/google-oauth-setup.md` |
| `GMAIL_SMTP_USER` / `GMAIL_SMTP_APP_PASSWORD` | from `.env.local` — see `docs/email-setup.md` |
| `CRON_SECRET` | from `.env.local` |
| `UPGRADE_EASYPAISA_NUMBER`, `UPGRADE_JAZZCASH_NUMBER`, `UPGRADE_BANK_*` | your real payment details — shown to ISP owners on `/app/upgrade` |
| `SUPERADMIN_EMAILS` | comma-separated list of who can access `/superadmin` |

Not needed in Netlify — these are Supabase **Edge Function** secrets, set
separately via `supabase secrets set KEY=value`:
`WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `LIFECYCLE_EMAIL_FROM`,
`RESEND_API_KEY` (once you're off the Gmail SMTP path).

After saving, trigger **Deploys → Trigger deploy → Deploy site** to rebuild
with the new env vars.

## 3. Point Supabase Auth at the production URL

Supabase dashboard → **Authentication → URL Configuration**:
- **Site URL**: your production URL (Netlify subdomain or custom domain).
- **Redirect URLs**: add the production URL (and `/auth/confirm` callback if
  it's listed as a separate allowed redirect).

Skip this and password-reset/email-confirmation links will point at
`localhost` in production.

If Google sign-in is enabled, also add the production callback URL to the
**Authorized redirect URIs** in the Google Cloud OAuth client (see
`docs/google-oauth-setup.md`) — it currently only knows about the dev one.

## 4. Custom domain

1. Netlify → **Domain management → Add a domain**.
2. Add the DNS records Netlify shows you at your registrar (an `A`/`ALIAS`
   record for the apex, or a `CNAME` for a subdomain). Netlify provisions a
   free Let's Encrypt certificate automatically once DNS resolves — usually
   within minutes to an hour.
3. Update `NEXT_PUBLIC_APP_URL` in Netlify env vars to the final domain
   (`https://yourdomain.com`, no trailing slash) and redeploy. This one
   variable drives `sitemap.ts`, `robots.ts`, and every canonical/OG URL in
   `src/lib/seo.ts` — get it right before doing any SEO submission below.
4. Once you own a domain, also revisit `docs/email-setup.md`'s Resend
   upgrade path — Gmail SMTP was always the interim option until a domain
   existed.

## 5. Post-deploy verification

Run through `docs/smoke-test.md` against the live URL (signup, add client,
generate invoice, record payment, download PDF, public ISP page, health
check) — about 10 minutes, catches anything env-var-related that only shows
up in production.

---

## SEO

Most of this is already built — it just needs the domain wired up (§4) and
a couple of external submissions:

**Already in the codebase:**
- `src/app/sitemap.ts` — auto-includes static marketing pages, all
  `/features/*` and `/isp-software/*` programmatic pages, and every live
  `/isp/<slug>` public ISP page from the database.
- `src/app/robots.ts` — allows everything except `/app` and `/api`, points
  at `/sitemap.xml`.
- Per-page `metadata` (title, description, canonical, OpenGraph, Twitter
  card) on the homepage, pricing, and `generateMetadata` on the dynamic
  `/features/[slug]`, `/isp-software/[city]`, and `/isp/[slug]` routes.
- `/api/og` — generates a real OG image per page instead of a static one.
- JSON-LD structured data on the homepage.
- `metadataBase` now set in `src/app/layout.tsx` (was missing — fixed
  alongside this doc, so relative image/icon URLs resolve correctly instead
  of triggering a Next.js build warning).

**What's left, once the domain is live:**
1. [Google Search Console](https://search.google.com/search-console) → add
   the domain as a property → verify via the DNS TXT record method (works
   before or after DNS is fully live) → **Sitemaps** → submit
   `sitemap.xml`.
2. [Bing Webmaster Tools](https://www.bing.com/webmasters) → same idea, or
   import directly from Search Console.
3. Spot-check a few pages with Google's
   [Rich Results Test](https://search.google.com/test/rich-results) against
   the homepage JSON-LD.
4. Everything else (the `/features/*` and `/isp-software/<city>/*`
   programmatic pages) is content-driven SEO — the machinery exists in
   `src/app/features/[slug]/data.ts` and `src/app/isp-software/[city]/data.ts`;
   growing rankings from here is about the copy in those data files and
   getting real ISPs onto `/isp/<slug>` pages (those double as organic
   landing pages once an ISP has a public presence), not more code.
