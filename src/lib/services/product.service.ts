import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/services/auth.service";
import { pesosToCentavos } from "@/lib/utils/currency";
import { slugify } from "@/lib/utils/slug";
import type { ProductInput } from "@/lib/validators/catalog.validator";
import type {
  Product,
  ProductImage,
  ProductVariant,
} from "@/types/domain.types";
import type { TablesUpdate } from "@/types/database.types";

export interface ProductWithCategory extends Product {
  category_name: string;
  variant_count: number;
  total_available_stock: number;
}

export interface ProductAdminDetail {
  product: Product;
  variants: ProductVariant[];
  images: ProductImage[];
}

/**
 * Uniform Default Variant helper:
 * Every product starts with 1 default variant so cart, orders, and inventory
 * always reference a variant_id without separate code paths for simple items.
 */
export function buildDefaultVariantPayload(
  productId: string,
  productName: string,
  priceCentavos: number
) {
  const prefix = slugify(productName).toUpperCase().slice(0, 24) || "ITEM";
  const suffix = productId.replace(/-/g, "").slice(0, 6).toUpperCase();

  return {
    product_id: productId,
    sku: `${prefix}-${suffix}`,
    title: "Standard",
    options: {},
    price_centavos: priceCentavos,
    stock_quantity: 0,
    reserved_quantity: 0,
    low_stock_threshold: 5,
    is_default: true,
    is_active: true,
  };
}

export async function listAdminProducts(): Promise<ProductWithCategory[]> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      *,
      categories!inner(name),
      product_variants(id, stock_quantity, reserved_quantity, is_active)
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load products: ${error.message}`);
  }

  return (data ?? []).map((row) => {
    const variants = row.product_variants ?? [];
    const totalAvailable = variants
      .filter((v) => v.is_active)
      .reduce(
        (sum, v) => sum + Math.max(0, v.stock_quantity - v.reserved_quantity),
        0
      );

    return {
      id: row.id,
      category_id: row.category_id,
      name: row.name,
      slug: row.slug,
      brand: row.brand,
      description: row.description,
      base_price_centavos: row.base_price_centavos,
      is_active: row.is_active,
      is_featured: row.is_featured,
      created_at: row.created_at,
      updated_at: row.updated_at,
      category_name: row.categories?.name ?? "Uncategorized",
      variant_count: variants.length,
      total_available_stock: totalAvailable,
    };
  });
}

export async function getAdminProductById(
  id: string
): Promise<ProductAdminDetail | null> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const { data: product, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load product: ${error.message}`);
  }
  if (!product) {
    return null;
  }

  const [{ data: variants, error: varErr }, { data: images, error: imgErr }] =
    await Promise.all([
      supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: true }),
      supabase
        .from("product_images")
        .select("*")
        .eq("product_id", id)
        .order("sort_order", { ascending: true }),
    ]);

  if (varErr) throw new Error(`Failed to load variants: ${varErr.message}`);
  if (imgErr) throw new Error(`Failed to load images: ${imgErr.message}`);

  return {
    product,
    variants: (variants ?? []).map((v) => ({
      ...v,
      options:
        typeof v.options === "object" && v.options !== null && !Array.isArray(v.options)
          ? (v.options as Record<string, string>)
          : {},
    })),
    images: images ?? [],
  };
}

export async function createProduct(input: ProductInput): Promise<Product> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();
  const baseSlug = slugify(input.name);
  if (!baseSlug) {
    throw new Error("Product name must include letters or numbers.");
  }

  const priceCentavos = pesosToCentavos(input.basePricePesos);
  const uniqueSlug = `${baseSlug}-${crypto.randomUUID().slice(0, 6)}`;

  const { data: product, error } = await supabase
    .from("products")
    .insert({
      category_id: input.categoryId,
      name: input.name,
      slug: uniqueSlug,
      brand: input.brand ? input.brand : null,
      description: input.description ? input.description : null,
      base_price_centavos: priceCentavos,
      is_active: input.isActive,
      is_featured: input.isFeatured,
    })
    .select("*")
    .single();

  if (error || !product) {
    throw new Error(error?.message ?? "Failed to create product.");
  }

  // Create default SKU automatically so every product has >= 1 sellable variant.
  const defaultVariant = buildDefaultVariantPayload(
    product.id,
    product.name,
    priceCentavos
  );

  const { error: variantError } = await supabase
    .from("product_variants")
    .insert(defaultVariant);

  if (variantError) {
    // Clean up orphan product row if default variant insertion fails
    await supabase.from("products").delete().eq("id", product.id);
    throw new Error(
      `Failed to create default variant: ${variantError.message}`
    );
  }

  return product;
}

export async function updateProduct(
  id: string,
  input: Partial<ProductInput>
): Promise<Product> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const patch: TablesUpdate<"products"> = {};
  if (input.name !== undefined) patch.name = input.name;
  if (input.categoryId !== undefined) patch.category_id = input.categoryId;
  if (input.brand !== undefined) patch.brand = input.brand ? input.brand : null;
  if (input.description !== undefined) {
    patch.description = input.description ? input.description : null;
  }
  if (input.basePricePesos !== undefined) {
    patch.base_price_centavos = pesosToCentavos(input.basePricePesos);
  }
  if (input.isActive !== undefined) patch.is_active = input.isActive;
  if (input.isFeatured !== undefined) patch.is_featured = input.isFeatured;

  const { data, error } = await supabase
    .from("products")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to update product.");
  }
  return data;
}
