"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";

export function CartBadgeLink() {
  const { totalQuantity, isHydrated } = useCart();

  return (
    <Link
      href="/cart"
      className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
    >
      <ShoppingBag className="h-4 w-4" />
      <span>Cart</span>
      {isHydrated && totalQuantity > 0 ? (
        <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-xs font-semibold text-white">
          {totalQuantity}
        </span>
      ) : null}
    </Link>
  );
}
