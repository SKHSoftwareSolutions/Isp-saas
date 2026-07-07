// Lifecycle emails go through Resend directly (the project's locked email
// tool for application-level email — separate from Supabase Auth's own
// signup/reset emails, which currently run over Gmail SMTP; see
// docs/email-setup.md). Sending to arbitrary recipients requires a verified
// domain in Resend — until one exists, this will fail for any address other
// than the Resend account's own, exactly like the OTP-email situation
// documented there.

const RESEND_API = "https://api.resend.com/emails";

export async function sendLifecycleEmail(
  apiKey: string,
  fromAddress: string,
  to: string,
  subject: string,
  html: string,
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(RESEND_API, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: fromAddress, to: [to], subject, html }),
    });
    if (!res.ok) {
      const body = await res.text();
      return { ok: false, error: `Resend ${res.status}: ${body}` };
    }
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
