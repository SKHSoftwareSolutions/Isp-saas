# Setting up real WhatsApp sending

Rabta sends payment reminders, receipts and connection notices over WhatsApp
using Meta's official WhatsApp Cloud API. Until you finish this setup, Rabta
runs in **dry-run mode**: every message is logged to the client's WhatsApp tab
exactly as if it had sent, but nothing actually leaves your server. Nothing is
blocked while you get this set up.

## 1. Create a Meta Business account

1. Go to [business.facebook.com](https://business.facebook.com) and create a
   Business Account for your ISP if you don't already have one.
2. Go to [developers.facebook.com](https://developers.facebook.com), create a
   Meta Developer account, and create a new App. Choose the **Business** app
   type.
3. Add the **WhatsApp** product to your app from the app dashboard.

## 2. Get a test number and try it out

Meta gives every new WhatsApp app a free test phone number automatically —
you can send messages to a handful of verified recipient numbers immediately,
with no business verification needed yet. This is enough to test Rabta end to
end before you go live.

In your app's WhatsApp → API Setup page, you'll find:

- **A temporary access token** (valid ~24 hours — fine for testing, not for
  production)
- **A phone number ID** — a long numeric ID, *not* the phone number itself

Paste both into Rabta under **Settings → WhatsApp Cloud API**. As soon as you
save valid credentials, the "Dry-run mode" badge switches to "Connected" and
real sends begin.

## 3. Get a permanent token (for production)

The temporary token expires in 24 hours. For real use:

1. In Meta Business Settings → System Users, create a System User with **Admin**
   access to your WhatsApp app.
2. Generate a token for that System User with the `whatsapp_business_messaging`
   and `whatsapp_business_management` permissions, set to **never expire**.
3. Paste this permanent token into Rabta instead of the temporary one.

## 4. Verify your business & add your real number

Sending to arbitrary customers (not just verified test numbers) requires:

1. **Business verification** in Meta Business Settings — upload your business
   documents (registration, tax ID, or equivalent). This can take a few days.
2. **Adding your real WhatsApp number** as a new number under the WhatsApp
   product in your app, verified via an SMS/voice code.

Until verification completes, you can fully test Rabta using the free test
number and your own verified personal number as the recipient.

## 5. Message templates

Outside a 24-hour customer-initiated conversation window, WhatsApp only
allows sending **pre-approved templates** — free-form text isn't allowed. Rabta
sends six templates; register each one in Meta → WhatsApp → Message Templates
with these exact variable positions (`{{1}}`, `{{2}}`, ...):

| Template name         | Variables (in order)          | Example                                                                 |
| ---------------------- | ------------------------------ | ------------------------------------------------------------------------ |
| `due_soon`             | first name, amount, due date   | "Reminder: {{1}} sahab, your bill of {{2}} is due on {{3}}…"             |
| `overdue_gentle`       | first name, amount, due date   | "{{1}} sahab, your bill of {{2}} was due on {{3}} and is still pending…" |
| `overdue_firm`         | first name, amount, due date   | "{{1}} sahab, your payment of {{2}} (due {{3}}) is now significantly overdue…" |
| `payment_received`     | first name, amount, remaining  | "Shukriya {{1}} sahab! We received {{2}}…"                               |
| `suspension_notice`    | first name                     | "{{1}} sahab, your connection has been paused due to non-payment…"       |
| `reconnection_notice`  | first name                     | "Good news {{1}} sahab! Your connection has been restored…"             |

The exact wording Rabta uses is in `src/lib/whatsapp-templates.ts` — copy it
into each template submission so the approved version matches. Template
approval is usually automatic within minutes, occasionally up to 24 hours for
manual review.

## 6. Point the webhook at Rabta

The webhook is how delivery statuses and customer replies come back into
Rabta's client detail chat.

1. In your app's WhatsApp → Configuration page, set the **Callback URL** to:

   ```
   https://<your-supabase-project-ref>.supabase.co/functions/v1/whatsapp-webhook
   ```

2. Set the **Verify token** to any string you choose, and set the same value
   as the `WHATSAPP_VERIFY_TOKEN` secret on your Supabase project
   (`supabase secrets set WHATSAPP_VERIFY_TOKEN=your-chosen-string`).
3. Click **Verify and save** — Meta calls the URL once to confirm it matches;
   this only works if the secret is already set.
4. Subscribe to the **messages** webhook field so replies and delivery
   statuses are sent to Rabta.
5. In App Settings → Basic, copy your **App Secret** and set it as the
   `WHATSAPP_APP_SECRET` secret the same way. This lets Rabta verify that
   webhook calls genuinely came from Meta (signature check) rather than
   accept unverified requests.

## Troubleshooting

- **Still seeing "Dry-run mode" after saving credentials?** Double-check the
  phone number ID isn't the phone number itself — it's a separate numeric ID
  shown just above it in the Meta dashboard.
- **Messages logged but marked "failed"?** Open your Meta app's WhatsApp →
  API Setup page and check the token hasn't expired (temporary tokens last
  24 hours) or that the template name matches exactly, including case.
- **Replies not showing up in the client chat?** Confirm the webhook is
  verified (green checkmark in Meta's Configuration page) and subscribed to
  the `messages` field.
