"use client";

import { useEffect } from "react";
import { useCart } from "@/components/cart/CartProvider";

/**
 * Clears the local cart only after Stripe redirects back to /checkout/success,
 * ensuring cancelled Stripe visits preserve the buyer's cart items.
 */
export function ClearCartOnSuccess() {
  const { clearCart } = useCart();

  useEffect(() => {
    clearCart();
  }, [clearCart]);

  return null;
}
