"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { hydrateCartAction } from "@/app/actions/cart.actions";
import { useCart } from "@/components/cart/CartProvider";
import {
  BAG_CATCH_EVENT,
  TELEMETRY_EASE,
} from "@/components/motion/StorefrontMotion";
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

  const prefersReducedMotion = useReducedMotion();
  const [validated, setValidated] = useState<CartValidationResult | null>(null);
  const [validatedKey, setValidatedKey] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [catchPulseKey, setCatchPulseKey] = useState(0);
  const [catching, setCatching] = useState(false);
  const catchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleCatch = () => {
      setCatchPulseKey((k) => k + 1);
      setCatching(true);
      if (catchTimerRef.current) clearTimeout(catchTimerRef.current);
      catchTimerRef.current = setTimeout(() => setCatching(false), 440);
    };

    window.addEventListener(BAG_CATCH_EVENT, handleCatch);
    return () => {
      window.removeEventListener(BAG_CATCH_EVENT, handleCatch);
      if (catchTimerRef.current) clearTimeout(catchTimerRef.current);
    };
  }, []);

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
      <motion.div
        animate={
          catching && !prefersReducedMotion
            ? { scale: [1, 1.09, 1] }
            : { scale: 1 }
        }
        transition={{ duration: 0.22, ease: TELEMETRY_EASE }}
        whileTap={{ scale: 0.96 }}
        className="inline-block"
      >
        <SheetTrigger
          render={
            <button
              type="button"
              data-cart-bag="true"
              aria-label="Open shopping bag"
              className="relative inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full bg-[#D4F82A] px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-[#0E1014] transition hover:bg-[#C3E81A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:gap-2 sm:px-4 sm:py-2"
            />
          }
        >
          {catching ? (
            <span
              key={catchPulseKey}
              aria-hidden="true"
              className="animate-bag-catch-ring pointer-events-none absolute inset-0 rounded-full"
            />
          ) : null}
          <ShoppingBag className="h-3.5 w-3.5 stroke-[2.25]" />
          <span>Bag</span>
          {isHydrated && totalQuantity > 0 ? (
            <motion.span
              key={totalQuantity}
              initial={prefersReducedMotion ? { opacity: 0.6 } : { scale: 1.25 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.2, ease: TELEMETRY_EASE }}
              className="inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#0E1014] px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none tabular-nums text-[#D4F82A]"
            >
              {totalQuantity}
            </motion.span>
          ) : null}
        </SheetTrigger>
      </motion.div>

      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 border-l border-[#E5E7EB] bg-white p-0 text-[#0E1014] sm:max-w-md"
      >
        <SheetHeader className="border-b border-white/10 bg-[#0E1014] px-5 py-4 text-white">
          <SheetTitle className="font-display text-xl font-bold uppercase tracking-wide text-white">
            Your Bag ({isHydrated ? totalQuantity : 0})
          </SheetTitle>
          <SheetDescription className="text-xs text-[#A1A9B8]">
            Live inventory and PHP pricing verified at checkout.
          </SheetDescription>
        </SheetHeader>

        {/* Free Metro Manila Shipping Progress Bar */}
        <div className="border-b border-[#E5E7EB] bg-[#F4F5F6] px-5 py-3.5">
          <div className="flex items-center justify-between gap-2 text-xs font-semibold">
            <span className="text-[#0E1014]">
              {shipping.unlocked
                ? "Unlocked: Free Metro Manila Shipping"
                : `Add ${formatPhp(shipping.remainingCentavos)} more for Free Metro Manila Shipping`}
            </span>
            <span className="font-mono font-bold tabular-nums text-[#1D4ED8]">
              {shipping.progressPercent}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
            <div
              className={`h-full w-full origin-left rounded-full transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                shipping.unlocked ? "bg-[#15803D]" : "bg-[#0E1014]"
              }`}
              style={{
                transform: `scaleX(${Math.max(0, Math.min(1, shipping.progressPercent / 100))})`,
              }}
            />
          </div>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </p>
          ) : null}

          {!isHydrated || (loading && !validated) ? (
            <div className="space-y-3">
              <div className="h-20 animate-pulse rounded-xl bg-[#F4F5F6]" />
              <div className="h-20 animate-pulse rounded-xl bg-[#F4F5F6]" />
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F4F5F6]">
                <ShoppingBag className="h-5 w-5 text-[#4B5563]" />
              </div>
              <p className="mt-3 font-display text-lg font-bold uppercase tracking-wide text-[#0E1014]">
                Your bag is empty
              </p>
              <p className="mt-1 text-xs text-[#4B5563]">
                Explore raw carbon paddles, outdoor balls, and court gear.
              </p>
              <Link
                href="/products"
                onClick={closeDrawer}
                className={buttonVariants({ size: "sm", className: "mt-5" })}
              >
                Shop All Gear
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              <AnimatePresence initial={false}>
                {(validated?.items ?? []).map((item) => {
                  const atMax = item.requestedQuantity >= item.availableStock;

                  return (
                    <motion.div
                      key={item.variantId}
                      layout={!prefersReducedMotion}
                      initial={
                        prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 6 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0, transition: { duration: 0.12 } }
                          : {
                              opacity: 0,
                              x: 18,
                              transition: { duration: 0.18, ease: TELEMETRY_EASE },
                            }
                      }
                      transition={{ duration: 0.22, ease: TELEMETRY_EASE }}
                      className="flex items-start gap-3.5 py-4 first:pt-0"
                    >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#E5E7EB] bg-[#F4F5F6]">
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.productName}
                          fill
                          sizes="64px"
                          className="object-contain p-1.5"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-[#4B5563]">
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
                          className="line-clamp-1 text-sm font-bold text-[#0E1014] hover:text-[#1D4ED8]"
                        >
                          {item.productName}
                        </Link>
                        <span className="shrink-0 font-mono text-sm font-bold tabular-nums text-[#0E1014]">
                          {formatPhp(item.lineTotalCentavos)}
                        </span>
                      </div>

                      {item.variantTitle ? (
                        <p className="text-xs text-[#4B5563]">
                          {item.variantTitle}
                        </p>
                      ) : null}

                      <div className="flex items-center justify-between pt-1.5">
                        <div className="inline-flex items-center rounded-md border border-[#E5E7EB] bg-[#F4F5F6]">
                          <button
                            type="button"
                            aria-label={`Decrease quantity for ${item.productName}`}
                            onClick={() =>
                              updateQuantity(
                                item.variantId,
                                item.requestedQuantity - 1
                              )
                            }
                            className="px-2 py-1 text-[#0E1014] transition hover:bg-[#E5E7EB]"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums">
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
                            className="px-2 py-1 text-[#0E1014] transition hover:bg-[#E5E7EB] disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeItem(item.variantId)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] transition hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {items.length > 0 ? (
          <SheetFooter className="border-t border-[#E5E7EB] bg-[#F4F5F6] px-5 py-4">
            <div className="w-full space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">
                  Subtotal
                </span>
                <span className="font-mono text-lg font-bold tabular-nums text-[#0E1014]">
                  {formatPhp(subtotalCentavos)}
                </span>
              </div>

              <Link
                href="/checkout"
                onClick={closeDrawer}
                className={buttonVariants({
                  variant: "volt",
                  size: "lg",
                  className: "w-full uppercase tracking-wider",
                })}
              >
                Proceed to Checkout
              </Link>

              <Link
                href="/cart"
                onClick={closeDrawer}
                className="block text-center text-xs font-semibold text-[#0E1014] underline underline-offset-4 hover:text-[#1D4ED8]"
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
