import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import type { StorefrontProductCard } from "@/lib/services/product.service";
import type { Playstyle, SkillLevel } from "@/types/domain.types";
import { ProductCardMotion } from "@/components/motion/StorefrontMotion";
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

export function ProductCard({
  product,
  index = 0,
}: {
  product: StorefrontProductCard;
  index?: number;
}) {
  const inStock = product.totalAvailableStock > 0;
  const specs = derivePaddleSpecScores(product.playstyle, product.skillLevel);
  const specRows = specs
    ? [
        { label: "Power", value: specs.power, delayClass: "delay-75" },
        { label: "Control", value: specs.control, delayClass: "delay-150" },
        { label: "Spin", value: specs.spin, delayClass: "delay-200" },
      ]
    : null;

  return (
    <ProductCardMotion className="h-full" index={index}>
      <Link
        href={`/products/${product.slug}`}
        className="group flex h-full flex-col overflow-hidden rounded-lg border border-[#DCE2DC] bg-white p-3.5 transition-colors hover:border-[#1B5E3F]"
      >
        <div className="relative aspect-square w-full overflow-hidden rounded border border-[#DCE2DC] bg-[#F7F8F5]">
          {product.primaryImageUrl ? (
            <Image
              src={product.primaryImageUrl}
              alt={product.name}
              fill
              loading={index < 4 ? "eager" : undefined}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              className={
                specRows
                  ? "object-cover transition-transform duration-300 ease-out group-hover:-translate-y-4 group-hover:scale-[0.88] group-hover:-rotate-3 group-focus-visible:-translate-y-4 group-focus-visible:scale-[0.88] group-focus-visible:-rotate-3 motion-reduce:transition-none motion-reduce:transform-none"
                  : "object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
              }
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs font-medium text-[#5A6772]">
              No Photo Yet
            </div>
          )}
          {!inStock ? (
            <span className="absolute left-2.5 top-2.5 z-20 rounded bg-[#0E2439] px-2 py-0.5 text-xs font-semibold text-white">
              Sold Out
            </span>
          ) : product.totalAvailableStock <= 5 ? (
            <span className="absolute left-2.5 top-2.5 z-20 rounded bg-[#C8E636] px-2 py-0.5 text-xs font-bold text-[#0E2439]">
              Low Stock
            </span>
          ) : null}

          {specRows ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden translate-y-full bg-[#0E2439]/95 px-3 py-2.5 text-white transition-transform duration-300 ease-out group-hover:translate-y-0 group-focus-visible:translate-y-0 motion-reduce:transition-none sm:block"
            >
              <div className="space-y-1.5">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[48px_1fr_24px] items-center gap-2 text-xs"
                  >
                    <span className="font-medium text-white/85">{row.label}</span>
                    <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
                      <div
                        style={{ "--spec-w": `${row.value}%` } as CSSProperties}
                        className={`h-full w-0 rounded-full bg-[#C8E636] transition-[width] duration-500 ease-out ${row.delayClass} group-hover:w-[var(--spec-w)] group-focus-visible:w-[var(--spec-w)] motion-reduce:w-[var(--spec-w)] motion-reduce:transition-none`}
                      />
                    </div>
                    <span className="text-right font-bold tabular-nums text-[#C8E636]">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col justify-between px-0.5 pt-3.5 pb-0.5">
          <div>
            <p className="text-xs font-semibold text-[#1B5E3F]">
              {product.categoryName}
            </p>
            <h3 className="mt-1 line-clamp-2 text-base font-bold text-[#0E2439] group-hover:text-[#1B5E3F]">
              {product.name}
            </h3>
            {product.brand ? (
              <p className="mt-0.5 text-xs text-[#5A6772]">{product.brand}</p>
            ) : null}
            {product.description ? (
              <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#5A6772]">
                {product.description}
              </p>
            ) : null}

            {specRows ? (
              <div className="mt-3 space-y-1.5 rounded-md border border-[#DCE2DC] bg-[#F7F8F5] px-2.5 py-2 sm:hidden">
                {specRows.map((row) => (
                  <div
                    key={row.label}
                    className="grid grid-cols-[48px_1fr_24px] items-center gap-2 text-xs"
                  >
                    <span className="font-medium text-[#5A6772]">{row.label}</span>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#DCE2DC]">
                      <div
                        style={{ width: `${row.value}%` }}
                        className="h-full rounded-full bg-[#1B5E3F]"
                      />
                    </div>
                    <span className="text-right font-bold tabular-nums text-[#0E2439]">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-[#DCE2DC] pt-3">
            <span className="font-mono text-base font-semibold tabular-nums text-[#0E2439] sm:text-lg">
              {formatPhp(product.displayPriceCentavos)}
            </span>
            <span className="text-xs font-semibold tabular-nums text-[#1B5E3F]">
              {inStock ? `${product.totalAvailableStock} in stock` : "Restocking"}
            </span>
          </div>
        </div>
      </Link>
    </ProductCardMotion>
  );
}
