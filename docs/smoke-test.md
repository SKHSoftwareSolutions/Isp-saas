# Post-deploy smoke test

Run this by hand against the production URL after any deploy that touches
auth, billing, or the public pages. Takes about 10 minutes. Each step says
what "pass" looks like — stop and investigate at the first failure rather
than continuing (later steps often depend on earlier ones working).

## 1. Sign up a real org

1. Go to `https://<your-domain>/signup`.
2. Fill in ISP details (name, city, phone), then your account (name, CNIC,
   email, password).
3. **Pass**: you land on step 3 ("Verify email") and a 6-digit code arrives
   in the inbox you used within ~30 seconds.
4. Enter the code.
5. **Pass**: you're redirected to `/app` and see the "Welcome to Rabta" empty
   state with your ISP's name.

## 2. Add a client

1. Click **Add your first client** (or **Add client** from `/app/clients`).
2. Fill in name, phone, CNIC, address, a custom speed/price (or pick a
   package if you've added one), and generate PPPoE credentials.
3. **Pass**: the client appears in the clients list with an "Unpaid" or
   similar status, and a first invoice was created for them (check
   `/app/billing`).

## 3. Generate invoices

1. Go to `/app/billing`, click **Generate invoices for \<current month\>**.
2. **Pass**: a toast confirms invoices were generated (or "already billed"
   if step 2 already created one for this period — either is fine).

## 4. Record a partial payment

1. On the client's invoice (in `/app/billing` or the client detail page),
   click **Record payment**.
2. Enter an amount **less than** the full balance, pick a method, submit.
3. **Pass**: the invoice shows "Partial" status with the correct remaining
   balance, and the client detail page's banner reflects the same numbers.
4. Try to record a payment that would overpay the invoice (e.g. the full
   original amount again, on top of what's already paid).
5. **Pass**: this is rejected with a clear error, not silently accepted —
   confirms the `record_payment` overpayment guard (§P11) is live in
   production too.

## 5. Download the invoice/receipt PDF

1. From the invoice or client detail page, download the invoice PDF and the
   payment receipt PDF.
2. **Pass**: both open as real PDFs with your ISP's name, the client's name,
   and the correct amounts — not a blank page or a 500 error.

## 6. Send a reminder (dry-run unless WhatsApp is connected)

1. From the client detail page, click **Send reminder**.
2. **Pass**: a toast confirms the reminder was queued. If you haven't
   connected real WhatsApp credentials yet (Settings → WhatsApp Cloud API
   still shows "Dry-run mode"), check the client's message thread shows the
   reminder logged as sent — that's expected and correct, not a bug.

## 7. View the public ISP page logged out

1. Open a private/incognito window (no session).
2. Go to `https://<your-domain>/isp/<your-org-slug>` (the slug is shown in
   Settings, or derived from your ISP name).
3. **Pass**: the page loads with your ISP's name, city, packages/pricing, and
   router online/offline counts — with no login required and no client PII
   (names, phones, addresses) visible anywhere on the page.

## 8. Health check

1. Visit `https://<your-domain>/api/health`.
2. **Pass**: `{"ok":true,"db":"reachable","dbLatencyMs":<a number>}`.

## Cleanup

The test org/client/invoice/payment created above are real data in
production. Either keep them as your own first real account, or delete the
test org via the Supabase dashboard (Table Editor → `organizations` → delete
the row — cascades to everything under it) if you'd rather start clean for
your first real customer.
