"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, ShieldCheck, Sparkles, Truck } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
import { toast } from "sonner";
import { useCart } from "@/components/cart/CartProvider";
import {
  launchBallToBag,
  TELEMETRY_EASE,
} from "@/components/motion/StorefrontMotion";
import { derivePaddleSpecScores } from "@/components/storefront/ProductCard";
import { PerformanceRatingsPanel } from "@/components/storefront/PerformanceRatingsPanel";
import { ProductSpecifications } from "@/components/storefront/ProductSpecifications";
import { BRAND } from "@/lib/brand";
import { formatPhp } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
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
  const prefersReducedMotion = useReducedMotion();
  const firstInStockIdx = variants.findIndex((v) => computeAvailable(v) > 0);
  const initialVariant = variants[firstInStockIdx >= 0 ? firstInStockIdx : 0];
  const [selectedVariantId, setSelectedVariantId] = useState(
    initialVariant?.id ?? ""
  );
  const [activeImageIdx, setActiveImageIdx] = useState(() => {
    if (!initialVariant) return 0;
    return resolveActiveImageForVariant(initialVariant, variants, images) ?? 0;
  });
  const [imageDirection, setImageDirection] = useState<number>(0);
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });
  const [showStickyBar, setShowStickyBar] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const addToCartRowRef = useRef<HTMLDivElement | null>(null);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) ?? variants[0];

  const available = selectedVariant ? computeAvailable(selectedVariant) : 0;
  const activeImage = images[activeImageIdx];
  const specScores = derivePaddleSpecScores(playstyle, skillLevel);

  useEffect(() => {
    const target = addToCartRowRef.current;
    if (!target || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const scrolledPast =
          !entry.isIntersecting && entry.boundingClientRect.top < 0;
        setShowStickyBar(scrolledPast);
      },
      { threshold: 0 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [selectedVariant?.id]);

  useEffect(() => {
    return () => {
      if (addedTimerRef.current) {
        clearTimeout(addedTimerRef.current);
      }
    };
  }, []);

  function handleSelectThumbnail(idx: number) {
    if (idx === activeImageIdx) return;
    setImageDirection(idx > activeImageIdx ? 1 : -1);
    setActiveImageIdx(idx);
  }

  function handleGallerySwipeEnd(_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) {
    if (images.length <= 1 || isZooming) return;
    const swipedLeft = info.offset.x < -42 || info.velocity.x < -300;
    const swipedRight = info.offset.x > 42 || info.velocity.x > 300;
    if (swipedLeft) {
      setImageDirection(1);
      setActiveImageIdx((prev) => (prev + 1) % images.length);
    } else if (swipedRight) {
      setImageDirection(-1);
      setActiveImageIdx((prev) => (prev - 1 + images.length) % images.length);
    }
  }

  function handleSelectVariant(variant: ProductVariant) {
    setSelectedVariantId(variant.id);
    setFeedback(null);
    const nextAvail = computeAvailable(variant);
    setQuantity((prev) => (nextAvail <= 0 ? 1 : Math.min(prev, nextAvail)));
    const nextImageIdx = resolveActiveImageForVariant(variant, variants, images);
    if (nextImageIdx !== null && nextImageIdx !== activeImageIdx) {
      setImageDirection(0);
      setActiveImageIdx(nextImageIdx);
    }
  }

  function handleAddToCart(sourceEl?: HTMLElement | null) {
    if (!selectedVariant || available <= 0) return;
    addItem(selectedVariant.id, quantity, selectedVariant.price_centavos);
    launchBallToBag(sourceEl ?? null);

    setJustAdded(true);
    if (addedTimerRef.current) {
      clearTimeout(addedTimerRef.current);
    }
    addedTimerRef.current = setTimeout(() => {
      setJustAdded(false);
    }, 1400);

    const message = `Added ${quantity} × ${productName} (${selectedVariant.title}) to your bag.`;
    setFeedback(message);
    toast.success(message, {
      action: {
        label: "View Bag",
        onClick: () => openDrawer(),
      },
    });
  }

  function handleStageMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (prefersReducedMotion || !activeImage || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
    if (!isZooming) setIsZooming(true);
  }

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Studio Photo Stage (Left 7 cols) */}
        <div className="space-y-3 lg:col-span-7">
          <div
            ref={stageRef}
            onMouseMove={handleStageMouseMove}
            onMouseLeave={() => setIsZooming(false)}
            className={`relative aspect-square w-full overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F4F5F6] ${
              activeImage && !prefersReducedMotion ? "sm:cursor-zoom-in" : ""
            }`}
          >
            {activeImage ? (
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div
                  key={activeImage.id}
                  drag={
                    images.length > 1 && !prefersReducedMotion && !isZooming
                      ? "x"
                      : false
                  }
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.22}
                  dragDirectionLock
                  onDragEnd={handleGallerySwipeEnd}
                  initial={
                    prefersReducedMotion
                      ? false
                      : {
                          opacity: 0,
                          x: imageDirection * 32,
                          scale: imageDirection === 0 ? 0.97 : 1,
                        }
                  }
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={
                    prefersReducedMotion
                      ? undefined
                      : {
                          opacity: 0,
                          x: -imageDirection * 32,
                          scale: imageDirection === 0 ? 1.02 : 1,
                        }
                  }
                  transition={{ duration: 0.24, ease: TELEMETRY_EASE }}
                  className="absolute inset-0 touch-pan-y bg-[#F4F5F6]"
                >
                  <div
                    className="relative h-full w-full bg-[#F4F5F6] transition-transform duration-150 ease-out motion-reduce:transition-none"
                    style={{
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                      transform:
                        isZooming && !prefersReducedMotion
                          ? "scale(2.15)"
                          : "scale(1)",
                    }}
                  >
                    <Image
                      src={activeImage.public_url}
                      alt={activeImage.alt_text ?? productName}
                      fill
                      priority
                      loading="eager"
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-contain p-6 mix-blend-multiply sm:p-10"
                    />
                  </div>
                </motion.div>
              </AnimatePresence>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-[#4B5563]">
                No product image uploaded
              </div>
            )}

            {activeImage && !prefersReducedMotion ? (
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute bottom-4 right-4 z-10 hidden rounded-full bg-[#0E1014] px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white transition-opacity duration-200 sm:inline-flex ${
                  isZooming ? "opacity-0" : "opacity-100"
                }`}
              >
                Hover to zoom
              </span>
            ) : null}
          </div>

          {images.length > 1 ? (
            <>
              {/* Mobile swipe pagination indicator pills */}
              <div
                className="flex items-center justify-center gap-1.5 sm:hidden"
                aria-label="Product gallery pagination"
              >
                {images.map((img, idx) => {
                  const isSelected = idx === activeImageIdx;
                  return (
                    <button
                      key={`dot-${img.id}`}
                      type="button"
                      aria-label={`View photo ${idx + 1} of ${images.length}`}
                      aria-current={isSelected ? "true" : undefined}
                      onClick={() => handleSelectThumbnail(idx)}
                      className={`h-1.5 cursor-pointer rounded-full transition-all duration-200 ${
                        isSelected
                          ? "w-6 bg-[#0E1014]"
                          : "w-1.5 bg-[#D1D5DB] hover:bg-[#9CA3AF]"
                      }`}
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-5 gap-2.5">
              {images.map((img, idx) => {
                const isSelected = idx === activeImageIdx;
                return (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => handleSelectThumbnail(idx)}
                    className="relative aspect-square cursor-pointer overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#F4F5F6]"
                  >
                    <Image
                      src={img.public_url}
                      alt={img.alt_text ?? `${productName} thumbnail ${idx + 1}`}
                      fill
                      sizes="100px"
                      className="object-contain p-2 mix-blend-multiply"
                    />
                    {isSelected ? (
                      <motion.span
                        layoutId="active-product-thumb"
                        transition={{
                          type: "spring",
                          stiffness: 480,
                          damping: 32,
                        }}
                        className="pointer-events-none absolute inset-0 rounded-xl border-2 border-[#0E1014]"
                      />
                    ) : null}
                  </button>
                );
              })}
              </div>
            </>
          ) : null}
        </div>

        {/* High-Contrast Buy & Telemetry Column (Right 5 cols) */}
        <div className="space-y-6 lg:col-span-5">
          {selectedVariant ? (
            <>
              <div className="space-y-2.5 border-b border-[#E5E7EB] pb-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-mono text-3xl font-bold tabular-nums text-[#0E1014] sm:text-4xl">
                    {formatPhp(selectedVariant.price_centavos)}
                  </p>
                  {available <= 0 ? (
                    <span className="inline-flex items-center rounded-full bg-red-600 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
                      Out of stock
                    </span>
                  ) : available <= selectedVariant.low_stock_threshold ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4F82A] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider tabular-nums text-[#0E1014]">
                      Only {available} left
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F5F6] px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider tabular-nums text-[#0E1014]">
                      <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                      In stock ({available} available)
                    </span>
                  )}
                </div>
                <p className="font-mono text-xs text-[#4B5563]">
                  SKU: {selectedVariant.sku}
                </p>
              </div>

              {/* Bold Athletic Stat Telemetry for Paddles */}
              {specScores ? (
                <PerformanceRatingsPanel
                  power={specScores.power}
                  control={specScores.control}
                  spin={specScores.spin}
                />
              ) : null}

              <div className="space-y-2.5">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#0E1014]">
                  Select Variation
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {variants.map((v) => {
                    const vAvail = computeAvailable(v);
                    const isSelected = v.id === selectedVariant.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => handleSelectVariant(v)}
                        className={`relative cursor-pointer overflow-hidden rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors duration-150 ${
                          isSelected
                            ? "border-[#0E1014] text-white"
                            : "border-[#E5E7EB] bg-white text-[#0E1014] hover:border-[#0E1014]"
                        } ${vAvail <= 0 ? "opacity-55" : ""}`}
                      >
                        {isSelected ? (
                          <motion.span
                            layoutId="active-variant-bg"
                            transition={{
                              duration: prefersReducedMotion ? 0 : 0.24,
                              ease: TELEMETRY_EASE,
                            }}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-[11px] bg-[#0E1014]"
                          />
                        ) : null}
                        <div className="relative z-10 font-semibold">
                          {v.title}
                        </div>
                        <div
                          className={`relative z-10 mt-0.5 font-mono text-xs font-bold tabular-nums transition-colors duration-150 ${
                            isSelected ? "text-[#D4F82A]" : "text-[#4B5563]"
                          }`}
                        >
                          {formatPhp(v.price_centavos)}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div ref={addToCartRowRef} className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="qty-input"
                    className="font-mono text-xs font-bold uppercase tracking-wider text-[#4B5563]"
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
                    className="h-12 w-20 rounded-xl border border-[#E5E7EB] bg-[#F4F5F6] px-3 font-mono text-sm font-bold tabular-nums text-[#0E1014] focus:border-[#0E1014] focus:bg-white focus:outline-none"
                  />
                </div>
                <motion.div
                  whileTap={available <= 0 ? undefined : { scale: 0.98 }}
                  className="flex-1"
                >
                  <Button
                    type="button"
                    variant={justAdded ? "default" : "volt"}
                    size="lg"
                    className="h-12 w-full rounded-xl text-sm uppercase tracking-wider"
                    disabled={available <= 0}
                    onClick={(e) => handleAddToCart(e.currentTarget)}
                  >
                    {available <= 0 ? (
                      "Out of Stock"
                    ) : justAdded ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-4 w-4 text-[#D4F82A]" />
                        Added to Bag
                      </span>
                    ) : (
                      "Add to Cart"
                    )}
                  </Button>
                </motion.div>
              </div>

              {feedback ? (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#0E1014]/15 bg-[#F4F5F6] px-4 py-3 text-xs font-medium text-[#0E1014]">
                  <span>{feedback}</span>
                  <Link
                    href="/cart"
                    className="shrink-0 font-mono font-bold uppercase tracking-wider text-[#1D4ED8] underline"
                  >
                    View Cart
                  </Link>
                </div>
              ) : null}

              <div className="space-y-2.5 rounded-xl border border-[#E5E7EB] bg-[#F4F5F6] p-4 text-xs text-[#0E1014]">
                <p className="font-display text-base font-bold uppercase tracking-wide text-[#0E1014]">
                  {BRAND.name} Store Guarantee
                </p>
                <div className="flex items-center gap-2.5 text-[#4B5563]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#0E1014]" />
                  <span>30-Day Manufacturing Defect Warranty</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#4B5563]">
                  <Sparkles className="h-4 w-4 shrink-0 text-[#0E1014]" />
                  <span>Authentic House-Brand Gear</span>
                </div>
                <div className="flex items-center gap-2.5 text-[#4B5563]">
                  <Truck className="h-4 w-4 shrink-0 text-[#0E1014]" />
                  <span>
                    Nationwide PH Delivery (Metro Manila ₱150 · Regional rates ₱200–₱350 · Free Metro Manila shipping over ₱5,000)
                  </span>
                </div>
              </div>

              <ProductSpecifications
                skillLevel={skillLevel}
                playstyle={playstyle}
                selectedVariant={selectedVariant}
                availableStock={available}
              />
            </>
          ) : (
            <p className="text-sm text-[#4B5563]">
              No active variations available for this product.
            </p>
          )}
        </div>
      </div>

      {/* Obsidian Sticky Buy Bar */}
      <AnimatePresence>
        {showStickyBar && selectedVariant ? (
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { y: "100%" }}
            animate={{
              y: 0,
              opacity: 1,
              transition: {
                duration: prefersReducedMotion ? 0.14 : 0.26,
                ease: TELEMETRY_EASE,
              },
            }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, transition: { duration: 0.12 } }
                : {
                    y: "100%",
                    transition: { duration: 0.17, ease: TELEMETRY_EASE },
                  }
            }
            className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#0E1014]/95 text-white backdrop-blur-md"
          >
            <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-3 px-4 py-3 sm:px-8 lg:px-12">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-white p-1">
                  {activeImage ? (
                    <Image
                      src={activeImage.public_url}
                      alt={activeImage.alt_text ?? productName}
                      fill
                      sizes="40px"
                      className="object-contain p-0.5"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold uppercase tracking-wide text-white">
                    {productName}
                  </p>
                  {variants.length > 1 ? (
                    <div className="mt-0.5 flex items-center gap-1.5 overflow-x-auto">
                      {variants.map((v) => {
                        const isSelected = v.id === selectedVariant.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => handleSelectVariant(v)}
                            className={`shrink-0 cursor-pointer rounded-full border px-2 py-0.5 text-[11px] font-semibold transition ${
                              isSelected
                                ? "border-[#D4F82A] bg-[#D4F82A] text-[#0E1014]"
                                : "border-white/20 bg-white/5 text-[#A1A9B8] hover:text-white"
                            }`}
                          >
                            {v.title}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="truncate text-xs text-[#A1A9B8]">
                      {selectedVariant.title}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-3">
                <div className="hidden h-6 overflow-hidden font-mono text-base font-bold tabular-nums text-[#D4F82A] sm:block">
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={selectedVariant.price_centavos}
                      initial={prefersReducedMotion ? false : { y: 18, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={prefersReducedMotion ? undefined : { y: -18, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.2, 0.9, 0.3, 1] }}
                      className="block"
                    >
                      {formatPhp(selectedVariant.price_centavos)}
                    </motion.span>
                  </AnimatePresence>
                </div>
                <motion.div whileTap={available <= 0 ? undefined : { scale: 0.97 }}>
                  <Button
                    type="button"
                    variant="volt"
                    size="default"
                    disabled={available <= 0}
                    onClick={(e) => handleAddToCart(e.currentTarget)}
                    className="uppercase tracking-wider text-xs"
                  >
                    {available <= 0 ? (
                      "Out of Stock"
                    ) : justAdded ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="h-4 w-4" />
                        Added
                      </span>
                    ) : (
                      "Add to Cart"
                    )}
                  </Button>
                </motion.div>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
