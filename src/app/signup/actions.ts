"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { signupSchema, verifySignupSchema } from "@/lib/validators/auth";
import { logger } from "@/lib/logger";

const emailSchema = z.string().trim().email("Enter a valid email");

export type SignupState = { error: string | null };

/** Step 1: creates the (unconfirmed) auth user and sends a 6-digit code by email. No org yet — that needs an active session, which only exists after OTP verification. */
export async function signupAction(input: unknown): Promise<SignupState> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }
  const { fullName, email, password } = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });

  if (error) {
    logger.warn("auth_signup_failed", { email, message: error.message });
    return { error: error.message };
  }

  // Supabase returns a success response with an empty `identities` array
  // (instead of an error) when the email is already registered — an
  // anti-enumeration measure so signup can't be used to probe which emails
  // exist. Surface it as a real error instead of silently "sending" nothing.
  if (data.user && data.user.identities?.length === 0) {
    logger.info("auth_signup_already_registered", { email });
    return {
      error:
        "This email is already registered. Try signing in instead — if you already verified it but never finished setting up your ISP, signing in will take you straight to that last step.",
    };
  }

  logger.info("auth_signup_otp_sent", { email });
  return { error: null };
}

export async function resendSignupOtpAction(email: string): Promise<SignupState> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Enter a valid email." };

  const supabase = await createClient();
  const { error } = await supabase.auth.resend({ type: "signup", email: parsed.data });
  if (error) {
    return { error: error.message };
  }
  return { error: null };
}

/** Step 2: verifying the code establishes a session, which lets create_organization run (it needs auth.uid()). */
export async function verifySignupOtpAction(input: unknown): Promise<SignupState> {
  const parsed = verifySignupSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter the 6-digit code." };
  }
  const { email, token, name, city, phone, ownerCnic } = parsed.data;

  const supabase = await createClient();
  const { error: verifyError } = await supabase.auth.verifyOtp({ email, token, type: "signup" });
  if (verifyError) {
    logger.warn("auth_signup_otp_verify_failed", { email, message: verifyError.message });
    return { error: verifyError.message };
  }

  const { error: rpcError } = await supabase.rpc("create_organization", {
    p_name: name,
    p_city: city,
    p_phone: phone,
    p_owner_cnic: ownerCnic,
  });
  if (rpcError) {
    logger.error("auth_signup_create_organization_failed", { email, message: rpcError.message });
    return { error: rpcError.message };
  }

  logger.info("auth_signup_completed", { email, orgName: name });
  redirect("/app");
}
