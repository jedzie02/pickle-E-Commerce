import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { safeReleaseExpiredReservations } from "@/lib/services/inventory.service";
import { getProductBySlug } from "@/lib/services/product.service";
import { VariantSelector } from "@/components/storefront/VariantSelector";

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await io();
  const { slug } = await params;
  await safeReleaseExpiredReservations();
  const detail = await getProductBySlug(slug);

  if (!detail) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#4B5563]"
      >
        <Link href="/products" className="transition hover:text-[#0E1014]">
          Products
        </Link>
        <span className="text-[#E5E7EB]">/</span>
        <Link
          href={`/products?category=${encodeURIComponent(detail.categorySlug)}`}
          className="transition hover:text-[#0E1014]"
        >
          {detail.categoryName}
        </Link>
        <span className="text-[#E5E7EB]">/</span>
        <span className="font-semibold text-[#0E1014]">{detail.product.name}</span>
      </nav>

      <div className="space-y-2 border-b border-[#E5E7EB] pb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          {detail.product.brand ? (
            <span className="rounded-full bg-[#1D4ED8] px-3 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white">
              {detail.product.brand}
            </span>
          ) : null}
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#4B5563]">
            {detail.categoryName}
          </span>
        </div>
        <h1 className="font-display text-4xl font-bold uppercase leading-[0.98] tracking-tight text-[#0E1014] sm:text-5xl">
          {detail.product.name}
        </h1>
      </div>

      <VariantSelector
        productName={detail.product.name}
        images={detail.images}
        variants={detail.variants}
        skillLevel={detail.product.skill_level}
        playstyle={detail.product.playstyle}
      />

      {detail.product.description ? (
        <section className="rounded-2xl border border-[#E5E7EB] bg-[#F4F5F6] p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold uppercase tracking-tight text-[#0E1014]">
            Product Description
          </h2>
          <p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-[#4B5563] sm:text-base">
            {detail.product.description}
          </p>
        </section>
      ) : null}
    </div>
  );
}

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="bg-white">
      <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-8 sm:py-10 lg:px-12">
        <Suspense
          fallback={
            <div
              data-products-loading="true"
              className="grid gap-8 lg:grid-cols-12"
            >
              <div className="aspect-square animate-pulse rounded-2xl bg-[#F4F5F6] lg:col-span-7" />
              <div className="h-96 animate-pulse rounded-2xl bg-[#F4F5F6] lg:col-span-5" />
            </div>
          }
        >
          <ProductDetailContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}
