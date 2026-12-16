import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/services/auth.service";
import {
  getAvailableStock,
  safeReleaseExpiredReservations,
} from "@/lib/services/inventory.service";
import type { QuizPaddleCandidate } from "@/lib/paddle-quiz";
import { pesosToCentavos } from "@/lib/utils/currency";
import { slugify } from "@/lib/utils/slug";
import {
  PLAYSTYLE_VALUES,
  SKILL_LEVEL_VALUES,
  type ProductInput,
  type VariantInput,
} from "@/lib/validators/catalog.validator";
import type {
  Playstyle,
  Product,
  ProductFilterInput,
  ProductImage,
  ProductVariant,
  SkillLevel,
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

export interface StorefrontProductCard {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  description: string | null;
  categoryName: string;
  categorySlug: string;
  displayPriceCentavos: number;
  primaryImageUrl: string | null;
  totalAvailableStock: number;
  isFeatured: boolean;
  skillLevel?: SkillLevel | null;
  playstyle?: Playstyle | null;
  defaultVariantId?: string | null;
}

export interface StorefrontProductDetail {
  product: Product;
  categoryName: string;
  categorySlug: string;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface HeroSpotlightPick {
  product: StorefrontProductCard;
  isBestSeller: boolean;
}

function isPaddleProduct(product: {
  skillLevel?: SkillLevel | null;
  playstyle?: Playstyle | null;
  categorySlug: string;
  categoryName: string;
}): boolean {
  return (
    product.skillLevel != null ||
    product.playstyle != null ||
    product.categorySlug.includes("paddle") ||
    product.categoryName.toLowerCase().includes("paddle")
  );
}

/**
 * Picks the hero spotlight product: prefers in-stock paddles ordered by paid
 * units sold, falling back to a featured/in-stock paddle when no sales exist.
 */
export function selectHeroSpotlightPaddle(
  products: ReadonlyArray<StorefrontProductCard>,
  soldQtyByProductId: ReadonlyMap<string, number>
): HeroSpotlightPick | null {
  if (products.length === 0) {
    return null;
  }

  const paddles = products.filter((p) => isPaddleProduct(p));
  const categoryPool = paddles.length > 0 ? paddles : products;
  const inStockPool = categoryPool.filter((p) => p.totalAvailableStock > 0);
  const candidates = inStockPool.length > 0 ? inStockPool : categoryPool;

  let bestSeller: StorefrontProductCard | null = null;
  let bestQty = 0;

  for (const candidate of candidates) {
    const qty = soldQtyByProductId.get(candidate.id) ?? 0;
    if (
      qty > bestQty ||
      (qty > 0 && qty === bestQty && candidate.isFeatured && !bestSeller?.isFeatured)
    ) {
      bestSeller = candidate;
      bestQty = qty;
    }
  }

  if (bestSeller && bestQty > 0) {
    return { product: bestSeller, isBestSeller: true };
  }

  const fallback = candidates.find((p) => p.isFeatured) ?? candidates[0];
  return { product: fallback, isBestSeller: false };
}

const VALID_SORTS = new Set(["newest", "price_asc", "price_desc"]);
const VALID_SKILL_LEVELS = new Set<string>(SKILL_LEVEL_VALUES);
const VALID_PLAYSTYLES = new Set<string>(PLAYSTYLE_VALUES);

export function normalizeProductFilters(raw: {
  q?: string;
  category?: string;
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
  inStock?: string;
  level?: string;
  playstyle?: string;
}): ProductFilterInput {
  const sort = raw.sort && VALID_SORTS.has(raw.sort)
    ? (raw.sort as ProductFilterInput["sort"])
    : "newest";

  const rawLevel = raw.level?.trim();
  const skillLevel =
    rawLevel && VALID_SKILL_LEVELS.has(rawLevel)
      ? (rawLevel as SkillLevel)
      : undefined;

  const rawPlaystyle = raw.playstyle?.trim();
  const playstyle =
    rawPlaystyle && VALID_PLAYSTYLES.has(rawPlaystyle)
      ? (rawPlaystyle as Playstyle)
      : undefined;

  const minNum = raw.minPrice ? Number(raw.minPrice) : Number.NaN;
  const maxNum = raw.maxPrice ? Number(raw.maxPrice) : Number.NaN;

  return {
    query: raw.q?.trim() || undefined,
    categorySlug: raw.category?.trim() || undefined,
    sort,
    minPriceCentavos:
      Number.isFinite(minNum) && minNum >= 0 ? pesosToCentavos(minNum) : undefined,
    maxPriceCentavos:
      Number.isFinite(maxNum) && maxNum >= 0 ? pesosToCentavos(maxNum) : undefined,
    inStockOnly: raw.inStock === "true",
    skillLevel,
    playstyle,
  };
}

export function getStockBadgeInfo(
  availableStock: number,
  lowStockThreshold: number
): { label: string; tone: "out" | "low" | "ok" } {
  if (availableStock <= 0) {
    return { label: "Out of stock", tone: "out" };
  }
  if (availableStock <= lowStockThreshold) {
    return { label: `Only ${availableStock} left`, tone: "low" };
  }
  return { label: "In stock", tone: "ok" };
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
      skill_level: row.skill_level,
      playstyle: row.playstyle,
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
      skill_level: input.skillLevel ? input.skillLevel : null,
      playstyle: input.playstyle ? input.playstyle : null,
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
  if (input.skillLevel !== undefined) {
    patch.skill_level = input.skillLevel ? input.skillLevel : null;
  }
  if (input.playstyle !== undefined) {
    patch.playstyle = input.playstyle ? input.playstyle : null;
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

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const STORAGE_BUCKET = "product-images";

function normalizeVariantRow(row: {
  id: string;
  product_id: string;
  sku: string;
  title: string;
  options: unknown;
  price_centavos: number;
  stock_quantity: number;
  reserved_quantity: number;
  low_stock_threshold: number;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}): ProductVariant {
  return {
    ...row,
    options:
      typeof row.options === "object" &&
      row.options !== null &&
      !Array.isArray(row.options)
        ? (row.options as Record<string, string>)
        : {},
  };
}

export function computeVariantStockDelta(
  previousStock: number,
  nextStock: number
): number {
  return nextStock - previousStock;
}

function formatVariantDbError(
  error: { code?: string; message?: string } | null,
  sku: string,
  fallback: string
): string {
  if (
    error?.code === "23505" ||
    error?.message?.includes("product_variants_sku_key")
  ) {
    return `A variant with SKU "${sku}" already exists. Please enter a unique SKU.`;
  }
  return error?.message ?? fallback;
}

export async function upsertVariant(
  productId: string,
  input: VariantInput
): Promise<ProductVariant> {
  const admin = await requireAdmin();
  const supabase = await createServerSupabaseClient();
  const priceCentavos = pesosToCentavos(input.pricePesos);

  if (input.id) {
    const { data: existing, error: fetchErr } = await supabase
      .from("product_variants")
      .select("id, stock_quantity, reserved_quantity")
      .eq("id", input.id)
      .eq("product_id", productId)
      .single();

    if (fetchErr || !existing) {
      throw new Error("Variant not found for this product.");
    }

    if (input.stockQuantity < existing.reserved_quantity) {
      throw new Error(
        `Stock cannot be lower than currently reserved quantity (${existing.reserved_quantity}).`
      );
    }

    const { data, error } = await supabase
      .from("product_variants")
      .update({
        sku: input.sku,
        title: input.title,
        options: input.options,
        price_centavos: priceCentavos,
        stock_quantity: input.stockQuantity,
        low_stock_threshold: input.lowStockThreshold,
        is_active: input.isActive,
      })
      .eq("id", input.id)
      .select("*")
      .single();

    if (error || !data) {
      throw new Error(
        formatVariantDbError(error, input.sku, "Failed to update variant.")
      );
    }

    const delta = computeVariantStockDelta(
      existing.stock_quantity,
      input.stockQuantity
    );
    if (delta !== 0) {
      await supabase.from("inventory_transactions").insert({
        variant_id: data.id,
        order_id: null,
        performed_by: admin.userId,
        transaction_type: delta > 0 ? "manual_restock" : "manual_adjust",
        quantity_delta: delta,
        reserved_delta: 0,
        reason: `Variant edit stock update (${data.sku})`,
      });
    }

    return normalizeVariantRow(data);
  }

  const { data, error } = await supabase
    .from("product_variants")
    .insert({
      product_id: productId,
      sku: input.sku,
      title: input.title,
      options: input.options,
      price_centavos: priceCentavos,
      stock_quantity: input.stockQuantity,
      reserved_quantity: 0,
      low_stock_threshold: input.lowStockThreshold,
      is_default: false,
      is_active: input.isActive,
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(
      formatVariantDbError(error, input.sku, "Failed to create variant.")
    );
  }

  const initialDelta = computeVariantStockDelta(0, input.stockQuantity);
  if (initialDelta > 0) {
    await supabase.from("inventory_transactions").insert({
      variant_id: data.id,
      order_id: null,
      performed_by: admin.userId,
      transaction_type: "manual_restock",
      quantity_delta: initialDelta,
      reserved_delta: 0,
      reason: `Initial stock on variant creation (${data.sku})`,
    });
  }

  return normalizeVariantRow(data);
}

export async function toggleVariantActive(
  variantId: string,
  isActive: boolean
): Promise<void> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase
    .from("product_variants")
    .update({ is_active: isActive })
    .eq("id", variantId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function addProductImage(
  productId: string,
  file: File,
  altText?: string
): Promise<ProductImage> {
  await requireAdmin();

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Only JPEG, PNG, and WebP images are allowed.");
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image must be between 1 byte and 5 MB.");
  }

  const supabase = await createServerSupabaseClient();
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const storagePath = `${productId}/${crypto.randomUUID()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Image upload failed: ${uploadError.message}`);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(storagePath);

  const { count } = await supabase
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);

  const existingCount = count ?? 0;

  const { data, error: insertError } = await supabase
    .from("product_images")
    .insert({
      product_id: productId,
      storage_path: storagePath,
      public_url: publicUrl,
      alt_text: altText?.trim() || null,
      sort_order: existingCount,
      is_primary: existingCount === 0,
    })
    .select("*")
    .single();

  if (insertError || !data) {
    await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
    throw new Error(insertError?.message ?? "Failed to save product image record.");
  }

  return data;
}

export async function setPrimaryProductImage(
  productId: string,
  imageId: string
): Promise<void> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const { error: clearErr } = await supabase
    .from("product_images")
    .update({ is_primary: false })
    .eq("product_id", productId);

  if (clearErr) throw new Error(clearErr.message);

  const { error: setErr } = await supabase
    .from("product_images")
    .update({ is_primary: true })
    .eq("id", imageId)
    .eq("product_id", productId);

  if (setErr) throw new Error(setErr.message);
}

export async function deleteProductImage(imageId: string): Promise<void> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const { data: img, error: fetchErr } = await supabase
    .from("product_images")
    .select("id, product_id, storage_path, is_primary")
    .eq("id", imageId)
    .single();

  if (fetchErr || !img) {
    throw new Error("Image not found.");
  }

  const { error: delErr } = await supabase
    .from("product_images")
    .delete()
    .eq("id", imageId);

  if (delErr) throw new Error(delErr.message);

  await supabase.storage.from(STORAGE_BUCKET).remove([img.storage_path]);

  if (img.is_primary) {
    const { data: nextImg } = await supabase
      .from("product_images")
      .select("id")
      .eq("product_id", img.product_id)
      .order("sort_order", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (nextImg) {
      await supabase
        .from("product_images")
        .update({ is_primary: true })
        .eq("id", nextImg.id);
    }
  }
}

export type SkillLevelStockTotals = Record<SkillLevel, number>;

export function aggregateStockBySkillLevel(
  items: ReadonlyArray<{
    skillLevel?: SkillLevel | null;
    availableStock: number;
    isActive?: boolean;
  }>
): SkillLevelStockTotals {
  const totals: SkillLevelStockTotals = {
    beginner: 0,
    intermediate: 0,
    advanced: 0,
  };

  for (const item of items) {
    if (item.isActive === false || !item.skillLevel) continue;
    if (item.skillLevel in totals) {
      totals[item.skillLevel] += Math.max(0, item.availableStock);
    }
  }

  return totals;
}

export async function getSkillLevelStockTotals(): Promise<SkillLevelStockTotals> {
  const supabase = await createServerSupabaseClient();
  await safeReleaseExpiredReservations();

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      skill_level,
      is_active,
      categories!inner(is_active),
      product_variants(stock_quantity, reserved_quantity, is_active)
    `
    )
    .eq("is_active", true)
    .eq("categories.is_active", true)
    .not("skill_level", "is", null);

  if (error) {
    throw new Error(`Failed to load skill-level stock totals: ${error.message}`);
  }

  return aggregateStockBySkillLevel(
    (data ?? []).map((row) => {
      const availableStock = (row.product_variants ?? [])
        .filter((v) => v.is_active)
        .reduce((sum, v) => sum + getAvailableStock(v), 0);

      return {
        skillLevel: row.skill_level,
        availableStock,
        isActive: row.is_active,
      };
    })
  );
}

export async function listQuizPaddles(): Promise<QuizPaddleCandidate[]> {
  const supabase = await createServerSupabaseClient();
  await safeReleaseExpiredReservations();

  const { data, error } = await supabase
    .from("products")
    .select(
      `
      id,
      name,
      slug,
      brand,
      skill_level,
      playstyle,
      categories!inner(name, slug, is_active),
      product_images(public_url, is_primary, sort_order),
      product_variants(id, sku, title, options, price_centavos, stock_quantity, reserved_quantity, is_active)
    `
    )
    .eq("is_active", true)
    .eq("categories.is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load paddles for quiz: ${error.message}`);
  }

  const all = (data ?? []).map((row) => {
    const sortedImages = [...(row.product_images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    });

    const variants = (row.product_variants ?? [])
      .filter((v) => v.is_active)
      .map((v) => {
        const opts =
          typeof v.options === "object" &&
          v.options !== null &&
          !Array.isArray(v.options)
            ? (v.options as Record<string, string>)
            : {};
        return {
          id: v.id,
          sku: v.sku,
          title: v.title,
          priceCentavos: v.price_centavos,
          availableStock: getAvailableStock(v),
          gripSize: opts.grip_size?.trim() || null,
        };
      });

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      brand: row.brand,
      categoryName: row.categories?.name ?? "Paddles",
      categorySlug: row.categories?.slug ?? "",
      skillLevel: row.skill_level,
      playstyle: row.playstyle,
      primaryImageUrl: sortedImages[0]?.public_url ?? null,
      variants,
    };
  });

  const paddleOnly = all.filter((p) => isPaddleProduct(p));

  const source = paddleOnly.length > 0 ? paddleOnly : all;
  return source.map((item) => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    brand: item.brand,
    categoryName: item.categoryName,
    skillLevel: item.skillLevel,
    playstyle: item.playstyle,
    primaryImageUrl: item.primaryImageUrl,
    variants: item.variants,
  }));
}

