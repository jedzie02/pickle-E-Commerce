import { z } from "zod";

export const cartLineInputSchema = z.object({
  variantId: z.string().uuid("Invalid product variation ID."),
  quantity: z
    .number()
    .int("Quantity must be a whole number.")
    .positive("Quantity must be at least 1.")
    .max(99, "Maximum quantity per item is 99."),
  seenPriceCentavos: z.number().int().nonnegative().optional(),
});

export const cartHydrateRequestSchema = z.array(cartLineInputSchema).max(50);

export type CartHydrateLine = z.infer<typeof cartLineInputSchema>;
