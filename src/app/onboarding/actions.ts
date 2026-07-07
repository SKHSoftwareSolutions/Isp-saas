"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { orgDetailsSchema } from "@/lib/validators/auth";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";
import { z } from "zod";

export type OnboardingState = { error: string | null };

const onboardingSchema = orgDetailsSchema.extend({
  ownerCnic: z.string().trim().regex(/^\d{13}$/, "CNIC must be 13 digits"),
});

export async function completeOnboardingAction(input: unknown): Promise<OnboardingState> {
  await requireUser();
  const rl = await checkRateLimit("complete_onboarding");
  if (!rl.ok) return { error: rl.error };
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }
  const { name, city, phone, ownerCnic } = parsed.data;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { error } = await supabase.rpc("create_organization", {
    p_name: name,
    p_city: city,
    p_phone: phone,
    p_owner_cnic: ownerCnic,
  });

  if (error) {
    logger.error("auth_onboarding_create_organization_failed", { email: user?.email ?? null, message: error.message });
    return { error: error.message };
  }

  logger.info("auth_onboarding_completed", { email: user?.email ?? null, orgName: name });
  redirect("/app");
}
