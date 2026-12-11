"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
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
    <form
      onSubmit={applyFilters}
      className="flex flex-wrap items-end gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-[0_2px_12px_rgba(28,25,23,0.03)]"
    >
      <div className="min-w-[200px] flex-1 space-y-1">
        <label htmlFor="filter-q" className="text-xs font-medium text-stone-600">
          Search
        </label>
        <Input
          id="filter-q"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search paddles, balls, brands..."
        />
      </div>

      <div className="w-full space-y-1 sm:w-48">
        <label
          htmlFor="filter-cat"
          className="text-xs font-medium text-stone-600"
        >
          Category
        </label>
        <select
          id="filter-cat"
          value={category}
          onChange={(e) => {
            const nextCategory = e.target.value;
            setCategory(nextCategory);
            navigateWith({ category: nextCategory });
          }}
          className="flex h-10 w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
        >
          <option value="">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="w-full space-y-1 sm:w-44">
        <label
          htmlFor="filter-sort"
          className="text-xs font-medium text-neutral-600"
        >
          Sort by
        </label>
        <select
          id="filter-sort"
          value={sort}
          onChange={(e) => {
            const nextSort = e.target.value;
            setSort(nextSort);
            navigateWith({ sort: nextSort });
          }}
          className="flex h-10 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900"
        >
          <option value="newest">Newest</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </div>

      <label className="flex h-10 items-center gap-2 px-1 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={inStock}
          onChange={(e) => {
            const nextInStock = e.target.checked;
            setInStock(nextInStock);
            navigateWith({ inStock: nextInStock });
          }}
          className="h-4 w-4 rounded border-neutral-300"
        />
        In stock only
      </label>

      <div className="flex gap-2">
        <Button type="submit">Apply</Button>
        <Button type="button" variant="outline" onClick={resetFilters}>
          Reset
        </Button>
      </div>
    </form>
  );
}
