"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createCategory,
  updateCategory,
} from "@/lib/services/category.service";
import {
  createProduct,
  updateProduct,
} from "@/lib/services/product.service";
import {
  categoryInputSchema,
  productInputSchema,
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
  revalidatePath("/products");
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
  revalidatePath("/products");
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
  revalidatePath("/products");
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
  revalidatePath("/products");
  return { successMessage: "Product updated successfully." };
}
