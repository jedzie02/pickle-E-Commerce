"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { hydrateCartAction } from "@/app/actions/cart.actions";
import type { CartValidationResult } from "@/lib/services/cart.service";
import { formatPhp } from "@/lib/utils/currency";
import { useCart } from "@/components/cart/CartProvider";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function CartView() {
  const { items, isHydrated, updateQuantity, removeItem, clearCart } = useCart();
  const [validated, setValidated] = useState<CartValidationResult | null>(null);
  const [validatedKey, setValidatedKey] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const cartKey = useMemo(() => JSON.stringify(items), [items]);
  const loading = isHydrated && items.length > 0 && validatedKey !== cartKey && !error;

  useEffect(() => {
    if (!isHydrated || items.length === 0) return;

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
            err instanceof Error ? err.message : "Failed to validate cart."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [items, isHydrated, cartKey]);

  if (!isHydrated || (loading && !validated)) {
    return (
      <div className="space-y-4">
        <div className="h-28 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-28 animate-pulse rounded-xl bg-neutral-200" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <Card className="p-10 text-center">
        <h2 className="text-lg font-semibold text-neutral-900">
          Your shopping cart is empty
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          Explore pickleball paddles, balls, bags, and accessories to get started.
        </p>
        <Link
          href="/products"
          className={buttonVariants({ className: "mt-5" })}
        >
          Browse Products
        </Link>
      </Card>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        {error ? (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
        ) : null}

        {validated?.hasWarnings ? (
          <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Some items in your cart have updated prices or stock limits. Review the notices below before checking out.
          </p>
        ) : null}

        {(validated?.items ?? []).map((item) => (
          <Card key={item.variantId} className="p-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-neutral-100">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.productName}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                    No photo
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-1">
                {item.productSlug ? (
                  <Link
                    href={`/products/${item.productSlug}`}
                    className="font-semibold text-neutral-900 hover:text-emerald-800 hover:underline"
                  >
                    {item.productName}
                  </Link>
                ) : (
                  <p className="font-semibold text-neutral-900">
                    {item.productName}
                  </p>
                )}

                {item.variantTitle ? (
                  <p className="text-xs text-neutral-500">
                    {item.variantTitle} · SKU: {item.sku}
                  </p>
                ) : null}

                {item.status !== "unavailable" ? (
                  <p className="text-sm font-medium text-neutral-800">
                    {formatPhp(item.unitPriceCentavos)} each
                    {item.priceChanged && item.previousPriceCentavos !== null ? (
                      <span className="ml-2 text-xs text-amber-700">
                        (was {formatPhp(item.previousPriceCentavos)})
                      </span>
                    ) : null}
                  </p>
                ) : null}

                {item.message ? (
                  <p
                    className={`text-xs font-medium ${
                      item.status === "ok" ? "text-amber-700" : "text-red-700"
                    }`}
                  >
                    {item.message}
                  </p>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-4 sm:justify-end">
                {item.status !== "unavailable" && item.availableStock > 0 ? (
                  <div className="flex items-center rounded-md border border-neutral-300">
                    <button
                      type="button"
                      onClick={() =>
                        updateQuantity(item.variantId, item.requestedQuantity - 1)
                      }
                      className="px-2.5 py-1 text-sm hover:bg-neutral-100"
                      aria-label="Decrease quantity"
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center text-sm font-medium">
                      {item.requestedQuantity}
                    </span>
                    <button
                      type="button"
                      disabled={item.requestedQuantity >= item.availableStock}
                      onClick={() =>
                        updateQuantity(item.variantId, item.requestedQuantity + 1)
                      }
                      className="px-2.5 py-1 text-sm hover:bg-neutral-100 disabled:opacity-40"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>
                ) : null}

                <div className="text-right">
                  <p className="font-semibold text-neutral-900">
                    {formatPhp(item.lineTotalCentavos)}
                  </p>
                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </Card>
        ))}

        <div>
          <Button type="button" variant="ghost" size="sm" onClick={clearCart}>
            Clear Cart
          </Button>
        </div>
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-neutral-600">Server-Verified Subtotal</span>
            <span className="font-semibold text-neutral-900">
              {formatPhp(validated?.subtotalCentavos ?? 0)}
            </span>
          </div>
          <p className="text-xs text-neutral-500">
            Philippine shipping fees are calculated at checkout based on your delivery province.
          </p>

          {validated?.canCheckout ? (
            <Link
              href="/checkout"
              className={buttonVariants({ size: "lg", className: "w-full" })}
            >
              Proceed to Checkout
            </Link>
          ) : (
            <Button className="w-full" size="lg" disabled>
              Resolve Cart Issues to Checkout
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
