import { z } from "zod";

export const orgDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your ISP's name")
    .max(120, "ISP name is too long"),
  city: z.string().trim().min(2, "Enter your city").max(80, "City name is too long"),
  phone: z
    .string()
    .trim()
    .min(7, "Enter a valid phone number")
    .max(20, "Phone number is too long"),
});

export const ownerAccountSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter your full name")
    .max(120, "Name is too long"),
  cnic: z.string().trim().regex(/^\d{13}$/, "CNIC must be 13 digits"),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const signupSchema = orgDetailsSchema.extend(ownerAccountSchema.shape);

/** Sent after OTP verification succeeds, to finally create the org (create_organization needs an active session). */
export const verifySignupSchema = orgDetailsSchema.extend({
  email: z.string().trim().email("Enter a valid email"),
  token: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter the 6-digit code"),
  ownerCnic: z.string().trim().regex(/^\d{13}$/, "CNIC must be 13 digits"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
});

export const resetPasswordSchema = z.object({
  password: z.string().min(8, "Password must be at least 8 characters"),
});
