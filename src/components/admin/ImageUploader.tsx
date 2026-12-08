"use client";

import { useActionState } from "react";
import Image from "next/image";
import {
  deleteProductImageAction,
  setPrimaryImageAction,
  uploadProductImageAction,
  type CatalogActionState,
} from "@/app/actions/catalog.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ProductImage } from "@/types/domain.types";

const initialState: CatalogActionState = {};

export function ImageUploader({
  productId,
  images,
}: {
  productId: string;
  images: ProductImage[];
}) {
  const uploadAction = uploadProductImageAction.bind(null, productId);
  const primaryAction = setPrimaryImageAction.bind(null, productId);
  const deleteAction = deleteProductImageAction.bind(null, productId);

  const [state, formAction, isPending] = useActionState(
    uploadAction,
    initialState
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Product Images ({images.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {images.length === 0 ? (
          <p className="text-sm text-neutral-500">
            No images uploaded yet. Upload JPEG, PNG, or WebP photos (up to 5 MB each).
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            {images.map((img) => (
              <div
                key={img.id}
                className="overflow-hidden rounded-lg border border-neutral-200 bg-white"
              >
                <div className="relative aspect-square w-full bg-neutral-100">
                  <Image
                    src={img.public_url}
                    alt={img.alt_text ?? "Pickleball product image"}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover"
                  />
                  {img.is_primary ? (
                    <span className="absolute left-2 top-2 rounded bg-emerald-700 px-2 py-0.5 text-xs font-medium text-white">
                      Primary
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center justify-between gap-2 p-2.5">
                  {!img.is_primary ? (
                    <form action={primaryAction}>
                      <input type="hidden" name="imageId" value={img.id} />
                      <Button type="submit" variant="outline" size="sm">
                        Set Primary
                      </Button>
                    </form>
                  ) : (
                    <span className="text-xs text-neutral-500">Cover photo</span>
                  )}
                  <form action={deleteAction}>
                    <input type="hidden" name="imageId" value={img.id} />
                    <Button type="submit" variant="destructive" size="sm">
                      Delete
                    </Button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}

        <form
          action={formAction}
          className="space-y-4 rounded-lg border border-neutral-200 bg-neutral-50 p-4"
        >
          <h3 className="text-sm font-semibold text-neutral-900">
            Upload Photo to Supabase Storage
          </h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="img-file">Image File (JPEG, PNG, WebP · max 5 MB)</Label>
              <Input
                id="img-file"
                name="file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                required
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="img-alt">Alt Text (optional)</Label>
              <Input
                id="img-alt"
                name="altText"
                placeholder="Front view of carbon paddle face"
              />
            </div>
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
            {isPending ? "Uploading..." : "Upload Image"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
