"use client";

import Image from "next/image";
import { useActionState, useState } from "react";
import {
  toggleVariantActiveAction,
  upsertVariantAction,
  type CatalogActionState,
} from "@/app/actions/catalog.actions";
import { formatPhp } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProductImage, ProductVariant } from "@/types/domain.types";

const initialState: CatalogActionState = {};

export function VariantManager({
  productId,
  basePriceCentavos,
  variants,
  images = [],
}: {
  productId: string;
  basePriceCentavos: number;
  variants: ProductVariant[];
  images?: ProductImage[];
}) {
  const [editing, setEditing] = useState<ProductVariant | null>(null);
  const action = upsertVariantAction.bind(null, productId);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const toggleAction = toggleVariantActiveAction.bind(null, productId);

  const defaultPesos = editing
    ? (editing.price_centavos / 100).toFixed(2)
    : (basePriceCentavos / 100).toFixed(2);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Variations & SKUs ({variants.length})</CardTitle>
        {editing ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setEditing(null)}
          >
            Cancel edit (Add new instead)
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
              <tr>
                <th className="py-2 pr-4">SKU</th>
                <th className="py-2 pr-4">Variation</th>
                <th className="py-2 pr-4">Price</th>
                <th className="py-2 pr-4">Stock / Reserved</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {variants.map((v) => {
                const available = Math.max(
                  0,
                  v.stock_quantity - v.reserved_quantity
                );
                return (
                  <tr key={v.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-neutral-700">
                      {v.sku}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        {v.options?.image_id ? (() => {
                          const linkedImg = images.find(
                            (img) => img.id === v.options.image_id
                          );
                          return linkedImg ? (
                            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded border border-neutral-200 bg-neutral-100">
                              <Image
                                src={linkedImg.public_url}
                                alt={linkedImg.alt_text ?? v.title}
                                fill
                                sizes="36px"
                                className="object-cover"
                              />
                            </div>
                          ) : null;
                        })() : null}
                        <div>
                          <div className="font-medium text-neutral-900">
                            {v.title}
                            {v.is_default ? (
                              <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-600">
                                Default
                              </span>
                            ) : null}
                          </div>
                          {Object.entries(v.options).some(
                            ([k]) => k !== "image_id"
                          ) ? (
                            <div className="mt-0.5 text-xs text-neutral-500">
                              {Object.entries(v.options)
                                .filter(([k]) => k !== "image_id")
                                .map(([k, val]) => `${k}: ${val}`)
                                .join(" · ")}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-medium">
                      {formatPhp(v.price_centavos)}
                    </td>
                    <td className="py-3 pr-4 text-neutral-700">
                      {available} avail ({v.stock_quantity} total /{" "}
                      {v.reserved_quantity} rsv)
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={
                          v.is_active
                            ? "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                            : "rounded-full bg-neutral-200 px-2.5 py-0.5 text-xs font-medium text-neutral-700"
                        }
                      >
                        {v.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setEditing(v)}
                        >
                          Edit
                        </Button>
                        <form action={toggleAction}>
                          <input type="hidden" name="variantId" value={v.id} />
                          <input
                            type="hidden"
                            name="nextActive"
                            value={String(!v.is_active)}
                          />
                          <Button type="submit" variant="ghost" size="sm">
                            {v.is_active ? "Disable" : "Enable"}
                          </Button>
                        </form>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <form
          key={editing?.id ?? "new-variant"}
          action={formAction}
          className="space-y-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4"
        >
          <input type="hidden" name="variantId" value={editing?.id ?? ""} />
          <h3 className="text-sm font-semibold text-neutral-900">
            {editing ? `Editing SKU: ${editing.sku}` : "Add New Variation"}
          </h3>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="var-sku">SKU</Label>
              <Input
                id="var-sku"
                name="sku"
                required
                defaultValue={editing?.sku ?? ""}
                placeholder="PADDLE-G425-BLK"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="var-title">Variation Title</Label>
              <Input
                id="var-title"
                name="title"
                required
                defaultValue={editing?.title ?? ""}
                placeholder='4 1/4" Grip / Black'
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="var-price">Price (PHP ₱)</Label>
              <Input
                id="var-price"
                name="pricePesos"
                type="number"
                step="0.01"
                min="0"
                required
                defaultValue={defaultPesos}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-5">
            <div className="space-y-1">
              <Label htmlFor="var-grip">Grip Size (optional)</Label>
              <Input
                id="var-grip"
                name="gripSize"
                defaultValue={editing?.options?.grip_size ?? ""}
                placeholder='4 1/4"'
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="var-size">Apparel Size (optional)</Label>
              <Input
                id="var-size"
                name="size"
                defaultValue={editing?.options?.size ?? ""}
                placeholder="M, L, XL"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="var-color">Color (optional)</Label>
              <Input
                id="var-color"
                name="color"
                defaultValue={editing?.options?.color ?? ""}
                placeholder="Emerald"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="var-stock">Stock Qty</Label>
              <Input
                id="var-stock"
                name="stockQuantity"
                type="number"
                min={editing?.reserved_quantity ?? 0}
                required
                defaultValue={editing?.stock_quantity ?? 0}
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="var-low">Low-Stock Alert</Label>
              <Input
                id="var-low"
                name="lowStockThreshold"
                type="number"
                min={0}
                required
                defaultValue={editing?.low_stock_threshold ?? 5}
              />
            </div>
          </div>

          {images.length > 0 ? (
            <div className="space-y-1">
              <Label htmlFor="var-image">Variation Photo (optional)</Label>
              <select
                id="var-image"
                name="imageId"
                defaultValue={editing?.options?.image_id ?? ""}
                className="flex h-10 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">Use default product photo</option>
                {images.map((img, idx) => (
                  <option key={img.id} value={img.id}>
                    {img.alt_text?.trim()
                      ? img.alt_text
                      : `Photo ${idx + 1}${img.is_primary ? " (Primary)" : ""}`}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input
              type="checkbox"
              name="isActive"
              defaultChecked={editing ? editing.is_active : true}
              className="h-4 w-4 rounded border-neutral-300"
            />
            Active variation
          </label>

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
              : editing
                ? "Update Variation"
                : "Add Variation"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
