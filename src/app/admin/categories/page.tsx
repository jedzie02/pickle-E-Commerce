import { Suspense } from "react";
import { io } from "next/cache";
import { listCategories } from "@/lib/services/category.service";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { CategoryManager } from "@/components/admin/CategoryManager";

async function AdminCategoriesContent() {
  await io();
  const categories = await listCategories();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Categories</h1>
        <p className="text-sm text-neutral-600">
          Organize your pickleball catalog (Paddles, Balls, Bags, Grips, Nets, Apparel).
        </p>
      </div>

      <CategoryManager categories={categories} />
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminCategoriesContent />
    </Suspense>
  );
}
