"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { formatPhp } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import type { ProductImage, ProductVariant } from "@/types/domain.types";

function computeAvailable(v: ProductVariant): number {
  return Math.max(0, v.stock_quantity - v.reserved_quantity);
}

export function VariantSelector({
  productName,
  images,
  variants,
}: {
  productName: string;
  images: ProductImage[];
  variants: ProductVariant[];
}) {
  const { addItem } = useCart();
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const firstInStockIdx = variants.findIndex((v) => computeAvailable(v) > 0);
  const [selectedVariantId, setSelectedVariantId] = useState(
    variants[firstInStockIdx >= 0 ? firstInStockIdx : 0]?.id ?? ""
  );
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants[0];

  const available = selectedVariant ? computeAvailable(selectedVariant) : 0;
  const activeImage = images[activeImageIdx];

  function handleSelectVariant(variant: ProductVariant) {
    setSelectedVariantId(variant.id);
    setFeedback(null);
    const nextAvail = computeAvailable(variant);
    setQuantity((prev) => (nextAvail <= 0 ? 1 : Math.min(prev, nextAvail)));
  }

  function handleAddToCart() {
    if (!selectedVariant || available <= 0) return;
    addItem(selectedVariant.id, quantity, selectedVariant.price_centavos);
    setFeedback(
      `Added ${quantity} × ${productName} (${selectedVariant.title}) to your cart.`
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100">
          {activeImage ? (
            <Image
              src={activeImage.public_url}
              alt={activeImage.alt_text ?? productName}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-neutral-400">
              No product image uploaded
            </div>
          )}
        </div>

        {images.length > 1 ? (
          <div className="grid grid-cols-5 gap-2">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`relative aspect-square overflow-hidden rounded-lg border-2 ${
                  idx === activeImageIdx
                    ? "border-emerald-700"
                    : "border-transparent"
                }`}
              >
                <Image
                  src={img.public_url}
                  alt={img.alt_text ?? `${productName} thumbnail ${idx + 1}`}
                  fill
                  sizes="100px"
                  className="object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="space-y-6">
        {selectedVariant ? (
          <>
            <div className="space-y-2">
              <p className="text-3xl font-bold text-neutral-900">
                {formatPhp(selectedVariant.price_centavos)}
              </p>
              <p className="text-xs font-mono text-neutral-500">
                SKU: {selectedVariant.sku}
              </p>
              <div>
                {available <= 0 ? (
                  <span className="inline-block rounded-full bg-red-100 px-3 py-1 text-xs font-medium text-red-800">
                    Out of stock
                  </span>
                ) : available <= selectedVariant.low_stock_threshold ? (
                  <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-800">
                    Only {available} left
                  </span>
                ) : (
                  <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800">
                    In stock ({available} available)
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-neutral-800">
                Select Variation
              </p>
              <div className="flex flex-wrap gap-2">
                {variants.map((v) => {
                  const vAvail = computeAvailable(v);
                  const isSelected = v.id === selectedVariant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVariant(v)}
                      className={`rounded-lg border px-3.5 py-2 text-left text-sm transition ${
                        isSelected
                          ? "border-emerald-700 bg-emerald-50 font-semibold text-emerald-900"
                          : "border-neutral-300 bg-white text-neutral-800 hover:border-neutral-400"
                      } ${vAvail <= 0 ? "opacity-60" : ""}`}
                    >
                      <div>{v.title}</div>
                      <div className="text-xs text-neutral-500">
                        {formatPhp(v.price_centavos)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <label
                htmlFor="qty-input"
                className="text-sm font-medium text-neutral-700"
              >
                Qty
              </label>
              <input
                id="qty-input"
                type="number"
                min={1}
                max={Math.max(1, available)}
                value={quantity}
                disabled={available <= 0}
                onChange={(e) => {
                  const n = Math.floor(Number(e.target.value) || 1);
                  setQuantity(Math.min(Math.max(1, n), Math.max(1, available)));
                }}
                className="h-10 w-20 rounded-md border border-neutral-300 px-3 text-sm"
              />
              <Button
                type="button"
                size="lg"
                className="flex-1"
                disabled={available <= 0}
                onClick={handleAddToCart}
              >
                {available <= 0 ? "Out of Stock" : "Add to Cart"}
              </Button>
            </div>

            {feedback ? (
              <div className="flex items-center justify-between gap-3 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                <span>{feedback}</span>
                <Link href="/cart" className="font-semibold underline">
                  View Cart
                </Link>
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-neutral-500">
            No active variations available for this product.
          </p>
        )}
      </div>
    </div>
  );
}
