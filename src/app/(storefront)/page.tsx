import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { listCategories } from "@/lib/services/category.service";
import { listStorefrontProducts } from "@/lib/services/product.service";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Button } from "@/components/ui/button";

async function HomeCatalogSection() {
  await io();
  const [categories, allProducts] = await Promise.all([
    listCategories({ activeOnly: true }),
    listStorefrontProducts(),
  ]);

  const featured = allProducts.filter((p) => p.isFeatured);
  const showcase = featured.length > 0 ? featured.slice(0, 8) : allProducts.slice(0, 8);

  return (
    <div className="space-y-12">
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-neutral-900">
            Shop by Category
          </h2>
          <Link
            href="/products"
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            View all gear
          </Link>
        </div>

        {categories.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-sm text-neutral-500">
            Categories will appear here once added from the Admin Dashboard.
          </p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${encodeURIComponent(c.slug)}`}
                className="rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 transition hover:border-emerald-600 hover:text-emerald-800"
              >
                {c.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-neutral-900">
          {featured.length > 0 ? "Featured Equipment" : "Latest Arrivals"}
        </h2>

        {showcase.length === 0 ? (
          <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-8 text-center text-sm text-neutral-500">
            No active products in the store yet. Check back soon!
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {showcase.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <main>
      <section className="border-b border-neutral-200 bg-gradient-to-br from-emerald-900 via-emerald-800 to-teal-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-24">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-200">
            Philippines Pickleball Pro Shop
          </p>
          <h1 className="mt-3 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Elevate Every Dink, Drive, and Third-Shot Drop.
          </h1>
          <p className="mt-4 max-w-xl text-base text-emerald-100">
            Tournament-grade pickleball paddles, outdoor balls, court bags, overgrips, and apparel—priced in Philippine Peso (₱) and shipped nationwide.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/products">
              <Button
                size="lg"
                className="bg-white text-emerald-900 hover:bg-emerald-50"
              >
                Browse All Gear
              </Button>
            </Link>
            <Link href="/products?inStock=true">
              <Button
                size="lg"
                variant="outline"
                className="border-emerald-300 bg-transparent text-white hover:bg-emerald-800"
              >
                In-Stock Ready to Ship
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <Suspense
          fallback={
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-72 animate-pulse rounded-xl bg-neutral-200"
                />
              ))}
            </div>
          }
        >
          <HomeCatalogSection />
        </Suspense>
      </div>
    </main>
  );
}
