import { type EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Handles Supabase's password-recovery email link. Two formats land here,
// depending on whether the "Reset Password" email template has been
// customized (requires a paid plan or custom SMTP — see README):
//
// - Default template (free tier, unmodified): the email's `{{ .ConfirmationURL }}`
//   points at Supabase's hosted verify endpoint, which redirects back here
//   with `?code=...` (PKCE) once verified.
// - Customized template: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next={{ .RedirectTo }}`
//   is hit directly, with `token_hash` + `type` params.
//
// Either way this route establishes the session (via cookies, since only a
// Route Handler — not the /reset-password Server Component — can set them)
// and redirects to `next`.
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = searchParams.get("next") ?? "/reset-password";

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const redirectTo = request.nextUrl.clone();
      redirectTo.pathname = next;
      redirectTo.search = "";
      return NextResponse.redirect(redirectTo);
    }
  }

  if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash });
    if (!error) {
      const redirectTo = request.nextUrl.clone();
      redirectTo.pathname = next;
      redirectTo.search = "";
      return NextResponse.redirect(redirectTo);
    }
  }

  const redirectTo = request.nextUrl.clone();
  redirectTo.pathname = "/forgot-password";
  redirectTo.search = "";
  return NextResponse.redirect(redirectTo);
}
