import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import {
  aggregateStockBySkillLevel,
  listAdminProducts,
} from "@/lib/services/product.service";
import { formatPhp } from "@/lib/utils/currency";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function AdminProductsContent() {
  await io();
  const products = await listAdminProducts();
  const skillStockTotals = aggregateStockBySkillLevel(
    products.map((p) => ({
      skillLevel: p.skill_level,
      availableStock: p.total_available_stock,
      isActive: p.is_active,
    }))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Products</h1>
          <p className="text-sm text-neutral-600">
            Manage catalog pricing, active status, variations, and product photos.
          </p>
        </div>
        <Link href="/admin/products/new" className={buttonVariants()}>
          Add Product
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-neutral-200 bg-white px-4 py-2.5 text-xs">
        <span className="font-semibold text-neutral-700">
          Active Paddle Stock by Skill Level:
        </span>
        <Badge variant="outline" className="font-mono tabular-nums">
          Beginner: {skillStockTotals.beginner}
        </Badge>
        <Badge variant="outline" className="font-mono tabular-nums">
          Intermediate: {skillStockTotals.intermediate}
        </Badge>
        <Badge variant="outline" className="font-mono tabular-nums">
          Advanced / Pro: {skillStockTotals.advanced}
        </Badge>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Catalog ({products.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {products.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No products yet. Create a category first, then add your first pickleball product.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="py-2 pr-4">Product</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Base Price</th>
                    <th className="py-2 pr-4">Variants</th>
                    <th className="py-2 pr-4">Available Stock</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-neutral-900">
                          {p.name}
                        </div>
                        {p.brand ? (
                          <div className="text-xs text-neutral-500">
                            {p.brand}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4 text-neutral-600">
                        {p.category_name}
                      </td>
                      <td className="py-3 pr-4 font-medium text-neutral-900">
                        {formatPhp(p.base_price_centavos)}
                      </td>
                      <td className="py-3 pr-4 text-neutral-600">
                        {p.variant_count}
                      </td>
                      <td className="py-3 pr-4 text-neutral-600">
                        {p.total_available_stock}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={
                            p.is_active
                              ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                              : "rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs font-medium text-neutral-700"
                          }
                        >
                          {p.is_active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/admin/products/${p.id}`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminProductsContent />
    </Suspense>
  );
}
