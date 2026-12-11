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
      <nav className="flex items-center gap-2 text-sm text-neutral-500">
        <Link href="/products" className="hover:text-neutral-900">
          Products
        </Link>
        <span>/</span>
        <Link
          href={`/products?category=${encodeURIComponent(detail.categorySlug)}`}
          className="hover:text-neutral-900"
        >
          {detail.categoryName}
        </Link>
        <span>/</span>
        <span className="text-neutral-900">{detail.product.name}</span>
      </nav>

      <div className="space-y-2">
        {detail.product.brand ? (
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
            {detail.product.brand}
          </p>
        ) : null}
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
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
        <section className="rounded-lg border border-[#DCE2DC] bg-white p-6">
          <h2 className="text-lg font-bold text-[#0E2439]">
            Product Description
          </h2>
          <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[#5A6772]">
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
    <main className="mx-auto w-full max-w-[1600px] px-4 py-10 sm:px-8 lg:px-12">
      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="aspect-square animate-pulse rounded-xl bg-neutral-200" />
            <div className="h-72 animate-pulse rounded-xl bg-neutral-200" />
          </div>
        }
      >
        <ProductDetailContent params={params} />
      </Suspense>
    </main>
  );
}
