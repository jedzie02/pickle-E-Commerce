import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { listCategories } from "@/lib/services/category.service";
import {
  getSkillLevelStockTotals,
  listQuizPaddles,
  listStorefrontProducts,
  normalizeProductFilters,
} from "@/lib/services/product.service";
import { MobileFilterDock } from "@/components/storefront/MobileFilterDock";
import { PaddleDiscoveryFilters } from "@/components/storefront/PaddleDiscoveryFilters";
import { PaddleQuiz } from "@/components/storefront/PaddleQuiz";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductFilters } from "@/components/storefront/ProductFilters";
import { buttonVariants } from "@/components/ui/button";

async function ProductsCatalog({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    sort?: string;
    minPrice?: string;
    maxPrice?: string;
    inStock?: string;
    level?: string;
    playstyle?: string;
  }>;
}) {
  await io();
  const raw = await searchParams;
  const filters = normalizeProductFilters(raw);
  const [categories, products, skillLevelStock, quizPaddles] = await Promise.all([
    listCategories({ activeOnly: true }),
    listStorefrontProducts(filters),
    getSkillLevelStockTotals(),
    listQuizPaddles(),
  ]);

  return (
    <div className="space-y-8">
      {/* Sticky Filter Dock: Slim 1-row bar + bottom sheet on < lg, full horizontal dock on lg+ */}
      <div className="sticky top-[57px] z-20 -mx-4 border-b border-[#E5E7EB] bg-white/95 px-4 py-2.5 backdrop-blur-md sm:top-[61px] sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12 lg:py-4">
        <div className="mx-auto max-w-[1600px]">
          <div className="lg:hidden">
            <MobileFilterDock
              key={`${filters.query ?? ""}|${filters.categorySlug ?? ""}|${filters.sort ?? "newest"}|${Boolean(filters.inStockOnly)}|${filters.skillLevel ?? ""}|${filters.playstyle ?? ""}`}
              categories={categories}
              initialQuery={filters.query ?? ""}
              initialCategory={filters.categorySlug ?? ""}
              initialSort={filters.sort ?? "newest"}
              initialInStock={Boolean(filters.inStockOnly)}
              initialLevel={filters.skillLevel}
              initialPlaystyle={filters.playstyle}
              skillLevelStock={skillLevelStock}
              resultCount={products.length}
            />
          </div>

          <div className="hidden space-y-3 lg:block">
            <ProductFilters
              key={`${filters.query ?? ""}|${filters.categorySlug ?? ""}|${filters.sort ?? "newest"}|${Boolean(filters.inStockOnly)}`}
              categories={categories}
              initialQuery={filters.query ?? ""}
              initialCategory={filters.categorySlug ?? ""}
              initialSort={filters.sort ?? "newest"}
              initialInStock={Boolean(filters.inStockOnly)}
              initialLevel={filters.skillLevel}
              initialPlaystyle={filters.playstyle}
            />
            <PaddleDiscoveryFilters
              activeLevel={filters.skillLevel}
              activePlaystyle={filters.playstyle}
              skillLevelStock={skillLevelStock}
              currentQuery={filters.query}
              currentCategory={filters.categorySlug}
              currentSort={filters.sort}
              currentInStock={Boolean(filters.inStockOnly)}
            />
          </div>
        </div>
      </div>

      {/* Product Wall immediately above the fold */}
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
          <span>
            Showing {products.length} {products.length === 1 ? "item" : "items"}
          </span>
          <a
            href="#paddle-quiz"
            className="text-[#1D4ED8] underline underline-offset-4 hover:text-[#0E1014]"
          >
            Need help picking? Take 30s Quiz ↓
          </a>
        </div>

        {products.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F4F5F6] p-12 text-center">
            <p className="font-display text-xl font-bold uppercase text-[#0E1014]">
              No matching pickleball gear found
            </p>
            <p className="mt-1.5 text-sm text-[#4B5563]">
              Try clearing your search, skill level, or choosing another category.
            </p>
            <Link
              href="/products"
              className={buttonVariants({
                size: "sm",
                className: "mt-5 uppercase tracking-wider",
              })}
            >
              Reset All Filters
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {products.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        )}
      </div>

      {/* High-Contrast 30-Second Paddle Quiz Band */}
      <PaddleQuiz paddles={quizPaddles} />
    </div>
  );
}

export default function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    category?: string;
    sort?: string;
    minPrice?: string;
    maxPrice?: string;
    inStock?: string;
    level?: string;
    playstyle?: string;
  }>;
}) {
  return (
    <main className="bg-white">
      {/* Compact Obsidian Catalog Header */}
      <section className="bg-[#0E1014] text-white">
        <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-end justify-between gap-4 px-4 py-8 sm:px-8 sm:py-10 lg:px-12">
          <div>
            <h1 className="font-display text-4xl font-bold uppercase leading-none tracking-tight text-white sm:text-5xl">
              Pickleball Equipment Catalog
            </h1>
            <p className="mt-2 text-sm text-[#A1A9B8]">
              Raw carbon paddles, USAPA-approved outdoor balls, court bags, and match footwear stocked locally in PHP.
            </p>
          </div>
          <a
            href="#paddle-quiz"
            className={buttonVariants({
              variant: "volt",
              size: "sm",
              className: "uppercase tracking-wider",
            })}
          >
            30s Paddle Quiz
          </a>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1600px] px-4 pb-16 sm:px-8 lg:px-12">
        <Suspense
          fallback={
            <div
              data-products-loading="true"
              className="grid gap-5 pt-8 sm:grid-cols-2 lg:grid-cols-4"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 animate-pulse rounded-xl bg-[#F4F5F6]"
                />
              ))}
            </div>
          }
        >
          <ProductsCatalog searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}
