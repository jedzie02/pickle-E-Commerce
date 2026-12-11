"use client";

import { useActionState } from "react";
import {
  createProductAction,
  updateProductAction,
  type CatalogActionState,
} from "@/app/actions/catalog.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Category, Product } from "@/types/domain.types";

const initialState: CatalogActionState = {};

export function ProductForm({
  categories,
  product,
}: {
  categories: Category[];
  product?: Product;
}) {
  const action = product
    ? updateProductAction.bind(null, product.id)
    : createProductAction;

  const [state, formAction, isPending] = useActionState(action, initialState);

  const defaultPesos = product
    ? (product.base_price_centavos / 100).toFixed(2)
    : "";

  return (
    <Card>
      <CardHeader>
        <CardTitle>{product ? "Product Details" : "Create New Product"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prod-name">Product Name</Label>
              <Input
                id="prod-name"
                name="name"
                required
                defaultValue={product?.name ?? ""}
                placeholder="e.g. Selkirk Vanguard Power Air Invikta"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-category">Category</Label>
              <select
                id="prod-category"
                name="categoryId"
                required
                defaultValue={product?.category_id ?? ""}
                className="flex h-10 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <option value="" disabled>
                  Select a category
                </option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {!c.is_active ? "(Inactive)" : ""}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prod-brand">Brand</Label>
              <Input
                id="prod-brand"
                name="brand"
                defaultValue={product?.brand ?? ""}
                placeholder="e.g. Joola, Selkirk, Franklin"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-price">Base Price (PHP ₱)</Label>
              <Input
                id="prod-price"
                name="basePricePesos"
                type="number"
                step="0.01"
                min="0"
                required
                defaultValue={defaultPesos}
                placeholder="4500.00"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prod-skill-level">Skill Level</Label>
              <select
                id="prod-skill-level"
                name="skillLevel"
                defaultValue={product?.skill_level ?? ""}
                className="flex h-10 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <option value="">Not specified (Non-paddle / General)</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced / Pro</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-playstyle">Playstyle</Label>
              <select
                id="prod-playstyle"
                name="playstyle"
                defaultValue={product?.playstyle ?? ""}
                className="flex h-10 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              >
                <option value="">Not specified (Non-paddle / General)</option>
                <option value="power">Power</option>
                <option value="control">Control</option>
                <option value="all_court">All-Court</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-desc">Description</Label>
            <textarea
              id="prod-desc"
              name="description"
              rows={4}
              defaultValue={product?.description ?? ""}
              placeholder="Paddle face material, core thickness, weight, grip specs..."
              className="flex w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={product ? product.is_active : true}
                className="h-4 w-4 rounded border-neutral-300"
              />
              Active (visible and purchasable)
            </label>

            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                name="isFeatured"
                defaultChecked={product?.is_featured ?? false}
                className="h-4 w-4 rounded border-neutral-300"
              />
              Featured on homepage
            </label>
          </div>

          {state.error ? (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          ) : null}

          {state.successMessage ? (
            <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {state.successMessage}
            </p>
          ) : null}

          <Button type="submit" disabled={isPending}>
            {isPending
              ? "Saving..."
              : product
                ? "Save Changes"
                : "Create Product"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