export async function listStorefrontProducts(
  filters: ProductFilterInput = {}
): Promise<StorefrontProductCard[]> {
  const supabase = await createServerSupabaseClient();
  await safeReleaseExpiredReservations();

  let query = supabase
    .from("products")
    .select(
      `
      id,
      name,
      slug,
      brand,
      description,
      base_price_centavos,
      skill_level,
      playstyle,
      is_featured,
      created_at,
      categories!inner(name, slug, is_active),
      product_images(public_url, is_primary, sort_order),
      product_variants(id, is_default, price_centavos, stock_quantity, reserved_quantity, is_active)
    `
    )
    .eq("is_active", true)
    .eq("categories.is_active", true);

  if (filters.categorySlug) {
    query = query.eq("categories.slug", filters.categorySlug);
  }

  if (filters.query) {
    const safeTerm = filters.query.replace(/[,()%]/g, " ").trim();
    if (safeTerm) {
      query = query.or(`name.ilike.%${safeTerm}%,brand.ilike.%${safeTerm}%`);
    }
  }

  if (filters.minPriceCentavos !== undefined) {
    query = query.gte("base_price_centavos", filters.minPriceCentavos);
  }

  if (filters.maxPriceCentavos !== undefined) {
    query = query.lte("base_price_centavos", filters.maxPriceCentavos);
  }

  if (filters.skillLevel) {
    query = query.eq("skill_level", filters.skillLevel);
  }

  if (filters.playstyle) {
    query = query.eq("playstyle", filters.playstyle);
  }

  if (filters.sort === "price_asc") {
    query = query.order("base_price_centavos", { ascending: true });
  } else if (filters.sort === "price_desc") {
    query = query.order("base_price_centavos", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load storefront products: ${error.message}`);
  }

  const cards = (data ?? []).map((row) => {
    const activeVariants = (row.product_variants ?? []).filter((v) => v.is_active);
    const totalAvailable = activeVariants.reduce(
      (sum, v) => sum + getAvailableStock(v),
      0
    );
    const minVariantPrice =
      activeVariants.length > 0
        ? Math.min(...activeVariants.map((v) => v.price_centavos))
        : row.base_price_centavos;

    const sortedImages = [...(row.product_images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    });

    const preferredVariant =
      activeVariants.find((v) => v.is_default && getAvailableStock(v) > 0) ??
      activeVariants.find((v) => getAvailableStock(v) > 0) ??
      activeVariants.find((v) => v.is_default) ??
      activeVariants[0];

    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      brand: row.brand,
      description: row.description ?? null,
      categoryName: row.categories?.name ?? "Gear",
      categorySlug: row.categories?.slug ?? "",
      displayPriceCentavos: minVariantPrice,
      primaryImageUrl: sortedImages[0]?.public_url ?? null,
      totalAvailableStock: totalAvailable,
      isFeatured: row.is_featured,
      skillLevel: row.skill_level,
      playstyle: row.playstyle,
      defaultVariantId: preferredVariant?.id ?? null,
    };
  });

  if (filters.inStockOnly) {
    return cards.filter((c) => c.totalAvailableStock > 0);
  }

  return cards;
}

export async function getHeroSpotlightPaddle(): Promise<HeroSpotlightPick | null> {
  const products = await listStorefrontProducts();
  if (products.length === 0) {
    return null;
  }

  const soldQtyByProductId = new Map<string, number>();

  try {
    const adminSupabase = createAdminSupabaseClient();
    const { data, error } = await adminSupabase
      .from("order_items")
      .select("product_id, quantity, orders!inner(payment_status, order_status)")
      .eq("orders.payment_status", "paid")
      .neq("orders.order_status", "cancelled")
      .not("product_id", "is", null);

    if (!error && data) {
      for (const row of data) {
        if (!row.product_id) continue;
        soldQtyByProductId.set(
          row.product_id,
          (soldQtyByProductId.get(row.product_id) ?? 0) + row.quantity
        );
      }
    }
  } catch {
    // Graceful fallback to featured/in-stock paddle if sales data is unavailable.
  }

  return selectHeroSpotlightPaddle(products, soldQtyByProductId);
}

export async function getProductBySlug(
  slug: string
): Promise<StorefrontProductDetail | null> {
  const supabase = await createServerSupabaseClient();

  const { data: product, error } = await supabase
    .from("products")
    .select(
      `
      *,
      categories!inner(name, slug, is_active)
    `
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .eq("categories.is_active", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load product: ${error.message}`);
  }
  if (!product) {
    return null;
  }

  const [{ data: images, error: imgErr }, { data: variants, error: varErr }] =
    await Promise.all([
      supabase
        .from("product_images")
        .select("*")
        .eq("product_id", product.id)
        .order("is_primary", { ascending: false })
        .order("sort_order", { ascending: true }),
      supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", product.id)
        .eq("is_active", true)
        .order("is_default", { ascending: false })
        .order("price_centavos", { ascending: true }),
    ]);

  if (imgErr) throw new Error(imgErr.message);
  if (varErr) throw new Error(varErr.message);

  return {
    product: {
      id: product.id,
      category_id: product.category_id,
      name: product.name,
      slug: product.slug,
      brand: product.brand,
      description: product.description,
      base_price_centavos: product.base_price_centavos,
      skill_level: product.skill_level,
      playstyle: product.playstyle,
      is_active: product.is_active,
      is_featured: product.is_featured,
      created_at: product.created_at,
      updated_at: product.updated_at,
    },
    categoryName: product.categories?.name ?? "Gear",
    categorySlug: product.categories?.slug ?? "",
    images: images ?? [],
    variants: (variants ?? []).map(normalizeVariantRow),
  };
}
