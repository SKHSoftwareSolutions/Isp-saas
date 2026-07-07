import { z } from "zod";

export const orgProfileSchema = z.object({
  name: z.string().trim().min(2, "Enter your ISP's name"),
  city: z.string().trim().min(2, "Enter your city"),
  isPublicPageEnabled: z.boolean(),
});

/** Must be a public URL under this project's own `org-assets` storage bucket — never an arbitrary attacker-supplied URL, since logo_url renders unauthenticated on the public /isp/[slug] page. */
export const logoUrlSchema = z
  .string()
  .url("Invalid logo URL")
  .refine(
    (url) => !process.env.NEXT_PUBLIC_SUPABASE_URL || url.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/org-assets/`),
    "Logo must be uploaded through the logo uploader",
  );

export const whatsappSettingsSchema = z.object({
  whatsappSenderName: z.string().trim().nullable().optional(),
  whatsappNumber: z.string().trim().nullable().optional(),
});

export const whatsappCredentialsSchema = z.object({
  whatsappToken: z.string().trim().min(1, "Paste your WhatsApp Cloud API access token"),
  whatsappPhoneNumberId: z.string().trim().min(1, "Enter your WhatsApp phone number ID"),
});

export const billingPreferencesSchema = z.object({
  defaultDueDay: z.coerce.number().int().min(1).max(28),
  autoSuspendAfterDays: z.coerce.number().int().positive().nullable(),
  sendPaymentThankyou: z.boolean(),
  autoReconnectOnPayment: z.boolean(),
});

export const inviteStaffSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
});

export const packageFormSchema = z.object({
  name: z.string().trim().min(2, "Enter a package name"),
  speedMbps: z.coerce.number().int().positive("Enter a speed in Mbps"),
  pricePaisa: z.coerce.number().int().positive("Enter a monthly price"),
});

export const routerFormSchema = z.object({
  name: z.string().trim().min(2, "Enter a router name"),
  model: z.string().trim().min(2, "Enter the router model"),
  area: z.string().trim().min(2, "Enter the coverage area"),
  host: z.string().trim().nullable().optional(),
  apiPort: z.coerce.number().int().min(1).max(65535).nullable().optional(),
  apiUsername: z.string().trim().nullable().optional(),
  apiPassword: z.string().nullable().optional(),
  allowSelfSignedCert: z.boolean().default(true),
});
