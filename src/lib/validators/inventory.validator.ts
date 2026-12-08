import { z } from "zod";

export const stockAdjustmentSchema = z.object({
  variantId: z.string().uuid("Please select a valid SKU."),
  delta: z.coerce
    .number()
    .int("Adjustment quantity must be a whole number.")
    .refine((n) => n !== 0, "Adjustment quantity cannot be zero.")
    .refine(
      (n) => n >= -10000 && n <= 10000,
      "Adjustment quantity must be between -10,000 and 10,000."
    ),
  reason: z
    .string()
    .trim()
    .min(3, "Please provide a short reason (at least 3 characters).")
    .max(200, "Reason must be 200 characters or fewer."),
});

export type StockAdjustmentInput = z.infer<typeof stockAdjustmentSchema>;
