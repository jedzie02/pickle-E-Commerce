"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Search } from "lucide-react";
import { motion } from "motion/react";
import { TELEMETRY_EASE } from "@/components/motion/StorefrontMotion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  buildProductsFilterHref,
  type ProductFilterUrlParams,
} from "@/lib/utils/product-filter-url";
import type { Category } from "@/types/domain.types";

export function ProductFilters({
  categories,
  initialQuery,
  initialCategory,
  initialSort,
  initialInStock,
  initialLevel,
  initialPlaystyle,
}: {
  categories: Category[];
  initialQuery: string;
  initialCategory: string;
  initialSort: string;
  initialInStock: boolean;
  initialLevel?: string;
  initialPlaystyle?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [sort, setSort] = useState(initialSort);
  const [inStock, setInStock] = useState(initialInStock);

  function navigateWith(overrides: Partial<ProductFilterUrlParams>) {
    router.push(
      buildProductsFilterHref({
        query,
        category,
        sort,
        inStock,
        level: initialLevel,
        playstyle: initialPlaystyle,
        ...overrides,
      })
    );
  }

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    navigateWith({});
  }

  function resetFilters() {
    setQuery("");
    setCategory("");
    setSort("newest");
    setInStock(false);
    router.push("/products");
  }

  return (
    <div className="space-y-3">
      {/* Scrollable Category Tabs with shared-layout active pill */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => {
            setCategory("");
            navigateWith({ category: "" });
          }}
          className={`relative shrink-0 cursor-pointer rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
            category === ""
              ? "text-[#D4F82A]"
              : "border border-[#E5E7EB] bg-white text-[#0E1014] hover:border-[#0E1014]"
          }`}
        >
          {category === "" ? (
            <motion.span
              layoutId="desktop-category-pill"
              transition={{ duration: 0.24, ease: TELEMETRY_EASE }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full bg-[#0E1014]"
            />
          ) : null}
          <span className="relative z-10">All Gear</span>
        </button>
        {categories.map((c) => {
          const isSelected = category === c.slug;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setCategory(c.slug);
                navigateWith({ category: c.slug });
              }}
              className={`relative shrink-0 cursor-pointer rounded-full px-4 py-1.5 font-mono text-xs font-bold uppercase tracking-wider transition-colors ${
                isSelected
                  ? "text-[#D4F82A]"
                  : "border border-[#E5E7EB] bg-white text-[#0E1014] hover:border-[#0E1014]"
              }`}
            >
              {isSelected ? (
                <motion.span
                  layoutId="desktop-category-pill"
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

      {/* Compact Search + Sort + Stock Row */}
      <form
        onSubmit={applyFilters}
        className="flex flex-wrap items-center gap-2.5"
      >
        <div className="relative min-w-[200px] flex-1">
          <label htmlFor="filter-q" className="sr-only">
            Search
          </label>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
          <Input
            id="filter-q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search paddles, balls, brands..."
            className="h-10 rounded-lg border-[#E5E7EB] bg-[#F4F5F6] pl-9 text-sm text-[#0E1014] placeholder:text-[#4B5563] focus-visible:bg-white"
          />
        </div>

        <div className="w-full sm:w-44">
          <label htmlFor="filter-cat" className="sr-only">
            Category
          </label>
          <select
            id="filter-cat"
            aria-label="Category"
            value={category}
            onChange={(e) => {
              const nextCategory = e.target.value;
              setCategory(nextCategory);
              navigateWith({ category: nextCategory });
            }}
            className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-[#F4F5F6] px-3 py-2 text-xs font-semibold text-[#0E1014] focus:border-[#0E1014] focus:bg-white focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-44">
          <label htmlFor="filter-sort" className="sr-only">
            Sort by
          </label>
          <select
            id="filter-sort"
            aria-label="Sort by"
            value={sort}
            onChange={(e) => {
              const nextSort = e.target.value;
              setSort(nextSort);
              navigateWith({ sort: nextSort });
            }}
            className="flex h-10 w-full rounded-lg border border-[#E5E7EB] bg-[#F4F5F6] px-3 py-2 text-xs font-semibold text-[#0E1014] focus:border-[#0E1014] focus:bg-white focus:outline-none"
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        <label className="flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#0E1014]">
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => {
              const nextInStock = e.target.checked;
              setInStock(nextInStock);
              navigateWith({ inStock: nextInStock });
            }}
            className="h-4 w-4 rounded border-[#E5E7EB] accent-[#0E1014]"
          />
          In stock only
        </label>

        <div className="flex gap-2">
          <Button type="submit" size="default" className="uppercase tracking-wider text-xs">
            Apply
          </Button>
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={resetFilters}
            className="uppercase tracking-wider text-xs"
          >
            Reset
          </Button>
        </div>
      </form>
    </div>
  );
}
