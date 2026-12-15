"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { motion } from "motion/react";
import { hydrateCartAction } from "@/app/actions/cart.actions";
import { useCart } from "@/components/cart/CartProvider";
import { buttonVariants } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { CartValidationResult } from "@/lib/services/cart.service";
import { formatPhp } from "@/lib/utils/currency";
import { getFreeShippingProgress } from "@/lib/utils/shipping-progress";

export function CartBadgeLink({
  freeShippingThresholdCentavos,
}: {
  freeShippingThresholdCentavos?: number;
} = {}) {
  const {
    items,
    totalQuantity,
    isHydrated,
    isDrawerOpen,
    setDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  const [validated, setValidated] = useState<CartValidationResult | null>(null);
  const [validatedKey, setValidatedKey] = useState("");
  const [error, setError] = useState<string | null>(null);

  const cartKey = useMemo(() => JSON.stringify(items), [items]);
  const loading =
    isDrawerOpen &&
    isHydrated &&
    items.length > 0 &&
    validatedKey !== cartKey &&
    !error;

  useEffect(() => {
    if (!isDrawerOpen || !isHydrated || items.length === 0) return;

    let cancelled = false;
    hydrateCartAction(items)
      .then((res) => {
        if (!cancelled) {
          setValidated(res);
          setValidatedKey(cartKey);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load bag items."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isDrawerOpen, isHydrated, items, cartKey]);

  const subtotalCentavos =
    items.length === 0 ? 0 : (validated?.subtotalCentavos ?? 0);
  const shipping = getFreeShippingProgress(
    subtotalCentavos,
    freeShippingThresholdCentavos
  );

  return (
    <Sheet open={isDrawerOpen} onOpenChange={setDrawerOpen}>
      <motion.div whileTap={{ scale: 0.97 }} className="inline-block">
        <SheetTrigger
          render={
            <button
              type="button"
              data-cart-bag="true"
              aria-label="Open shopping bag"
              className="inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#0E2439] px-2.5 py-2 text-xs font-medium text-white transition hover:bg-[#183857] sm:gap-2 sm:px-3.5 sm:text-sm"
            />
          }
        >
          <ShoppingBag className="h-4 w-4 text-[#C8E636]" />
          <span>Bag</span>
          {isHydrated && totalQuantity > 0 ? (
            <motion.span
              key={totalQuantity}
              initial={{ scale: 1.25 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 500, damping: 24 }}
              className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#C8E636] px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-[#0E2439]"
            >
              {totalQuantity}
            </motion.span>
          ) : null}
        </SheetTrigger>
      </motion.div>

      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l border-[#DCE2DC] bg-white p-0 text-[#0E2439] sm:max-w-md"
      >
        <SheetHeader className="border-b border-[#DCE2DC] px-5 py-4">
          <SheetTitle className="font-display text-lg font-bold text-[#0E2439]">
            Your Bag ({isHydrated ? totalQuantity : 0})
          </SheetTitle>
          <SheetDescription className="text-xs text-[#5A6772]">
            Live inventory and PHP pricing verified at checkout.
          </SheetDescription>
        </SheetHeader>

        {/* Free Metro Manila Shipping Progress Bar */}
        <div className="border-b border-[#DCE2DC] bg-[#F7F8F5] px-5 py-3">
          <div className="flex items-center justify-between gap-2 text-xs font-medium">
            <span className="text-[#0E2439]">
              {shipping.unlocked
                ? "You've unlocked Free Metro Manila Shipping!"
                : `Add ${formatPhp(shipping.remainingCentavos)} more for Free Metro Manila Shipping`}
            </span>
            <span className="font-mono tabular-nums text-[#1B5E3F]">
              {shipping.progressPercent}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full border border-[#DCE2DC] bg-white">
            <div
              className="h-full bg-gradient-to-r from-[#1B5E3F] to-[#C8E636] transition-all duration-300"
              style={{ width: `${shipping.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-md bg-red-50 p-3 text-xs text-red-700">
              {error}
            </p>
          ) : null}

          {!isHydrated || (loading && !validated) ? (
            <div className="space-y-3">
              <div className="h-20 animate-pulse rounded-lg bg-[#DCE2DC]/50" />
              <div className="h-20 animate-pulse rounded-lg bg-[#DCE2DC]/50" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag className="h-8 w-8 text-[#5A6772]/60" />
              <p className="mt-3 text-sm font-semibold text-[#0E2439]">
                Your bag is empty
              </p>
              <p className="mt-1 text-xs text-[#5A6772]">
                Explore paddles, balls, and court gear to get started.
              </p>
              <Link
                href="/products"
                onClick={closeDrawer}
                className={buttonVariants({ size: "sm", className: "mt-4" })}
              >
                Browse Gear
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#DCE2DC]">
              {(validated?.items ?? []).map((item) => {
                const atMax = item.requestedQuantity >= item.availableStock;

                return (
                  <div
                    key={item.variantId}
                    className="flex items-start gap-3.5 py-3.5 first:pt-0"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded border border-[#DCE2DC] bg-[#F7F8F5]">
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.productName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-[#5A6772]">
                          No photo
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={
                            item.productSlug
                              ? `/products/${item.productSlug}`
                              : "/cart"
                          }
                          onClick={closeDrawer}
                          className="line-clamp-1 text-sm font-bold text-[#0E2439] hover:text-[#1B5E3F]"
                        >
                          {item.productName}
                        </Link>
                        <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-[#0E2439]">
                          {formatPhp(item.lineTotalCentavos)}
                        </span>
                      </div>

                      {item.variantTitle ? (
                        <p className="text-xs text-[#5A6772]">
                          {item.variantTitle}
                        </p>
                      ) : null}

                      <div className="flex items-center justify-between pt-1.5">
                        <div className="inline-flex items-center rounded border border-[#DCE2DC]">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.productName}`}
                            onClick={() =>
                              updateQuantity(
                                item.variantId,
                                item.requestedQuantity - 1
                              )
                            }
                            className="px-2 py-1 text-[#0E2439] transition hover:bg-[#F7F8F5]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums">
                            {item.requestedQuantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity for ${item.productName}`}
                            disabled={atMax}
                            onClick={() =>
                              updateQuantity(
                                item.variantId,
                                item.requestedQuantity + 1
                              )
                            }
                            className="px-2 py-1 text-[#0E2439] transition hover:bg-[#F7F8F5] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.variantId)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#5A6772] transition hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 ? (
          <SheetFooter className="border-t border-[#DCE2DC] bg-[#F7F8F5] px-5 py-4">
            <div className="w-full space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-[#5A6772]">
                  Subtotal
                </span>
                <span className="font-mono text-lg font-bold tabular-nums text-[#0E2439]">
                  {formatPhp(subtotalCentavos)}
                </span>
              </div>

              <Link
                href="/checkout"
                onClick={closeDrawer}
                className={buttonVariants({ size: "lg", className: "w-full" })}
              >
                Proceed to Checkout
              </Link>

              <Link
                href="/cart"
                onClick={closeDrawer}
                className="block text-center text-xs font-semibold text-[#1B5E3F] underline-offset-2 hover:underline"
              >
                View Full Bag
              </Link>
            </div>
          </SheetFooter>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
