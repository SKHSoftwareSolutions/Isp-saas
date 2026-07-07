import { z } from "zod";

export const paymentMethodSchema = z.enum(["cash", "jazzcash", "easypaisa", "bank_transfer"]);

export const recordPaymentSchema = z.object({
  invoiceId: z.string().uuid(),
  amountPaisa: z.coerce.number().int().positive("Enter an amount greater than zero"),
  method: paymentMethodSchema,
});

export const generateInvoicesSchema = z.object({
  year: z.coerce.number().int().min(2000),
  month: z.coerce.number().int().min(1).max(12),
});
