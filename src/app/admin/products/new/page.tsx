import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { listCategories } from "@/lib/services/category.service";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { ProductForm } from "@/components/admin/ProductForm";
import { buttonVariants } from "@/components/ui/button";

async function NewAdminProductContent() {
  await io();
  const categories = await listCategories();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">New Product</h1>
          <p className="text-sm text-neutral-600">
            Creates the product and a default SKU automatically; add grip/size variants and photos on the next screen.
          </p>
        </div>
        <Link
          href="/admin/products"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Back to Products
        </Link>
      </div>

      {categories.length === 0 ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          You need at least one category before adding products.{" "}
          <Link href="/admin/categories" className="font-semibold underline">
            Create a category first
          </Link>
          .
        </div>
      ) : (
        <ProductForm categories={categories} />
      )}
    </div>
  );
}

export default function NewAdminProductPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <NewAdminProductContent />
    </Suspense>
  );
}
