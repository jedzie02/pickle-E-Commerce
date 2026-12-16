"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import { motion } from "motion/react";
import { TELEMETRY_EASE } from "@/components/motion/StorefrontMotion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { SkillLevelStockTotals } from "@/lib/services/product.service";
import { buildProductsFilterHref } from "@/lib/utils/product-filter-url";
import type { Category, Playstyle, SkillLevel } from "@/types/domain.types";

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

export function MobileFilterDock({
  categories,
  initialQuery,
  initialCategory,
  initialSort,
  initialInStock,
  initialLevel,
  initialPlaystyle,
  skillLevelStock,
  resultCount,
}: {
  categories: Category[];
  initialQuery: string;
  initialCategory: string;
  initialSort: string;
  initialInStock: boolean;
  initialLevel?: SkillLevel;
  initialPlaystyle?: Playstyle;
  skillLevelStock?: SkillLevelStockTotals;
  resultCount: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(initialSort);
  const [inStock, setInStock] = useState(initialInStock);
  const [level, setLevel] = useState<SkillLevel | undefined>(initialLevel);
  const [playstyle, setPlaystyle] = useState<Playstyle | undefined>(
    initialPlaystyle
  );

  // Count non-category active filters to display on the Filters button badge
  const activeFilterCount =
    (initialQuery ? 1 : 0) +
    (initialSort && initialSort !== "newest" ? 1 : 0) +
    (initialInStock ? 1 : 0) +
    (initialLevel ? 1 : 0) +
    (initialPlaystyle ? 1 : 0);

  function selectCategory(nextCategory: string) {
    router.push(
      buildProductsFilterHref({
        query: initialQuery,
        category: nextCategory,
        sort: initialSort,
        inStock: initialInStock,
        level: initialLevel,
        playstyle: initialPlaystyle,
      })
    );
  }

  function handleApply(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    router.push(
      buildProductsFilterHref({
        query,
        category: initialCategory,
        sort,
        inStock,
        level,
        playstyle,
      })
    );
  }

  function handleReset() {
    setQuery("");
    setSort("newest");
    setInStock(false);
    setLevel(undefined);
    setPlaystyle(undefined);
    setOpen(false);
    router.push(
      initialCategory
        ? buildProductsFilterHref({ category: initialCategory })
        : "/products"
    );
  }

  return (
    <div className="flex items-center gap-2">
      {/* Single-Row Scrollable Category Pills with shared-layout active pill */}
      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => selectCategory("")}
          className={`relative shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-all active:scale-[0.96] motion-reduce:active:scale-100 ${
            initialCategory === ""
              ? "text-[#D4F82A]"
              : "border border-[#E5E7EB] bg-white text-[#0E1014] hover:border-[#0E1014]"
          }`}
        >
          {initialCategory === "" ? (
            <motion.span
              layoutId="mobile-category-pill"
              transition={{ duration: 0.24, ease: TELEMETRY_EASE }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full bg-[#0E1014]"
            />
          ) : null}
          <span className="relative z-10">All Gear</span>
        </button>
        {categories.map((c) => {
          const isSelected = initialCategory === c.slug;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => selectCategory(c.slug)}
              className={`relative shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider transition-all active:scale-[0.96] motion-reduce:active:scale-100 ${
                isSelected
                  ? "text-[#D4F82A]"
                  : "border border-[#E5E7EB] bg-white text-[#0E1014] hover:border-[#0E1014]"
              }`}
            >
              {isSelected ? (
                <motion.span
                  layoutId="mobile-category-pill"
                  transition={{ duration: 0.24, ease: TELEMETRY_EASE }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full bg-[#0E1014]"
                />
              ) : null}
              <span className="relative z-10">{c.name}</span>
            </button>
          );
        })}
      </div>

      {/* Compact Filters Sheet Trigger */}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger
          render={
            <button
              type="button"
              aria-label="Open product filters"
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#0E1014] px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-[#171A21] active:scale-[0.96] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
            />
          }
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#D4F82A]" />
          <span>Filters</span>
          {activeFilterCount > 0 ? (
            <span className="inline-flex min-w-[16px] items-center justify-center rounded-full bg-[#D4F82A] px-1 py-0.5 text-[10px] font-bold leading-none tabular-nums text-[#0E1014]">
              {activeFilterCount}
            </span>
          ) : null}
        </SheetTrigger>

        <SheetContent
          side="bottom"
          className="flex max-h-[85vh] flex-col gap-0 overflow-hidden rounded-t-2xl border-t border-[#262B36] bg-white p-0 text-[#0E1014] [&_[data-slot=sheet-close]]:text-white [&_[data-slot=sheet-close]]:hover:bg-white/10"
        >
          <SheetHeader className="border-b border-white/10 bg-[#0E1014] px-5 py-4 text-left text-white">
            <SheetTitle className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Filter Court Gear
            </SheetTitle>
            <SheetDescription className="text-xs text-[#A1A9B8]">
              Narrow down by keyword, sort order, stock, skill level, or playstyle.
            </SheetDescription>
          </SheetHeader>

          <form
            id="mobile-filter-form"
            onSubmit={handleApply}
            className="flex-1 space-y-5 overflow-y-auto px-5 py-4"
          >
            {/* Search */}
            <div className="space-y-1.5">
              <label
                htmlFor="mobile-filter-q"
                className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4B5563]"
              >
                Search
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
                <Input
                  id="mobile-filter-q"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search paddles, balls, brands..."
                  className="h-11 rounded-xl border-[#E5E7EB] bg-[#F4F5F6] pl-9 text-sm text-[#0E1014] placeholder:text-[#4B5563] focus-visible:bg-white"
                />
              </div>
            </div>

            {/* Sort & Stock */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="mobile-filter-sort"
                  className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4B5563]"
                >
                  Sort By
                </label>
                <select
                  id="mobile-filter-sort"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="flex h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F4F5F6] px-3 py-2 text-sm font-semibold text-[#0E1014] focus:border-[#0E1014] focus:bg-white focus:outline-none"
                >
                  <option value="newest">Newest Arrivals</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
                  Availability
                </span>
                <label className="flex h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm font-semibold text-[#0E1014]">
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => setInStock(e.target.checked)}
                    className="h-4 w-4 rounded border-[#E5E7EB] accent-[#0E1014]"
                  />
                  In stock only
                </label>
              </div>
            </div>

            {/* Skill Level */}
            <div className="space-y-2">
              <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
                Skill Level
              </span>
              <div className="flex flex-wrap gap-2">
                {SKILL_LEVEL_OPTIONS.map((opt) => {
                  const isActive = level === opt.value;
                  const totalStock = skillLevelStock?.[opt.value] ?? 0;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        setLevel(isActive ? undefined : opt.value)
                      }
                      className={
                        isActive
                          ? "inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0E1014] px-3.5 py-1.5 text-xs font-bold text-[#D4F82A] transition active:scale-[0.96] motion-reduce:active:scale-100"
                          : "inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F4F5F6] px-3.5 py-1.5 text-xs font-semibold text-[#0E1014] transition hover:border-[#0E1014] hover:bg-white active:scale-[0.96] motion-reduce:active:scale-100"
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
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Playstyle */}
            <div className="space-y-2">
              <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
                Playstyle
              </span>
              <div className="flex flex-wrap gap-2">
                {PLAYSTYLE_OPTIONS.map((opt) => {
                  const isActive = playstyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() =>
                        setPlaystyle(isActive ? undefined : opt.value)
                      }
                      className={
                        isActive
                          ? "inline-flex cursor-pointer items-center rounded-full bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-bold text-white transition active:scale-[0.96] motion-reduce:active:scale-100"
                          : "inline-flex cursor-pointer items-center rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0E1014] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8] active:scale-[0.96] motion-reduce:active:scale-100"
                      }
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          <SheetFooter className="border-t border-[#E5E7EB] bg-[#F4F5F6] px-5 py-3.5">
            <div className="flex w-full items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleReset}
                className="uppercase tracking-wider text-xs"
              >
                Reset
              </Button>
              <Button
                type="submit"
                form="mobile-filter-form"
                variant="volt"
                size="lg"
                className="flex-1 uppercase tracking-wider text-xs"
              >
                Apply Filters ({resultCount})
              </Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </div>
  );
}
