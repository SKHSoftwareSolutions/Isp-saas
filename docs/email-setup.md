# Email delivery for signup codes and password resets

Out of the box, Supabase Auth sends signup verification codes and password
reset links using its own shared mailer. That mailer is rate-limited (a few
emails per hour, shared across every Supabase project in the world), so it's
unreliable for real ISP owners signing up. Rabta currently uses **Gmail SMTP**
as a free, no-domain-needed fix, with Resend as the natural upgrade once a
domain is bought.

## Current setup: Gmail SMTP (active)

Rabta sends via a real Gmail account using an **App Password** (not the
account's normal login password) over `smtp.gmail.com`. This requires no
domain and sends to any real recipient immediately — Gmail's own daily sending
limit (~500/day) is the only cap.

Configured in `supabase/config.toml`:

```toml
[auth.email.smtp]
enabled = true
host = "smtp.gmail.com"
port = 587
user = "env(GMAIL_SMTP_USER)"
pass = "env(GMAIL_SMTP_APP_PASSWORD)"
admin_email = "env(GMAIL_SMTP_USER)"
sender_name = "Rabta"
```

`GMAIL_SMTP_USER` and `GMAIL_SMTP_APP_PASSWORD` live in `.env.local`
(gitignored, never committed).

### To rotate or change the Gmail account

1. Go to [myaccount.google.com/security](https://myaccount.google.com/security)
   on the Google account you want to send from, and confirm **2-Step
   Verification** is on (App Passwords require it).
2. Go to [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords),
   name it "Rabta", and copy the 16-character password shown.
3. Update `GMAIL_SMTP_USER` and `GMAIL_SMTP_APP_PASSWORD` in `.env.local`.
4. Push it:
   ```
   supabase config push
   ```

### Limitations to be aware of

- **~500 emails/day** cap (standard Gmail account limit). Fine for early
  traction, but a real ISP-SaaS at scale will need to move off this.
- Emails come from a `@gmail.com` address rather than your own domain —
  functional, slightly less "professional"-looking than a branded sender.
- If Google flags unusual sending patterns (e.g. a sudden burst of emails),
  it can temporarily throttle or challenge the account. Space out heavy
  testing.

## Upgrade path: Resend (once you own a domain)

Every transactional email provider (Resend, SendGrid, Postmark, etc.)
requires verifying a domain you own before it will send to arbitrary
recipients — this is a universal anti-spoofing rule, not specific to any one
provider. Once you buy a domain:

1. Go to [resend.com](https://resend.com) (an API key already exists in
   `.env.local` as `RESEND_API_KEY` from earlier setup, or create a new one
   under **API Keys**).
2. Go to **Domains → Add Domain**, enter your domain, and add the DNS records
   Resend shows you (SPF, DKIM, optionally DMARC) at your registrar.
3. Wait for the domain to show **Verified** in Resend.
4. Swap the SMTP block in `supabase/config.toml` to:

   ```toml
   [auth.email.smtp]
   enabled = true
   host = "smtp.resend.com"
   port = 465
   user = "resend"
   pass = "env(RESEND_API_KEY)"
   admin_email = "noreply@yourdomain.com"  # must be on your verified domain
   sender_name = "Rabta"
   ```

5. Push it:
   ```
   supabase config push
   ```

This gets you your own branded sending address and removes Gmail's daily cap.

## Troubleshooting

- **"535-5.7.8 Username and Password not accepted"** — the App Password was
  revoked/regenerated, or 2-Step Verification got turned off on the Gmail
  account. Generate a fresh App Password and update `.env.local`.
- **Emails land in spam** — less likely with Gmail than an unfamiliar
  sending domain, but if it happens, ask recipients to mark the first email
  "Not spam"; this trains Gmail's own filters for that recipient.
- **"Daily user sending limit exceeded"** — you've hit Gmail's ~500/day cap.
  Either wait 24 hours or move to the Resend path above.
