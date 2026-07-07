@AGENTS.md

# Rabta — Project Rules

These rules are binding for every future session. Do not deviate from them without
explicit sign-off from the user.

## 1. Product

Rabta is a multi-tenant B2B SaaS for local internet service providers (ISPs) in
Pakistan, covering client management, monthly billing with partial payments,
WhatsApp payment reminders, and MikroTik router status monitoring. The primary
users are non-technical ISP owners and their office staff — not engineers. Every
screen must read as simple and confidence-inspiring: generous whitespace, plain
language, obvious next actions. Never build dense enterprise-software clutter
(no cramped data-grids-for-the-sake-of-it, no jargon, no configuration screens
disguised as the main workflow). All sample/seed data must be Pakistani (names,
areas/cities, phone formats, CNIC format). All money is PKR, always formatted
with `Rs` and thousands separators (e.g. `Rs 2,500`).

## 2. Locked stack — never substitute

- **Next.js App Router + TypeScript**
- **Supabase**: Postgres, Auth, Storage, and scheduled Edge Functions
- **@supabase/ssr** for cookie-based auth in Next.js (browser + server clients)
- **Postgres Row Level Security** for ALL tenant isolation — no app-level-only checks
- **Zod** on every input (forms, API routes, server actions)
- **Tailwind CSS with hand-built components** — no shadcn, no MUI, no other
  component libraries
- **Resend** for email
- **@react-pdf/renderer** for PDFs (invoices)
- **Netlify** for hosting
- **vitest** for tests

Migrations live in `supabase/migrations` and are written as plain SQL, applied via
the Supabase CLI (`supabase migration new`, `supabase db push`, etc.). Never apply
schema changes by clicking around the Supabase dashboard.

Never install a package outside this locked stack without asking the user first.

## 3. Design system

The canonical reference is [design-reference/rabta-isp-dashboard.jsx](design-reference/rabta-isp-dashboard.jsx).
All future UI must match it exactly — same colors, fonts, spacing, and component
shapes. When in doubt, open that file and copy the pattern rather than inventing
a new one.

### Color tokens

```js
const T = {
  teal: "#0E5E56",
  tealDark: "#0A453F",
  tealTint: "#E4EFED",
  ink: "#122421",
  sub: "#5B6E6A",
  bg: "#F4F7F6",
  line: "#E2E9E7",
  card: "#FFFFFF",
  green: "#15803D", greenBg: "#DCFCE7",
  amber: "#B45309", amberBg: "#FEF3C7",
  red: "#B91C1C", redBg: "#FEE2E2",
  blue: "#1D4ED8", blueBg: "#DBEAFE",
};
```

- `teal` / `tealDark` — primary brand, buttons, active nav, links
- `tealTint` — soft brand backgrounds (icon chips, active nav background, info banners)
- `ink` — primary text
- `sub` — secondary/muted text, labels, placeholders
- `bg` — page background (`#F4F7F6`)
- `line` — all 1px borders (`#E2E9E7`)
- `card` — white surface
- `green`/`greenBg` — success, paid, active, online
- `amber`/`amberBg` — warning, overdue, pending
- `red`/`redBg` — danger, suspended, offline
- `blue`/`blueBg` — informational, partial payment

### Fonts

- **Display / headings**: `'Bricolage Grotesque', sans-serif`
- **Body**: `'Instrument Sans', sans-serif`
- **Money and all numeric values**: `fontVariantNumeric: "tabular-nums"` (tabular
  numerals) so figures align in tables and cards

```js
const fontDisplay = { fontFamily: "'Bricolage Grotesque', sans-serif" };
const fontBody = { fontFamily: "'Instrument Sans', sans-serif" };
const nums = { fontVariantNumeric: "tabular-nums" };
```

Loaded via Google Fonts:
`family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Instrument+Sans:wght@400;500;600;700`

### Component vocabulary

- **Cards**: `rounded-2xl` white background, `1px solid #E2E9E7` border, soft shadow
  (`box-shadow: 0 1px 3px rgba(18,36,33,0.05)`). This is the base surface for
  everything — stat tiles, tables, panels.
- **Pill status badges**: `rounded-full` pill, small leading dot the same color as
  the text, semantic bg/fg pairs (Active/Paid → green, Partial → blue,
  Overdue → amber, Suspended → red, Unpaid → neutral gray). Dot + label, never
  label alone.
