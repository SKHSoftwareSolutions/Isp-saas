"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { resetPasswordSchema } from "@/lib/validators/auth";
import { logger } from "@/lib/logger";

export type ResetPasswordState = { error: string | null };

export async function resetPasswordAction(input: unknown): Promise<ResetPasswordState> {
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a password with at least 8 characters." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    logger.warn("auth_reset_password_failed", { email: user?.email ?? null, message: error.message });
    return { error: error.message };
  }

  logger.info("auth_reset_password_completed", { email: user?.email ?? null });
  redirect("/app");
}
