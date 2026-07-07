import { z } from "zod";

export const submitUpgradeRequestSchema = z.object({
  requestedPlan: z.enum(["basic", "pro"]),
  amountPaisa: z.coerce.number().int().positive("Enter the amount you sent"),
  paymentReference: z.string().trim().min(3, "Enter the transaction/reference ID"),
  screenshotPath: z.string().trim().nullable().optional(),
});
