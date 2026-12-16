import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { listCategories } from "@/lib/services/category.service";
import {
  getHeroSpotlightPaddle,
  listQuizPaddles,
  listStorefrontProducts,
} from "@/lib/services/product.service";
import { formatPhp } from "@/lib/utils/currency";
import {
  HeroBounceStage,
  HeroButtonMotion,
  HeroFadeUp,
  HeroSpotlightLand,
} from "@/components/motion/StorefrontMotion";
import { FloatingHeroPaddle } from "@/components/storefront/FloatingHeroPaddle";
import { PaddleQuiz } from "@/components/storefront/PaddleQuiz";
import { ProductCard } from "@/components/storefront/ProductCard";
import { QuickAddButton } from "@/components/storefront/QuickAddButton";
import { buttonVariants } from "@/components/ui/button";

const MARQUEE_ITEMS = [
  "NATIONWIDE PH DELIVERY",
  "FREE MANILA SHIPPING ≥ ₱5,000",
  "GCASH QR & STRIPE CARD",
  "30-DAY DEFECT WARRANTY",
  "LIVE INVENTORY IN PHP (₱)",
  "100% AUTHENTIC COURT GEAR",
];

async function PosterHeroSpotlight() {
  await io();
  const spotlight = await getHeroSpotlightPaddle();

  if (!spotlight) {
    return (
      <div className="flex flex-col justify-center rounded-xl border border-white/10 bg-[#171A21] p-6 text-white">
        <p className="font-display text-xl font-bold uppercase tracking-wide">
          Fresh Court Gear Arriving Soon
        </p>
        <p className="mt-2 text-sm text-[#A1A9B8]">
          Check the live catalog for paddles, balls, bags, and court footwear.
        </p>
        <Link
          href="/products"
          className={buttonVariants({
            variant: "volt",
            size: "sm",
            className: "mt-4 w-fit uppercase tracking-wider",
          })}
        >
          Explore Catalog
        </Link>
      </div>
    );
  }

  const { product: pick, isBestSeller } = spotlight;
  const inStock = pick.totalAvailableStock > 0;

  return (
    <div className="grid items-center gap-6 lg:grid-cols-12">
      {/* Floating tilted cutout paddle breaking cleanly across the Volt marquee seam */}
      <div className="relative z-20 flex justify-center lg:col-span-7">
        <Link
          href={`/products/${pick.slug}`}
          className="group relative block lg:-mb-24 focus-visible:outline-none"
          aria-label={`View ${pick.name}`}
        >
          {pick.primaryImageUrl ? (
            <FloatingHeroPaddle src={pick.primaryImageUrl} alt={pick.name} />
          ) : (
            <div className="flex h-[320px] w-[260px] items-center justify-center rounded-2xl border border-white/15 bg-[#171A21] font-mono text-xs uppercase text-[#A1A9B8]">
              {pick.categoryName}
            </div>
          )}
        </Link>
      </div>

      {/* Floating Featured Drop Spec Block */}
      <div className="relative z-20 rounded-xl border border-white/15 bg-[#171A21]/95 p-5 text-white backdrop-blur-sm lg:col-span-5">
        <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-[#A1A9B8]">
          <span className="rounded-full bg-[#D4F82A]/15 px-2.5 py-0.5 font-bold text-[#D4F82A]">
            {isBestSeller ? "Best Seller" : "Featured Drop"}
          </span>
          {pick.brand ? <span className="text-white">{pick.brand}</span> : null}
        </div>

        <Link
          href={`/products/${pick.slug}`}
          className="mt-2 block font-display text-2xl font-bold uppercase leading-tight tracking-tight text-white transition hover:text-[#D4F82A]"
        >
          {pick.name}
        </Link>

        <p className="mt-2 font-mono text-xl font-bold tabular-nums text-[#D4F82A]">
          {formatPhp(pick.displayPriceCentavos)}
        </p>

        <div className="mt-2 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider tabular-nums text-[#A1A9B8]">
          <span
            className={`h-2 w-2 rounded-full ${
              inStock ? "bg-[#D4F82A]" : "bg-red-500"
            }`}
          />
          <span>
            {inStock ? `${pick.totalAvailableStock} in stock` : "Restocking"}
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          {pick.defaultVariantId ? (
            <QuickAddButton
              variantId={pick.defaultVariantId}
              productName={pick.name}
              disabled={!inStock}
              tone="dark"
              label="Quick Add"
              className="w-full"
            />
          ) : null}
          <Link
            href={`/products/${pick.slug}`}
            className="inline-flex items-center justify-between rounded-lg px-1 py-1 text-xs font-semibold text-[#A1A9B8] transition hover:text-white"
          >
            <span>Inspect Full Specs</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

async function HomeDropWallAndQuiz() {
  await io();
  const [categories, allProducts, quizPaddles] = await Promise.all([
    listCategories({ activeOnly: true }),
    listStorefrontProducts(),
    listQuizPaddles(),
  ]);

  const featured = allProducts.filter((p) => p.isFeatured);
  const showcase = featured.length > 0 ? featured.slice(0, 8) : allProducts.slice(0, 8);

  const countByCategory = new Map<string, number>();
  for (const item of allProducts) {
    countByCategory.set(
      item.categorySlug,
      (countByCategory.get(item.categorySlug) ?? 0) + 1
    );
  }

  return (
    <div className="space-y-16">
      {/* Flagship Drop Wall */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[#0E1014] sm:text-4xl">
            {featured.length > 0 ? "Featured Court Gear" : "Latest Arrivals"}
          </h2>
          <div className="flex items-center gap-5 text-xs font-bold uppercase tracking-wider">
            <Link
              href="/products?inStock=true"
              className="text-[#4B5563] transition hover:text-[#0E1014]"
            >
              In-Stock Only
            </Link>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-[#1D4ED8] transition hover:underline"
            >
              View All ({allProducts.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {showcase.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#E5E7EB] bg-[#F4F5F6] p-10 text-center text-sm text-[#4B5563]">
            No active products in the store yet. Check back soon!
          </p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {showcase.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        )}
      </section>

      {/* Shop by Category — Athletic Tile Grid */}
      {categories.length > 0 ? (
        <section className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E7EB] pb-4">
            <h2 className="font-display text-3xl font-bold uppercase tracking-tight text-[#0E1014] sm:text-4xl">
              Shop by Category
            </h2>
            <Link
              href="/products"
              className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[#1D4ED8] hover:underline"
            >
              Full Catalog
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => {
              const itemCount = countByCategory.get(c.slug) ?? 0;
              return (
                <Link
                  key={c.id}
                  href={`/products?category=${encodeURIComponent(c.slug)}`}
                  className="group flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F4F5F6] px-5 py-5 transition hover:border-[#0E1014] hover:bg-[#0E1014] hover:text-white"
                >
                  <div>
                    <span className="block font-display text-xl font-bold uppercase tracking-tight text-[#0E1014] group-hover:text-white">
                      {c.name}
                    </span>
                    <span className="mt-1 block font-mono text-xs tabular-nums text-[#4B5563] group-hover:text-[#A1A9B8]">
                      {itemCount} {itemCount === 1 ? "item" : "items"}
                    </span>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0E1014] transition group-hover:bg-[#D4F82A]">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      {/* Inline 30-Second Paddle Quiz */}
      {quizPaddles.length > 0 ? (
        <section className="scroll-mt-24">
          <PaddleQuiz paddles={quizPaddles} />
        </section>
      ) : null}
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="bg-white">
      {/* Full-Bleed Obsidian Court Asphalt Poster Hero */}
      <section className="relative z-20 overflow-x-clip bg-[#0E1014] text-white">
        <HeroBounceStage className="mx-auto grid w-full max-w-[1600px] items-center gap-10 px-4 pt-10 pb-10 sm:px-8 sm:pt-14 sm:pb-12 lg:grid-cols-12 lg:px-12 lg:pt-12 lg:pb-10">
          <div className="space-y-6 lg:col-span-5">
            <h1 className="animate-telemetry-mask font-display text-5xl font-bold uppercase leading-[0.94] tracking-[-0.02em] text-white sm:text-6xl lg:text-[4.5rem]">
              Built for Philippine Courts.
            </h1>

            <HeroFadeUp delay={0.12}>
              <p className="max-w-md text-sm leading-relaxed text-[#A1A9B8] sm:text-base">
                Raw T700 carbon paddles, USAPA-approved outdoor balls, and ventilated court bags stocked locally in PHP with real-time inventory.
              </p>
            </HeroFadeUp>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <HeroButtonMotion index={0} primary>
                <Link
                  href="/products"
                  className={buttonVariants({
                    variant: "volt",
                    size: "lg",
                    className: "h-12 px-7 text-sm uppercase tracking-wider",
                  })}
                >
                  Shop All Gear
                </Link>
              </HeroButtonMotion>
              <HeroButtonMotion index={1}>
                <Link
                  href="#paddle-quiz"
                  className="inline-flex h-12 items-center justify-center rounded-lg border border-white/25 bg-white/5 px-6 text-sm font-bold uppercase tracking-wider text-white transition hover:border-[#D4F82A] hover:text-[#D4F82A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F82A]"
                >
                  30s Paddle Quiz
                </Link>
              </HeroButtonMotion>
            </div>
          </div>

          <HeroSpotlightLand className="lg:col-span-7">
            <Suspense
              fallback={
                <div
                  data-products-loading="true"
                  className="h-[340px] animate-pulse rounded-2xl bg-[#171A21]"
                />
              }
            >
              <PosterHeroSpotlight />
            </Suspense>
          </HeroSpotlightLand>
        </HeroBounceStage>
      </section>

      {/* Electric Court Volt Marquee Strip */}
      <section
        aria-label="Store highlights"
        className="relative z-10 overflow-hidden border-y border-[#0E1014] bg-[#D4F82A] py-3 text-[#0E1014]"
      >
        <div className="animate-court-marquee">
          {[0, 1].map((dup) => (
            <div
              key={dup}
              aria-hidden={dup === 1 ? "true" : undefined}
              className="flex shrink-0 items-center"
            >
              {MARQUEE_ITEMS.map((item) => (
                <span
                  key={`${dup}-${item}`}
                  className="inline-flex items-center font-display text-sm font-bold uppercase tracking-[0.06em] sm:text-base"
                >
                  <span className="px-4">{item}</span>
                  <span className="text-[#0E1014]/45">·</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Pure Studio White Drop Wall + Category Grid + 30s Quiz */}
      <div className="mx-auto w-full max-w-[1600px] px-4 py-14 sm:px-8 lg:px-12 lg:py-16">
        <Suspense
          fallback={
            <div
              data-products-loading="true"
              className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
            >
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 animate-pulse rounded-xl bg-[#F4F5F6]"
                />
              ))}
            </div>
          }
        >
          <HomeDropWallAndQuiz />
        </Suspense>
      </div>
    </main>
  );
}
