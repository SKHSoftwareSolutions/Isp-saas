# Rabta

Multi-tenant B2B SaaS for local internet service providers (ISPs) in Pakistan —
client management, monthly billing with partial payments, WhatsApp payment
reminders, and MikroTik router status monitoring.

See [CLAUDE.md](CLAUDE.md) for the full product spec, locked tech stack, design
system, and multi-tenancy security rules that govern this codebase.

## Stack

- Next.js (App Router) + TypeScript
- Supabase (Postgres, Auth, Storage, Edge Functions) with Row Level Security
- @supabase/ssr for cookie-based auth
- Tailwind CSS (hand-built components, no UI kit)
- Zod for validation
- Resend for email
- @react-pdf/renderer for invoice PDFs
- Netlify for hosting
- vitest for tests

## Getting started

1. Copy `.env.example` to `.env.local` and fill in the values (Supabase project
   settings → API for the Supabase keys; Resend, WhatsApp Cloud API and
   encryption key as they become available).

   ```bash
   cp .env.example .env.local
   ```

2. Install dependencies and start the dev server:

   ```bash
   npm install
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Database

Migrations live in `supabase/migrations` and are applied via the Supabase CLI —
never through the dashboard.

```bash
supabase login                                  # one-time, opens a browser
supabase link --project-ref utbdbimvexufyeteyrvk # one-time, links this repo to the project
supabase migration new <name>                   # create a new migration
supabase db push                                # apply pending migrations to the linked project
supabase gen types typescript --linked > src/lib/database.types.ts
```

Regenerate `src/lib/database.types.ts` after every migration.

✅ Done: the migration above has been applied and types regenerated for this
project (`utbdbimvexufyeteyrvk`).

### Auth config: `supabase config push` instead of the dashboard

`supabase/config.toml`'s `[auth]` section (site URL, redirect allowlist,
`enable_confirmations`, etc.) is pushed straight to the linked project with:

```bash
supabase config push
```

This is the same settings screen as Authentication → URL Configuration in the
dashboard, but scriptable and versioned — prefer it over clicking through the
dashboard. Currently set: **Site URL** `http://localhost:3000`, **Redirect
URLs** `http://localhost:3000/**` (update both for production once deployed).

**Confirm email is off** for signup (`[auth.email] enable_confirmations =
false`): the owner is creating their own account and needs a working session
immediately for `create_organization()` to run, so there's no confirmation
callback to build for that flow. Password **reset** still uses a real emailed
link, since there's no other way to prove email ownership there. Revisit
turning signup confirmation back on before public launch.

### Password reset email template — free-tier limitation

Supabase blocks editing auth email template *content* on free-tier projects
using the default shared mailer (`supabase config push` returns
`"Email template modification is not available for free tier projects..."` —
this is almost certainly also why the dashboard's Email Templates page was
failing to load/save for you). Two ways past it, whenever needed:

1. **Configure custom SMTP** (Project Settings → Auth → SMTP Settings) —
   Resend (already in the locked stack for transactional email) can be used
   here too via its SMTP relay credentials. Unlocks full template editing.
2. **Do nothing** — this is what's currently in place. The unmodified default
   template's `{{ .ConfirmationURL }}` link routes through Supabase's own
   hosted verify endpoint, which redirects back to our app with a `?code=`
   (PKCE) param. [`src/app/auth/confirm/route.ts`](src/app/auth/confirm/route.ts)
   already handles that case (via `exchangeCodeForSession`) alongside the
   `token_hash`-based flow a customized template would use, so password reset
   works today with zero dashboard changes.

The commented-out `[auth.email.template.recovery]` block in `config.toml`
(plus `supabase/templates/recovery.html`) is ready to uncomment once custom
SMTP is configured, if a branded email is wanted later.

## Testing

```bash
npm run test
```

## Design reference

[design-reference/rabta-isp-dashboard.jsx](design-reference/rabta-isp-dashboard.jsx)
is the canonical UI reference — colors, fonts, and component patterns documented
in [CLAUDE.md](CLAUDE.md) are extracted from it. All new UI should match it.
