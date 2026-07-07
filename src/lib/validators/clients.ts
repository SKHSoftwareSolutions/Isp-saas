import { z } from "zod";

export const newClientSchema = z
  .object({
    name: z.string().trim().min(3, "Enter the client's full name"),
    phone: z.string().trim().min(7, "Enter a valid phone number"),
    cnic: z.string().trim().regex(/^\d{13}$/, "CNIC must be 13 digits"),
    address: z.string().trim().min(5, "Enter the installation address"),
    city: z.string().trim().nullable().optional(),
    packageId: z.string().uuid().nullable(),
    speedMbps: z.coerce.number().int().positive().nullable(),
    pricePaisa: z.coerce.number().int().positive().nullable(),
    routerId: z.string().uuid().nullable(),
    onu: z.string().trim().nullable().optional(),
    username: z.string().trim().min(3, "Username must be at least 3 characters"),
    password: z.string().min(4, "Password must be at least 4 characters"),
    billingDay: z.coerce.number().int().min(1).max(28),
  })
  .superRefine((val, ctx) => {
    const hasPackage = val.packageId !== null;
    const hasCustom = val.speedMbps !== null && val.pricePaisa !== null;
    if (hasPackage === hasCustom) {
      ctx.addIssue({
        code: "custom",
        path: ["packageId"],
        message: "Choose one of your packages or enter a custom speed and price, not both.",
      });
    }
  });

export type NewClientFormValues = z.infer<typeof newClientSchema>;

export const updateClientSchema = z.object({
  name: z.string().trim().min(3, "Enter the client's full name"),
  phone: z.string().trim().min(7, "Enter a valid phone number"),
  cnic: z.string().trim().regex(/^\d{13}$/, "CNIC must be 13 digits"),
  address: z.string().trim().min(5, "Enter the installation address"),
  city: z.string().trim().nullable().optional(),
  routerId: z.string().uuid().nullable(),
  onu: z.string().trim().nullable().optional(),
});

