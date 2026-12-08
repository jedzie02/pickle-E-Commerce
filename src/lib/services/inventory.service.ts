import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/services/auth.service";
import type { StockAdjustmentInput } from "@/lib/validators/inventory.validator";
import type { InventoryTransaction, ProductVariant } from "@/types/domain.types";

export interface InventoryVariantRow {
  id: string;
  product_id: string;
  product_name: string;
  sku: string;
  title: string;
  stock_quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  low_stock_threshold: number;
  is_low_stock: boolean;
  is_active: boolean;
}

export interface InventoryLedgerRow extends InventoryTransaction {
  sku: string;
  variant_title: string;
  product_name: string;
}

export function getAvailableStock(
  variant: Pick<ProductVariant, "stock_quantity" | "reserved_quantity">
): number {
  return Math.max(0, variant.stock_quantity - variant.reserved_quantity);
}

export function isLowStock(
  variant: Pick<
    ProductVariant,
    "stock_quantity" | "reserved_quantity" | "low_stock_threshold"
  >
): boolean {
  return getAvailableStock(variant) <= variant.low_stock_threshold;
}

export function computeNextStockQuantity(
  currentStock: number,
  reservedQuantity: number,
  delta: number
): number {
  const next = currentStock + delta;
  if (next < 0) {
    throw new Error("Stock quantity cannot become negative.");
  }
  if (next < reservedQuantity) {
    throw new Error(
      `Stock cannot drop below currently reserved quantity (${reservedQuantity}).`
    );
  }
  return next;
}

export async function listInventoryVariants(): Promise<InventoryVariantRow[]> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("product_variants")
    .select(
      `
      id,
      product_id,
      sku,
      title,
      stock_quantity,
      reserved_quantity,
      low_stock_threshold,
      is_active,
      products!inner(name)
    `
    )
    .order("stock_quantity", { ascending: true });

  if (error) {
    throw new Error(`Failed to load inventory: ${error.message}`);
  }

  return (data ?? []).map((row) => {
    const available = getAvailableStock(row);
    return {
      id: row.id,
      product_id: row.product_id,
      product_name: row.products?.name ?? "Unknown Product",
      sku: row.sku,
      title: row.title,
      stock_quantity: row.stock_quantity,
      reserved_quantity: row.reserved_quantity,
      available_quantity: available,
      low_stock_threshold: row.low_stock_threshold,
      is_low_stock: isLowStock(row),
      is_active: row.is_active,
    };
  });
}

export async function adjustStock(
  input: StockAdjustmentInput,
  adminUserId: string
): Promise<ProductVariant> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const { data: current, error: fetchErr } = await supabase
    .from("product_variants")
    .select("*")
    .eq("id", input.variantId)
    .single();

  if (fetchErr || !current) {
    throw new Error("Variant not found.");
  }

  const nextStock = computeNextStockQuantity(
    current.stock_quantity,
    current.reserved_quantity,
    input.delta
  );

  // Optimistic check on current stock_quantity avoids overwriting concurrent updates
  const { data: updated, error: updateErr } = await supabase
    .from("product_variants")
    .update({ stock_quantity: nextStock })
    .eq("id", input.variantId)
    .eq("stock_quantity", current.stock_quantity)
    .select("*")
    .single();

  if (updateErr || !updated) {
    throw new Error(
      updateErr?.message ??
        "Stock changed concurrently. Please refresh and try again."
    );
  }

  const txType = input.delta > 0 ? "manual_restock" : "manual_adjust";

  const { error: txErr } = await supabase.from("inventory_transactions").insert({
    variant_id: input.variantId,
    order_id: null,
    performed_by: adminUserId,
    transaction_type: txType,
    quantity_delta: input.delta,
    reserved_delta: 0,
    reason: input.reason,
  });

  if (txErr) {
    throw new Error(
      `Stock updated, but failed to write audit log: ${txErr.message}`
    );
  }

  return {
    ...updated,
    options:
      typeof updated.options === "object" &&
      updated.options !== null &&
      !Array.isArray(updated.options)
        ? (updated.options as Record<string, string>)
        : {},
  };
}

export async function listInventoryLedger(
  variantId?: string
): Promise<InventoryLedgerRow[]> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("inventory_transactions")
    .select(
      `
      *,
      product_variants!inner(
        sku,
        title,
        products!inner(name)
      )
    `
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (variantId) {
    query = query.eq("variant_id", variantId);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load inventory ledger: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    variant_id: row.variant_id,
    order_id: row.order_id,
    performed_by: row.performed_by,
    transaction_type: row.transaction_type as InventoryTransaction["transaction_type"],
    quantity_delta: row.quantity_delta,
    reserved_delta: row.reserved_delta,
    reason: row.reason,
    created_at: row.created_at,
    sku: row.product_variants?.sku ?? "N/A",
    variant_title: row.product_variants?.title ?? "",
    product_name: row.product_variants?.products?.name ?? "Unknown Product",
  }));
}

/**
 * Releases stock held by unpaid pending orders whose 30-minute reservation has elapsed.
 * Safe to invoke opportunistically before stock checks or via scheduled jobs.
 */
export async function releaseExpiredReservations(): Promise<number> {
  if (
    !process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY === "your-supabase-service-role-key"
  ) {
    return 0;
  }

  const adminSupabase = createAdminSupabaseClient();
  const nowIso = new Date().toISOString();

  const { data: expiredOrders, error } = await adminSupabase
    .from("orders")
    .select("id")
    .eq("order_status", "pending")
    .eq("payment_status", "unpaid")
    .lt("reserved_until", nowIso)
    .limit(25);

  if (error || !expiredOrders || expiredOrders.length === 0) {
    return 0;
  }

  let releasedCount = 0;
  for (const ord of expiredOrders) {
    const { data: released } = await adminSupabase.rpc(
      "release_order_reservation",
      {
        p_order_id: ord.id,
        p_new_payment_status: "expired",
        p_reason: "Reservation expired after 30 minutes",
      }
    );
    if (released) {
      releasedCount += 1;
    }
  }

  return releasedCount;
}

/**
 * Opportunistic wrapper for storefront/checkout paths so a transient DB or env issue
 * never blocks browsing while still clearing stale 30-minute reservations in normal operation.
 */
export async function safeReleaseExpiredReservations(
  runner: () => Promise<number> = releaseExpiredReservations
): Promise<number> {
  try {
    return await runner();
  } catch {
    return 0;
  }
}
