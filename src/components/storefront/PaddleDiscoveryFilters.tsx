"use client";

import Link from "next/link";
import type { SkillLevelStockTotals } from "@/lib/services/product.service";
import type { Playstyle, SkillLevel } from "@/types/domain.types";

const SKILL_LEVEL_OPTIONS: ReadonlyArray<{
  value: SkillLevel;
  title: string;
}> = [
  { value: "beginner", title: "Beginner" },
  { value: "intermediate", title: "Intermediate" },
  { value: "advanced", title: "Advanced / Pro" },
];

const PLAYSTYLE_OPTIONS: ReadonlyArray<{
  value: Playstyle;
  label: string;
}> = [
  { value: "power", label: "Power" },
  { value: "control", label: "Control" },
  { value: "all_court", label: "All-Court" },
];

function buildProductsHref(
  current: {
    q?: string;
    category?: string;
    sort?: string;
    inStock?: boolean;
    level?: SkillLevel;
    playstyle?: Playstyle;
  },
  overrides: {
    level?: SkillLevel | null;
    playstyle?: Playstyle | null;
  }
): string {
  const params = new URLSearchParams();
  if (current.q) params.set("q", current.q);
  if (current.category) params.set("category", current.category);
  if (current.sort && current.sort !== "newest") params.set("sort", current.sort);
  if (current.inStock) params.set("inStock", "true");

  const nextLevel =
    overrides.level === null ? undefined : (overrides.level ?? current.level);
  const nextPlaystyle =
    overrides.playstyle === null
      ? undefined
      : (overrides.playstyle ?? current.playstyle);

  if (nextLevel) params.set("level", nextLevel);
  if (nextPlaystyle) params.set("playstyle", nextPlaystyle);

  const qs = params.toString();
  return qs ? `/products?${qs}` : "/products";
}

export function PaddleDiscoveryFilters({
  activeLevel,
  activePlaystyle,
  skillLevelStock,
  currentQuery,
  currentCategory,
  currentSort,
  currentInStock,
}: {
  activeLevel?: SkillLevel;
  activePlaystyle?: Playstyle;
  skillLevelStock?: SkillLevelStockTotals;
  currentQuery?: string;
  currentCategory?: string;
  currentSort?: string;
  currentInStock?: boolean;
}) {
  const current = {
    q: currentQuery,
    category: currentCategory,
    sort: currentSort,
    inStock: currentInStock,
    level: activeLevel,
    playstyle: activePlaystyle,
  };

  const hasPaddleFilters = Boolean(activeLevel || activePlaystyle);
  const clearHref = buildProductsHref(current, {
    level: null,
    playstyle: null,
  });

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] pt-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
          Skill:
        </span>
        {SKILL_LEVEL_OPTIONS.map((opt) => {
          const isActive = activeLevel === opt.value;
          const totalStock = skillLevelStock?.[opt.value] ?? 0;
          const href = buildProductsHref(current, {
            level: isActive ? null : opt.value,
          });

          return (
            <Link
              key={opt.value}
              href={href}
              className={
                isActive
                  ? "inline-flex items-center gap-1.5 rounded-full bg-[#0E1014] px-3 py-1 text-xs font-bold text-[#D4F82A] transition"
                  : "inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F4F5F6] px-3 py-1 text-xs font-semibold text-[#0E1014] transition hover:border-[#0E1014] hover:bg-white"
              }
            >
              <span>{opt.title}</span>
              <span
                className={`font-mono text-[10px] tabular-nums ${
                  isActive ? "text-white/80" : "text-[#4B5563]"
                }`}
              >
                {totalStock}
              </span>
            </Link>
          );
        })}

        <span className="ml-1 hidden h-4 w-px bg-[#E5E7EB] sm:inline-block" />

        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
          Style:
        </span>
        {PLAYSTYLE_OPTIONS.map((option) => {
          const isActive = activePlaystyle === option.value;
          const href = buildProductsHref(current, {
            playstyle: isActive ? null : option.value,
          });

          return (
            <Link
              key={option.value}
              href={href}
              className={
                isActive
                  ? "inline-flex items-center rounded-full bg-[#1D4ED8] px-3 py-1 text-xs font-bold text-white transition"
                  : "inline-flex items-center rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-semibold text-[#0E1014] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              }
            >
              {option.label}
            </Link>
          );
        })}
      </div>

      {hasPaddleFilters ? (
        <Link
          href={clearHref}
          className="font-mono text-xs font-bold uppercase tracking-wider text-[#1D4ED8] underline underline-offset-4 hover:text-[#0E1014]"
        >
          Clear Paddle Filters
        </Link>
      ) : null}
    </div>
  );
}
