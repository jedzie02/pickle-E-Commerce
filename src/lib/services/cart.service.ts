import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getAvailableStock,
  safeReleaseExpiredReservations,
} from "@/lib/services/inventory.service";
import type { CartHydrateLine } from "@/lib/validators/cart.validator";

export interface LiveVariantSnapshot {
  id: string;
  product_id: string;
  sku: string;
  title: string;
  price_centavos: number;
  stock_quantity: number;
  reserved_quantity: number;
  is_active: boolean;
  product_name: string;
  product_slug: string;
  product_is_active: boolean;
  category_is_active: boolean;
  image_url: string | null;
}

export type CartItemStatus =
  | "ok"
  | "out_of_stock"
  | "insufficient_stock"
  | "unavailable";

export interface ValidatedCartItem {
  variantId: string;
  productId: string | null;
  productName: string;
  productSlug: string | null;
  variantTitle: string;
  sku: string;
  imageUrl: string | null;
  requestedQuantity: number;
  availableStock: number;
  unitPriceCentavos: number;
  lineTotalCentavos: number;
  status: CartItemStatus;
  priceChanged: boolean;
  previousPriceCentavos: number | null;
  message: string | null;
}

export interface CartValidationResult {
  items: ValidatedCartItem[];
  subtotalCentavos: number;
  canCheckout: boolean;
  hasWarnings: boolean;
}

/**
 * Combines duplicate variantId entries so totals and stock checks never split one SKU across lines.
 */
export function mergeCartLineInputs(
  items: CartHydrateLine[]
): CartHydrateLine[] {
  const map = new Map<string, CartHydrateLine>();
  for (const item of items) {
    const existing = map.get(item.variantId);
    if (existing) {
      map.set(item.variantId, {
        variantId: item.variantId,
        quantity: Math.min(99, existing.quantity + item.quantity),
        seenPriceCentavos: existing.seenPriceCentavos ?? item.seenPriceCentavos,
      });
    } else {
      map.set(item.variantId, { ...item });
    }
  }
  return Array.from(map.values());
}

/**
 * Evaluates a single cart item strictly against authoritative database state.
 */
export function evaluateCartItem(
  input: CartHydrateLine,
  live: LiveVariantSnapshot | undefined
): ValidatedCartItem {
  if (
    !live ||
    !live.is_active ||
    !live.product_is_active ||
    !live.category_is_active
  ) {
    return {
      variantId: input.variantId,
      productId: live?.product_id ?? null,
      productName: live?.product_name ?? "Unavailable Product",
      productSlug: live?.product_slug ?? null,
      variantTitle: live?.title ?? "",
      sku: live?.sku ?? "",
      imageUrl: live?.image_url ?? null,
      requestedQuantity: input.quantity,
      availableStock: 0,
      unitPriceCentavos: 0,
      lineTotalCentavos: 0,
      status: "unavailable",
      priceChanged: false,
      previousPriceCentavos: null,
      message: "This product is no longer available. Please remove it from your cart.",
    };
  }

  const availableStock = getAvailableStock(live);
  const priceChanged =
    input.seenPriceCentavos !== undefined &&
    input.seenPriceCentavos !== live.price_centavos;

  if (availableStock <= 0) {
    return {
      variantId: live.id,
      productId: live.product_id,
      productName: live.product_name,
      productSlug: live.product_slug,
      variantTitle: live.title,
      sku: live.sku,
      imageUrl: live.image_url,
      requestedQuantity: input.quantity,
      availableStock: 0,
      unitPriceCentavos: live.price_centavos,
      lineTotalCentavos: 0,
      status: "out_of_stock",
      priceChanged,
      previousPriceCentavos: priceChanged ? (input.seenPriceCentavos ?? null) : null,
      message: "Currently out of stock. Remove this item to proceed.",
    };
  }

  if (input.quantity > availableStock) {
    return {
      variantId: live.id,
      productId: live.product_id,
      productName: live.product_name,
      productSlug: live.product_slug,
      variantTitle: live.title,
      sku: live.sku,
      imageUrl: live.image_url,
      requestedQuantity: input.quantity,
      availableStock,
      unitPriceCentavos: live.price_centavos,
      lineTotalCentavos: live.price_centavos * availableStock,
      status: "insufficient_stock",
      priceChanged,
      previousPriceCentavos: priceChanged ? (input.seenPriceCentavos ?? null) : null,
      message: `Only ${availableStock} left in stock. Please reduce quantity.`,
    };
  }

  return {
    variantId: live.id,
    productId: live.product_id,
    productName: live.product_name,
    productSlug: live.product_slug,
    variantTitle: live.title,
    sku: live.sku,
    imageUrl: live.image_url,
    requestedQuantity: input.quantity,
    availableStock,
    unitPriceCentavos: live.price_centavos,
    lineTotalCentavos: live.price_centavos * input.quantity,
    status: "ok",
    priceChanged,
    previousPriceCentavos: priceChanged ? (input.seenPriceCentavos ?? null) : null,
    message: priceChanged ? "Price was updated by the store." : null,
  };
}

export function hasUnacknowledgedPriceChange(
  cart: CartValidationResult
): boolean {
  return cart.items.some((item) => item.priceChanged);
}

/**
 * Fetches fresh product, category, image, and variant stock/prices from Supabase
 * and validates every cart item on the server.
 */
export async function validateAndHydrateCart(
  rawItems: CartHydrateLine[]
): Promise<CartValidationResult> {
  await safeReleaseExpiredReservations();
  const merged = mergeCartLineInputs(rawItems);
  if (merged.length === 0) {
    return {
      items: [],
      subtotalCentavos: 0,
      canCheckout: false,
      hasWarnings: false,
    };
  }

  const supabase = await createServerSupabaseClient();
  const variantIds = merged.map((i) => i.variantId);

  const { data, error } = await supabase
    .from("product_variants")
    .select(
      `
      id,
      product_id,
      sku,
      title,
      price_centavos,
      stock_quantity,
      reserved_quantity,
      is_active,
      products!inner(
        name,
        slug,
        is_active,
        categories!inner(is_active),
        product_images(public_url, is_primary, sort_order)
      )
    `
    )
    .in("id", variantIds);

  if (error) {
    throw new Error(`Failed to validate cart items: ${error.message}`);
  }

  const liveMap = new Map<string, LiveVariantSnapshot>();
  for (const row of data ?? []) {
    const imgs = [...(row.products?.product_images ?? [])].sort((a, b) => {
      if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
      return a.sort_order - b.sort_order;
    });

    liveMap.set(row.id, {
      id: row.id,
      product_id: row.product_id,
      sku: row.sku,
      title: row.title,
      price_centavos: row.price_centavos,
      stock_quantity: row.stock_quantity,
      reserved_quantity: row.reserved_quantity,
      is_active: row.is_active,
      product_name: row.products?.name ?? "Product",
      product_slug: row.products?.slug ?? "",
      product_is_active: row.products?.is_active ?? false,
      category_is_active: row.products?.categories?.is_active ?? false,
      image_url: imgs[0]?.public_url ?? null,
    });
  }

  const validated = merged.map((line) =>
    evaluateCartItem(line, liveMap.get(line.variantId))
  );

  const subtotalCentavos = validated.reduce(
    (sum, item) => sum + item.lineTotalCentavos,
    0
  );
  const canCheckout =
    validated.length > 0 && validated.every((item) => item.status === "ok");
  const hasWarnings = validated.some(
    (item) => item.status !== "ok" || item.priceChanged
  );

  return {
    items: validated,
    subtotalCentavos,
    canCheckout,
    hasWarnings,
  };
}
