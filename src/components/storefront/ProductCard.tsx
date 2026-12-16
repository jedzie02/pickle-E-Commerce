import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import type { StorefrontProductCard } from "@/lib/services/product.service";
import type { Playstyle, SkillLevel } from "@/types/domain.types";
import { ProductCardMotion } from "@/components/motion/StorefrontMotion";
import { QuickAddButton } from "@/components/storefront/QuickAddButton";
import { formatPhp } from "@/lib/utils/currency";

interface PaddleSpecScores {
  power: number;
  control: number;
  spin: number;
}

const PLAYSTYLE_BASE: Record<Playstyle, PaddleSpecScores> = {
  power: { power: 90, control: 70, spin: 84 },
  control: { power: 62, control: 92, spin: 78 },
  all_court: { power: 76, control: 84, spin: 82 },
};

const SKILL_MODIFIER: Record<SkillLevel, PaddleSpecScores> = {
  beginner: { power: -4, control: 4, spin: -6 },
  intermediate: { power: 0, control: 0, spin: 0 },
  advanced: { power: 4, control: 2, spin: 8 },
};

function clampScore(value: number) {
  return Math.max(40, Math.min(98, value));
}

export function derivePaddleSpecScores(
  playstyle?: Playstyle | null,
  skillLevel?: SkillLevel | null
): PaddleSpecScores | null {
  if (!playstyle && !skillLevel) {
    return null;
  }

  const base = playstyle ? PLAYSTYLE_BASE[playstyle] : PLAYSTYLE_BASE.all_court;
  const mod = skillLevel ? SKILL_MODIFIER[skillLevel] : SKILL_MODIFIER.intermediate;

  return {
    power: clampScore(base.power + mod.power),
    control: clampScore(base.control + mod.control),
    spin: clampScore(base.spin + mod.spin),
  };
}

function getCornerBadgeLabel(
  specs: PaddleSpecScores | null,
  playstyle?: Playstyle | null
): string | null {
  if (!specs) return null;
  if (playstyle === "power") return `PWR ${specs.power}`;
  if (playstyle === "control") return `CTRL ${specs.control}`;
  return `SPN ${specs.spin}`;
}

export function ProductCard({
  product,
  index = 0,
}: {
  product: StorefrontProductCard;
  index?: number;
}) {
  const inStock = product.totalAvailableStock > 0;
  const specs = derivePaddleSpecScores(product.playstyle, product.skillLevel);
  const cornerBadge = getCornerBadgeLabel(specs, product.playstyle);
  const specRows = specs
    ? [
        { label: "Power", value: specs.power, delayClass: "delay-75" },
        { label: "Control", value: specs.control, delayClass: "delay-150" },
        { label: "Spin", value: specs.spin, delayClass: "delay-200" },
      ]
    : null;

  return (
    <ProductCardMotion className="h-full" index={index}>
      <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-[#E5E7EB] bg-white transition-colors hover:border-[#0E1014]">
        <Link
          href={`/products/${product.slug}`}
          className="flex flex-1 flex-col focus-visible:outline-none"
        >
          <div
            style={{ animationDelay: `${Math.min(index, 7) * 45}ms` }}
            className="animate-card-stage-unmask relative aspect-square w-full overflow-hidden bg-[#F4F5F6]"
          >
            {product.primaryImageUrl ? (
              <Image
                src={product.primaryImageUrl}
                alt={product.name}
                fill
                loading={index < 4 ? "eager" : undefined}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className={
                  specRows
                    ? "object-contain p-5 mix-blend-multiply transition-transform duration-300 ease-out group-hover:-translate-y-3 group-hover:scale-[0.93] group-hover:-rotate-2 motion-reduce:transition-none motion-reduce:transform-none"
                    : "object-contain p-5 mix-blend-multiply transition-transform duration-200 ease-out group-hover:scale-[1.04] motion-reduce:transition-none"
                }
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
                No Photo Yet
              </div>
            )}

            {/* Top-left stock status badge */}
            {!inStock ? (
              <span className="absolute left-3 top-3 z-20 rounded-full bg-[#0E1014] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                Sold Out
              </span>
            ) : product.totalAvailableStock <= 5 ? (
              <span className="absolute left-3 top-3 z-20 rounded-full bg-[#D4F82A] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#0E1014]">
                Low Stock
              </span>
            ) : null}

            {/* Top-right Hardcourt Blue performance pill */}
            {cornerBadge ? (
              <span className="absolute right-3 top-3 z-20 rounded-full bg-[#1D4ED8] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider tabular-nums text-white">
                {cornerBadge}
              </span>
            ) : null}

            {/* Hover spec telemetry drawer on desktop (75ms hover-intent enter, 0ms instant exit, GPU scaleX bars) */}
            {specRows ? (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden translate-y-full bg-[#0E1014]/95 px-3.5 py-3 text-white transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-y-0 group-hover:delay-75 motion-reduce:transition-none sm:block"
              >
                <div className="space-y-1.5">
                  {specRows.map((row) => (
                    <div
                      key={row.label}
                      className="grid grid-cols-[48px_1fr_24px] items-center gap-2 text-xs"
                    >
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#A1A9B8]">
                        {row.label}
                      </span>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                        <div
                          style={{ width: `${row.value}%` } as CSSProperties}
                          className={`h-full origin-left scale-x-0 rounded-full bg-[#D4F82A] transition-transform duration-350 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100 ${row.delayClass} motion-reduce:scale-x-100 motion-reduce:transition-none`}
                        />
                      </div>
                      <span className="text-right font-mono text-[11px] font-bold tabular-nums text-[#D4F82A]">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex flex-1 flex-col px-4 pt-4 pb-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#4B5563]">
              <span>{product.categoryName}</span>
              {product.brand ? (
                <span className="truncate text-[#1D4ED8]">{product.brand}</span>
              ) : null}
            </div>

            <h3 className="mt-1.5 line-clamp-2 font-display text-lg font-bold uppercase leading-snug tracking-tight text-[#0E1014] group-hover:text-[#1D4ED8]">
              {product.name}
            </h3>

            {product.description ? (
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#4B5563]">
                {product.description}
              </p>
            ) : null}

            {/* Mobile visible spec bars */}
            {specRows ? (
              <div className="mt-3 space-y-1.5 rounded-lg bg-[#F4F5F6] px-2.5 py-2 sm:hidden">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[48px_1fr_24px] items-center gap-2 text-xs"
                  >
                    <span className="font-mono text-[10px] uppercase text-[#4B5563]">
                      {row.label}
                    </span>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
                      <div
                        style={{ width: `${row.value}%` }}
                        className="h-full rounded-full bg-[#0E1014]"
                      />
                    </div>
                    <span className="text-right font-mono text-[11px] font-bold tabular-nums text-[#0E1014]">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </Link>

        {/* Bottom price + live stock + 1-tap Quick Add row */}
        <div className="mt-auto border-t border-[#E5E7EB] px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-mono text-base font-bold tabular-nums text-[#0E1014]">
                {formatPhp(product.displayPriceCentavos)}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide tabular-nums text-[#4B5563]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    inStock ? "bg-[#15803D]" : "bg-red-500"
                  }`}
                />
                {inStock
                  ? `${product.totalAvailableStock} in stock`
                  : "Restocking"}
              </p>
            </div>

            {product.defaultVariantId ? (
              <QuickAddButton
                variantId={product.defaultVariantId}
                productName={product.name}
                disabled={!inStock}
              />
            ) : null}
          </div>
        </div>
      </article>
    </ProductCardMotion>
  );
}
