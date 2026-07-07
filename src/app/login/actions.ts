"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loginSchema } from "@/lib/validators/auth";
import { logger } from "@/lib/logger";

export type LoginState = { error: string | null };

export async function loginAction(input: unknown): Promise<LoginState> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid email and password." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    logger.warn("auth_login_failed", { email: parsed.data.email });
    return { error: "Incorrect email or password." };
  }

  logger.info("auth_login_succeeded", { email: parsed.data.email });
  redirect("/app");
}
