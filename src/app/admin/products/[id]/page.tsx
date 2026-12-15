import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { listCategories } from "@/lib/services/category.service";
import { getAdminProductById } from "@/lib/services/product.service";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { ProductForm } from "@/components/admin/ProductForm";
import { VariantManager } from "@/components/admin/VariantManager";
import { buttonVariants } from "@/components/ui/button";

async function EditAdminProductContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await io();
  const { id } = await params;
  const [detail, categories] = await Promise.all([
    getAdminProductById(id),
    listCategories(),
  ]);

  if (!detail) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            {detail.product.name}
          </h1>
          <p className="text-sm text-neutral-500">Slug: {detail.product.slug}</p>
        </div>
        <Link
          href="/admin/products"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Back to Products
        </Link>
      </div>

      <ProductForm categories={categories} product={detail.product} />

      <VariantManager
        productId={detail.product.id}
        basePriceCentavos={detail.product.base_price_centavos}
        variants={detail.variants}
        images={detail.images}
      />

      <ImageUploader productId={detail.product.id} images={detail.images} />
    </div>
  );
}

export default function EditAdminProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <EditAdminProductContent params={params} />
    </Suspense>
  );
}
