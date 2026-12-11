"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createCategory,
  updateCategory,
} from "@/lib/services/category.service";
import {
  addProductImage,
  createProduct,
  deleteProductImage,
  setPrimaryProductImage,
  toggleVariantActive,
  updateProduct,
  upsertVariant,
} from "@/lib/services/product.service";
import {
  categoryInputSchema,
  parseVariantOptionsInput,
  productInputSchema,
  variantInputSchema,
} from "@/lib/validators/catalog.validator";

export interface CatalogActionState {
  error?: string;
  successMessage?: string;
}

export async function createCategoryAction(
  _prevState: CatalogActionState,
  formData: FormData
): Promise<CatalogActionState> {
  const parsed = categoryInputSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    sortOrder: formData.get("sortOrder") ?? 0,
    isActive: formData.get("isActive") === "on",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid category data.",
    };
  }

  try {
    await createCategory(parsed.data);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to create category.",
    };
  }

  revalidatePath("/admin/categories");
  revalidatePath("/products", "layout");
  return { successMessage: "Category created." };
}

export async function toggleCategoryActiveAction(
  formData: FormData
): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const nextActive = formData.get("nextActive") === "true";

  if (!id) return;

  await updateCategory(id, { isActive: nextActive });
  revalidatePath("/admin/categories");
  revalidatePath("/products", "layout");
}

export async function createProductAction(
  _prevState: CatalogActionState,
  formData: FormData
): Promise<CatalogActionState> {
  const parsed = productInputSchema.safeParse({
    name: formData.get("name"),
    categoryId: formData.get("categoryId"),
    brand: formData.get("brand") ?? "",
    description: formData.get("description") ?? "",
    basePricePesos: formData.get("basePricePesos"),
    skillLevel: formData.get("skillLevel") ?? "",
    playstyle: formData.get("playstyle") ?? "",
    isActive: formData.get("isActive") === "on",
    isFeatured: formData.get("isFeatured") === "on",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid product data.",
    };
  }

  let createdId = "";
  try {
    const product = await createProduct(parsed.data);
    createdId = product.id;
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to create product.",
    };
  }

  revalidatePath("/admin/products");
  revalidatePath("/products", "layout");
  redirect(`/admin/products/${createdId}`);
}

export async function updateProductAction(
  productId: string,
  _prevState: CatalogActionState,
  formData: FormData
): Promise<CatalogActionState> {
  const parsed = productInputSchema.safeParse({
    name: formData.get("name"),
    categoryId: formData.get("categoryId"),
    brand: formData.get("brand") ?? "",
    description: formData.get("description") ?? "",
    basePricePesos: formData.get("basePricePesos"),
    skillLevel: formData.get("skillLevel") ?? "",
    playstyle: formData.get("playstyle") ?? "",
    isActive: formData.get("isActive") === "on",
    isFeatured: formData.get("isFeatured") === "on",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid product data.",
    };
  }

  try {
    await updateProduct(productId, parsed.data);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to update product.",
    };
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/products", "layout");
  return { successMessage: "Product updated successfully." };
}

export async function upsertVariantAction(
  productId: string,
  _prevState: CatalogActionState,
  formData: FormData
): Promise<CatalogActionState> {
  const rawId = String(formData.get("variantId") ?? "").trim();
  const options = parseVariantOptionsInput({
    grip_size: String(formData.get("gripSize") ?? ""),
    size: String(formData.get("size") ?? ""),
    color: String(formData.get("color") ?? ""),
    image_id: String(formData.get("imageId") ?? ""),
  });

  const parsed = variantInputSchema.safeParse({
    id: rawId || undefined,
    sku: formData.get("sku"),
    title: formData.get("title"),
    pricePesos: formData.get("pricePesos"),
    stockQuantity: formData.get("stockQuantity") ?? 0,
    lowStockThreshold: formData.get("lowStockThreshold") ?? 5,
    options,
    isActive: formData.get("isActive") === "on",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid variation details.",
    };
  }

  try {
    await upsertVariant(productId, parsed.data);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to save variation.",
    };
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/admin/products");
  revalidatePath("/products", "layout");
  return { successMessage: "Variation saved." };
}

export async function toggleVariantActiveAction(
  productId: string,
  formData: FormData
): Promise<void> {
  const variantId = String(formData.get("variantId") ?? "");
  const nextActive = formData.get("nextActive") === "true";
  if (!variantId) return;

  await toggleVariantActive(variantId, nextActive);
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/products", "layout");
}

export async function uploadProductImageAction(
  productId: string,
  _prevState: CatalogActionState,
  formData: FormData
): Promise<CatalogActionState> {
  const file = formData.get("file");
  const altText = String(formData.get("altText") ?? "");

  if (!(file instanceof File) || file.size === 0) {
    return { error: "Please select a JPEG, PNG, or WebP image to upload." };
  }

  try {
    await addProductImage(productId, file, altText);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to upload image.",
    };
  }

  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/products", "layout");
  return { successMessage: "Image uploaded." };
}

export async function setPrimaryImageAction(
  productId: string,
  formData: FormData
): Promise<void> {
  const imageId = String(formData.get("imageId") ?? "");
  if (!imageId) return;

  await setPrimaryProductImage(productId, imageId);
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/products", "layout");
}

export async function deleteProductImageAction(
  productId: string,
  formData: FormData
): Promise<void> {
  const imageId = String(formData.get("imageId") ?? "");
  if (!imageId) return;

  await deleteProductImage(imageId);
  revalidatePath(`/admin/products/${productId}`);
  revalidatePath("/products", "layout");
}
