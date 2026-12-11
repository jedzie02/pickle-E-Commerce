"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ShieldCheck, Sparkles, Truck } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { useCart } from "@/components/cart/CartProvider";
import { ProductSpecifications } from "@/components/storefront/ProductSpecifications";
import { formatPhp } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type {
  Playstyle,
  ProductImage,
  ProductVariant,
  SkillLevel,
} from "@/types/domain.types";

function computeAvailable(v: ProductVariant): number {
  return Math.max(0, v.stock_quantity - v.reserved_quantity);
}

/**
 * Resolves the image index for a variant via explicit `options.image_id`
 * or a case-insensitive match against image `alt_text`.
 */
export function resolveVariantImageIndex(
  variant: Pick<ProductVariant, "title" | "options">,
  images: ReadonlyArray<Pick<ProductImage, "id" | "alt_text">>
): number | null {
  if (images.length === 0) return null;

  const explicitId = variant.options?.image_id?.trim();
  if (explicitId) {
    const idx = images.findIndex((img) => img.id === explicitId);
    if (idx >= 0) return idx;
  }

  const needles = [variant.options?.color, variant.title]
    .map((s) => s?.trim().toLowerCase())
    .filter((s): s is string => Boolean(s && s.length >= 2));

  for (const needle of needles) {
    const idx = images.findIndex((img) =>
      img.alt_text?.toLowerCase().includes(needle)
    );
    if (idx >= 0) return idx;
  }

  return null;
}

/**
 * Resolves the image index to display when selecting a variant: uses explicit/alt
 * matching when any variant has one, or falls back to variant order when
 * multiple variants and multiple images exist without explicit links.
 */
export function resolveActiveImageForVariant(
  variant: Pick<ProductVariant, "id" | "title" | "options">,
  variants: ReadonlyArray<Pick<ProductVariant, "id" | "title" | "options">>,
  images: ReadonlyArray<Pick<ProductImage, "id" | "alt_text">>
): number | null {
  if (images.length === 0) return null;

  const matched = resolveVariantImageIndex(variant, images);
  if (matched !== null) return matched;

  const hasAnyExplicitMatch = variants.some(
    (v) => resolveVariantImageIndex(v, images) !== null
  );
  if (hasAnyExplicitMatch) {
    return 0;
  }

  if (variants.length > 1 && images.length > 1) {
    const variantIdx = variants.findIndex((v) => v.id === variant.id);
    if (variantIdx >= 0) {
      return variantIdx % images.length;
    }
  }

  return null;
}

export function VariantSelector({
  productName,
  images,
  variants,
  skillLevel,
  playstyle,
}: {
  productName: string;
  images: ProductImage[];
  variants: ProductVariant[];
  skillLevel?: SkillLevel | null;
  playstyle?: Playstyle | null;
}) {
  const { addItem, openDrawer } = useCart();
  const firstInStockIdx = variants.findIndex((v) => computeAvailable(v) > 0);
  const initialVariant = variants[firstInStockIdx >= 0 ? firstInStockIdx : 0];
  const [selectedVariantId, setSelectedVariantId] = useState(
    initialVariant?.id ?? ""
  );
  const [activeImageIdx, setActiveImageIdx] = useState(() => {
    if (!initialVariant) return 0;
    return resolveActiveImageForVariant(initialVariant, variants, images) ?? 0;
  });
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
    const nextImageIdx = resolveActiveImageForVariant(variant, variants, images);
    if (nextImageIdx !== null) {
      setActiveImageIdx(nextImageIdx);
    }
  }

  function handleAddToCart() {
    if (!selectedVariant || available <= 0) return;
    addItem(selectedVariant.id, quantity, selectedVariant.price_centavos);
    const message = `Added ${quantity} × ${productName} (${selectedVariant.title}) to your bag.`;
    setFeedback(message);
    toast.success(message, {
      action: {
        label: "View Bag",
        onClick: () => openDrawer(),
      },
    });
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-stone-200 bg-[#F5EFE6]">
          {activeImage ? (
            <Image
              key={activeImage.id}
              src={activeImage.public_url}
              alt={activeImage.alt_text ?? productName}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-stone-400">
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
                className={`relative aspect-square overflow-hidden rounded-xl border-2 ${
                  idx === activeImageIdx
                    ? "border-[#14532D]"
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
                      className={`rounded-xl border px-3.5 py-2 text-left text-sm transition ${
                        isSelected
                          ? "border-[#14532D] bg-[#F5EFE6] font-semibold text-[#14532D]"
                          : "border-stone-300 bg-white text-stone-800 hover:border-stone-400"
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
                className="h-10 w-20 rounded-xl border border-stone-300 bg-white px-3 text-sm"
              />
              <motion.div
                whileTap={available <= 0 ? undefined : { scale: 0.97 }}
                className="flex-1"
              >
                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  disabled={available <= 0}
                  onClick={handleAddToCart}
                >
                  {available <= 0 ? "Out of Stock" : "Add to Cart"}
                </Button>
              </motion.div>
            </div>

            {feedback ? (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[#14532D]/20 bg-[#F5EFE6] px-3.5 py-2.5 text-sm text-[#14532D]">
                <span>{feedback}</span>
                <Link href="/cart" className="font-semibold underline">
                  View Cart
                </Link>
              </div>
            ) : null}

            <Card className="rounded-lg border-[#DCE2DC] bg-[#F7F8F5] shadow-none">
              <CardContent className="space-y-2.5 p-4 text-xs text-[#0E2439]">
                <p className="font-display text-sm font-bold text-[#0E2439]">
                  CourtLab PH Store Guarantee
                </p>
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#1B5E3F]" />
                  <span>30-Day Manufacturing Defect Warranty</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#1B5E3F]" />
                  <span>Authentic House-Brand Gear</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Truck className="h-4 w-4 shrink-0 text-[#1B5E3F]" />
                  <span>
                    Nationwide PH Delivery (Metro Manila ₱150 · Provincial ₱250 · Free Metro Manila shipping over ₱5,000)
                  </span>
                </div>
              </CardContent>
            </Card>

            <ProductSpecifications
              skillLevel={skillLevel}
              playstyle={playstyle}
              selectedVariant={selectedVariant}
              availableStock={available}
            />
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
