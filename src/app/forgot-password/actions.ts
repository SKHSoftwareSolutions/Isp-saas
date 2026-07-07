"use server";

import { createClient } from "@/lib/supabase/server";
import { forgotPasswordSchema } from "@/lib/validators/auth";
import { logger } from "@/lib/logger";

export type ForgotPasswordState = { error: string | null };

export async function forgotPasswordAction(input: unknown): Promise<ForgotPasswordState> {
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid email." };
  }

  const supabase = await createClient();
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${appUrl}/auth/confirm?next=/reset-password`,
  });

  if (error) {
    logger.warn("auth_forgot_password_failed", { email: parsed.data.email, message: error.message });
    return { error: error.message };
  }

  logger.info("auth_forgot_password_requested", { email: parsed.data.email });
  return { error: null };
}
