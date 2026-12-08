"use server";

import {
  validateAndHydrateCart,
  type CartValidationResult,
} from "@/lib/services/cart.service";
import {
  cartHydrateRequestSchema,
  type CartHydrateLine,
} from "@/lib/validators/cart.validator";

export async function hydrateCartAction(
  rawItems: CartHydrateLine[]
): Promise<CartValidationResult> {
  const parsed = cartHydrateRequestSchema.safeParse(rawItems);
  if (!parsed.success) {
    throw new Error(
      parsed.error.issues[0]?.message ?? "Invalid shopping cart payload."
    );
  }

  return validateAndHydrateCart(parsed.data);
}