- **Filter chips**: row of pill-shaped buttons (`rounded-lg`, not fully round),
  active chip filled `teal` with white text, inactive chips white with `line`
  border and `sub` text.
- **Modal pattern**: fixed overlay `rgba(18,36,33,0.45)`, sheet slides up from
  bottom on mobile (`rounded-t-2xl`) and centers on desktop (`sm:rounded-2xl`,
  `sm:max-w-lg`), title in display font + optional subtitle in `sub`, close (`X`)
  button top-right, clicking the overlay (not the sheet) closes it.
- **Toast pattern**: fixed bottom-center, dark `ink`-colored pill
  (`rounded-xl`, `bg: T.ink`), white text, small check icon in mint
  (`#6EE7B7`), auto-dismiss ~2.8s.
- **WhatsApp chat-bubble pattern**: wrapper background `#EFEAE2` (WhatsApp chat
  wallpaper tone); outgoing/system messages right-aligned with `#D9FDD3`
  background and squared top-right corner; incoming/client messages
  left-aligned white background with squared top-left corner; timestamp in
  `10px`/`#667781`, tabular numerals, with `✓✓` on outgoing messages.
- **Buttons**: solid `teal` primary actions, white-with-border secondary actions,
  semantic solid colors for destructive/positive actions (red for suspend, green
  for record payment), all `rounded-xl` or `rounded-lg`, hover lift
  (`hover:-translate-y-0.5`) on primary CTAs, visible focus rings
  (`focus-visible:outline focus-visible:outline-2`) always in a token color —
  never remove focus styles.
- **Tables**: header row background `#FAFCFB`, uppercase 11–12px muted labels
  with letter-spacing, row hover `#FAFCFB`, `1px` `line`-colored row dividers,
  row actions as icon buttons with semantic hover tints.
- **Inline info banners**: `rounded-xl` soft-tinted block (e.g. `tealTint` or
  `amberBg`) with a small leading icon — used for contextual hints (partial
  payment note, router auto-assignment note, overdue banner on client detail).

## 4. Multi-tenancy rules (security-critical)

- Every tenant table has `org_id uuid NOT NULL references organizations(id)`,
  indexed (`create index ... on table(org_id)`).
- RLS is **enabled on every tenant table with no exceptions**. Policies allow
  access only where `org_id` matches the caller's membership, checked through a
  `security definer` helper function that reads `org_members` for `auth.uid()`
  (e.g. `is_org_member(org_id uuid) returns boolean`). Never write a policy that
  trusts a client-supplied org id directly.
- Browser and server components use the **anon key + user session only**, so RLS
  always applies. The **service role key** is used exclusively inside Edge
  Functions and server-side admin scripts — never in app routes, never shipped
  to the client, never referenced in anything under `src/app` request handlers
  that a browser can reach with attacker-controlled input trusted as-is.
- `org_id` is **never** accepted from request bodies, query params, or URLs as a
  trust boundary. It is always derived server-side from the authenticated user's
  membership row.

## 5. Code conventions

- `src/` layout (app router lives at `src/app`).
- Server components by default; add `"use client"` only where interactivity
  requires it.
- Supabase clients created per `@supabase/ssr` docs:
  - `src/lib/supabase/server.ts` — server component / server action client
  - `src/lib/supabase/client.ts` — browser client
  - `src/lib/supabase/middleware.ts` — session refresh middleware helper
- All money stored as **integer paisa** (rupees × 100) in the database and in
  application logic — never floats for currency. One shared `formatPKR()` helper
  (e.g. in `src/lib/format.ts`) is the only place that turns paisa into a
  displayed `Rs 2,500` string; nothing else formats currency inline.
- Timestamps as `timestamptz`.
- Zod schemas live in `src/lib/validators`, one module per domain entity, and are
  the single source of truth for validating both forms and server input.
- Database types are generated with `supabase gen types typescript` into
  `src/lib/database.types.ts` **after every migration** — never hand-edited.

## 6. Workflow

- Work only within the phase currently assigned — do not start future-phase work
  unprompted.
- Run `npm run build` and fix all type errors before declaring any phase complete.
- Never install a package outside the locked stack (§2) without asking first.
- Regenerate `src/lib/database.types.ts` after every migration, in the same
  change that adds the migration.
