import Link from "next/link";
import { notFound } from "next/navigation";
import { listCategories } from "@/lib/services/category.service";
import { getAdminProductById } from "@/lib/services/product.service";
import { ProductForm } from "@/components/admin/ProductForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function EditAdminProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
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
        <Link href="/admin/products">
          <Button variant="outline" size="sm">
            Back to Products
          </Button>
        </Link>
      </div>

      <ProductForm categories={categories} product={detail.product} />

      <Card>
        <CardHeader>
          <CardTitle>Variations ({detail.variants.length}) & Images ({detail.images.length})</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-neutral-600">
          Variation management (grip size, color, apparel size, SKU pricing) and Supabase Storage image uploads will be wired here in Phase 4.
        </CardContent>
      </Card>
    </div>
  );
}
