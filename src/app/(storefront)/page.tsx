import { Suspense } from "react";
import { io } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { Truck, ShieldCheck, Sparkles } from "lucide-react";
import { listCategories } from "@/lib/services/category.service";
import {
  getHeroSpotlightPaddle,
  listStorefrontProducts,
} from "@/lib/services/product.service";
import { formatPhp } from "@/lib/utils/currency";
import {
  HeroBounceHeadline,
  HeroBounceStage,
  HeroButtonMotion,
  HeroFadeUp,
  HeroSpotlightLand,
} from "@/components/motion/StorefrontMotion";
import { ProductCard } from "@/components/storefront/ProductCard";
import { buttonVariants } from "@/components/ui/button";

async function ClubhousePickSpotlight() {
  await io();
  const spotlight = await getHeroSpotlightPaddle();

  if (!spotlight) {
    return (
      <div className="relative flex h-full flex-col justify-between bg-[#1B5E3F] p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute inset-4 rounded-sm border border-white/20" />
        <div className="relative flex items-center justify-between text-xs text-white/80">
          <span>Featured Drop</span>
          <span className="rounded bg-[#C8E636] px-2 py-0.5 font-bold text-[#0E2439]">
            Pro Shop
          </span>
        </div>
        <div className="relative my-6 space-y-2">
          <h2 className="text-xl font-bold">Fresh Court Gear Arriving Soon</h2>
          <p className="text-sm text-white/80">
            Our pro shop inventory is being stocked. Check the catalog for upcoming paddles, balls, and bags.
          </p>
        </div>
        <div className="relative border-t border-white/20 pt-4">
          <Link
            href="/products"
            className="inline-block rounded bg-white px-3.5 py-2 text-xs font-bold text-[#0E2439] transition hover:bg-[#C8E636]"
          >
            Explore Catalog
          </Link>
        </div>
      </div>
    );
  }

  const { product: pick, isBestSeller } = spotlight;

  return (
    <Link
      href={`/products/${pick.slug}`}
      className="group relative flex h-full flex-col justify-between bg-[#1B5E3F] p-6 text-white sm:p-8"
    >
      <div className="pointer-events-none absolute inset-4 rounded-sm border border-white/20" />
      <div className="relative flex items-center justify-between gap-2 text-xs text-white/85">
        <div className="flex items-center gap-2">
          <span className="rounded bg-white/15 px-2 py-0.5 font-bold text-[#C8E636]">
            {isBestSeller ? "Best Seller" : "Featured Paddle"}
          </span>
          <span>{pick.categoryName}</span>
        </div>
        <span className="rounded bg-[#C8E636] px-2 py-0.5 font-bold tabular-nums text-[#0E2439]">
          {pick.totalAvailableStock > 0
            ? `${pick.totalAvailableStock} in stock`
            : "Restocking"}
        </span>
      </div>

      <div className="relative my-5 aspect-[16/10] w-full overflow-hidden rounded border border-white/20 bg-white">
        {pick.primaryImageUrl ? (
          <Image
            src={pick.primaryImageUrl}
            alt={pick.name}
            fill
            loading="eager"
            sizes="(max-width: 1024px) 100vw, 40vw"
            className="object-contain p-3 transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-[#0E2439] text-xs font-semibold text-white/60">
            {pick.categoryName}
          </div>
        )}
      </div>

      <div className="relative flex items-end justify-between gap-4 border-t border-white/20 pt-4">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold text-white group-hover:text-[#C8E636]">
            {pick.name}
          </h2>
          {pick.description ? (
            <p className="mt-0.5 line-clamp-1 text-xs text-white/75">
              {pick.description}
            </p>
          ) : null}
        </div>
        <span className="shrink-0 text-lg font-extrabold tabular-nums text-white">
          {formatPhp(pick.displayPriceCentavos)}
        </span>
      </div>
    </Link>
  );
}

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
          <h2 className="text-xl font-bold text-[#0E2439] sm:text-2xl">
            Shop by Category
          </h2>
          <Link
            href="/products"
            className="text-sm font-semibold text-[#14532D] hover:underline"
          >
            View all gear
          </Link>
        </div>

        {categories.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#DCE2DC] bg-white p-6 text-sm text-[#5A6772]">
            Categories will appear here once added from the Admin Dashboard.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((c) => (
              <Link
                key={c.id}
                href={`/products?category=${encodeURIComponent(c.slug)}`}
                className="flex items-center justify-between rounded-lg border border-[#DCE2DC] bg-white px-5 py-4 text-sm font-semibold text-[#0E2439] transition hover:border-[#1B5E3F] hover:bg-[#F7F8F5]"
              >
                <span>{c.name}</span>
                <span className="text-xs font-semibold text-[#1B5E3F]">Browse</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#0E2439] sm:text-2xl">
            {featured.length > 0 ? "Featured Court Gear" : "Latest Arrivals"}
          </h2>
          <Link
            href="/products?inStock=true"
            className="text-xs font-semibold text-[#1B5E3F] hover:underline"
          >
            In-stock only
          </Link>
        </div>

        {showcase.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#DCE2DC] bg-white p-8 text-center text-sm text-[#5A6772]">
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
    </div>
  );
}

export default function HomePage() {
  return (
    <main>
      <section className="border-b border-[#DCE2DC] bg-white">
        <HeroBounceStage className="mx-auto grid w-full max-w-[1600px] lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-8 border-b border-[#DCE2DC] px-4 py-10 sm:px-8 sm:py-14 lg:col-span-7 lg:border-b-0 lg:border-r lg:px-12">
            <div className="space-y-4">
              <HeroFadeUp delay={0.05}>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#DCE2DC] bg-[#F7F8F5] px-3.5 py-1 text-xs font-semibold text-[#1B5E3F] sm:text-sm">
                  <span className="h-2 w-2 rounded-full border border-[#1B5E3F] bg-[#C8E636]" />
                  Nationwide PH Delivery · 30-Day Warranty
                </span>
              </HeroFadeUp>
              <HeroBounceHeadline
                text="Tour-grade pickleball gear built for Philippine courts."
                className="max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight text-[#0E2439] sm:text-5xl lg:text-[3.25rem]"
              />
              <HeroFadeUp delay={0.75}>
                <p className="max-w-lg text-base leading-relaxed text-[#5A6772] sm:text-lg">
                  Raw T700 carbon paddles, USAPA-approved outdoor balls, and ventilated court bags stocked locally in PHP with live inventory.
                </p>
              </HeroFadeUp>
            </div>
            <div className="flex flex-wrap gap-3">
              <HeroButtonMotion index={0} primary>
                <Link
                  href="/products"
                  className={buttonVariants({
                    size: "lg",
                    className: "h-auto px-6 py-3 text-sm sm:text-base",
                  })}
                >
                  Browse All Gear
                </Link>
              </HeroButtonMotion>
              <HeroButtonMotion index={1}>
                <Link
                  href="/products?inStock=true"
                  className={buttonVariants({
                    size: "lg",
                    variant: "outline",
                    className: "h-auto px-6 py-3 text-sm sm:text-base",
                  })}
                >
                  In-Stock Ready to Ship
                </Link>
              </HeroButtonMotion>
              <HeroButtonMotion index={2}>
                <Link
                  href="/products#paddle-quiz"
                  className={buttonVariants({
                    size: "lg",
                    variant: "secondary",
                    className:
                      "h-auto border border-[#DCE2DC] px-6 py-3 text-sm sm:text-base",
                  })}
                >
                  Take the 30s Paddle Quiz
                </Link>
              </HeroButtonMotion>
            </div>
          </div>

          <HeroSpotlightLand className="lg:col-span-5">
            <Suspense
              fallback={
                <div className="h-full min-h-[320px] animate-pulse bg-[#1B5E3F]/20" />
              }
            >
              <ClubhousePickSpotlight />
            </Suspense>
          </HeroSpotlightLand>
        </HeroBounceStage>
      </section>

      <section className="border-b border-[#DCE2DC] bg-[#F7F8F5]">
        <div className="mx-auto grid w-full max-w-[1600px] gap-4 px-4 py-4 text-xs font-medium text-[#0E2439] sm:grid-cols-3 sm:px-8 sm:text-sm lg:px-12">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-[#1B5E3F]" />
            <span>₱150 Metro Manila · Regional PH Shipping ₱200–₱350</span>
          </div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1B5E3F]" />
            <span>100% Authentic Paddles &amp; Court Gear</span>
          </div>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#1B5E3F]" />
            <span>Secure Online Checkout in PHP (₱)</span>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-[1600px] px-4 py-12 sm:px-8 lg:px-12">
        <Suspense
          fallback={
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-72 animate-pulse rounded-lg bg-[#DCE2DC]/60"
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
