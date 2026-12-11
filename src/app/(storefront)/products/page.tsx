import { Suspense } from "react";
import { io } from "next/cache";
import { listCategories } from "@/lib/services/category.service";
import {
  getSkillLevelStockTotals,
  listQuizPaddles,
  listStorefrontProducts,
  normalizeProductFilters,
} from "@/lib/services/product.service";
import { PaddleDiscoveryFilters } from "@/components/storefront/PaddleDiscoveryFilters";
import { PaddleQuiz } from "@/components/storefront/PaddleQuiz";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductFilters } from "@/components/storefront/ProductFilters";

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
    <div className="space-y-6">
      <PaddleQuiz paddles={quizPaddles} />

      <PaddleDiscoveryFilters
        activeLevel={filters.skillLevel}
        activePlaystyle={filters.playstyle}
        skillLevelStock={skillLevelStock}
        currentQuery={filters.query}
        currentCategory={filters.categorySlug}
        currentSort={filters.sort}
        currentInStock={Boolean(filters.inStockOnly)}
      />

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

      {products.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 bg-white p-12 text-center">
          <p className="text-base font-medium text-neutral-800">
            No matching pickleball products found.
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Try clearing your search or choosing another category.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product, index) => (
            <ProductCard key={product.id} product={product} index={index} />
          ))}
        </div>
      )}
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
    <main className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-10 sm:px-8 lg:px-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          Pickleball Equipment Catalog
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Browse paddles, balls, bags, grips, nets, and court apparel.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="h-72 animate-pulse rounded-xl bg-neutral-200"
              />
            ))}
          </div>
        }
      >
        <ProductsCatalog searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
