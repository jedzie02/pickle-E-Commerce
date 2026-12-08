import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ForbiddenError, requireAdmin } from "@/lib/services/auth.service";
import {
  hasUnacknowledgedPriceChange,
  validateAndHydrateCart,
} from "@/lib/services/cart.service";
import { safeReleaseExpiredReservations } from "@/lib/services/inventory.service";
import { calculateShippingFeeCentavos } from "@/lib/services/shipping.service";
import type {
  AdminOrderViewFilter,
  UpdateOrderStatusInput,
} from "@/lib/validators/order.validator";
import type { Json, TablesUpdate } from "@/types/database.types";
import type {
  CreateOrderInput,
  OrderItem,
  OrderRecord,
  OrderStatus,
  OrderWithItems,
  PaymentStatus,
  ShippingAddressInput,
} from "@/types/domain.types";

export interface OrderSummary {
  id: string;
  order_number: string;
  order_status: OrderStatus;
  payment_status: PaymentStatus;
  total_centavos: number;
  created_at: string;
  tracking_number: string | null;
  shipping_courier: string | null;
}

export interface AdminOrderListRow extends OrderSummary {
  customer_email: string;
  customer_name: string | null;
}

export interface AdminOrderDetail extends OrderWithItems {
  customer_email: string;
  customer_name: string | null;
  customer_phone: string | null;
}

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: [],
  cancelled: [],
};

export function isValidOrderTransition(
  from: OrderStatus,
  to: OrderStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function canFulfillOrTransitionOrder(
  from: OrderStatus,
  paymentStatus: PaymentStatus,
  to: OrderStatus
): boolean {
  if (!isValidOrderTransition(from, to)) {
    return false;
  }
  // Unpaid pending orders cannot move into fulfillment ("processing") before webhook confirmation
  if (from === "pending" && to === "processing" && paymentStatus !== "paid") {
    return false;
  }
  return true;
}

export function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const suffix = crypto
    .randomUUID()
    .replace(/-/g, "")
    .slice(0, 6)
    .toUpperCase();
  return `PB-${y}${m}${d}-${suffix}`;
}

export function assertOrderOwnership(
  orderUserId: string,
  requesterUserId: string
): void {
  if (orderUserId !== requesterUserId) {
    throw new ForbiddenError("Forbidden: you do not have access to this order.");
  }
}

function normalizeOrderRow(row: {
  id: string;
  order_number: string;
  user_id: string;
  order_status: string;
  payment_status: string;
  subtotal_centavos: number;
  shipping_fee_centavos: number;
  total_centavos: number;
  currency: string;
  shipping_address_snapshot: Json;
  shipping_courier: string | null;
  tracking_number: string | null;
  customer_notes: string | null;
  reserved_until: string | null;
  paid_at: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}): OrderRecord {
  return {
    ...row,
    order_status: row.order_status as OrderStatus,
    payment_status: row.payment_status as PaymentStatus,
    shipping_address_snapshot:
      row.shipping_address_snapshot as unknown as ShippingAddressInput,
  };
}

/**
 * Re-validates cart items & prices on the server, calculates shipping fee,
 * and creates a pending order with atomic stock reservation inside PostgreSQL.
 */
export async function createPendingOrder(
  userId: string,
  input: CreateOrderInput
): Promise<OrderWithItems> {
  await safeReleaseExpiredReservations();
  const validatedCart = await validateAndHydrateCart(input.items);

  if (!validatedCart.canCheckout || validatedCart.items.length === 0) {
    const firstProblem = validatedCart.items.find((i) => i.status !== "ok");
    throw new Error(
      firstProblem?.message ??
        "Your cart contains unavailable or out-of-stock items."
    );
  }

  if (hasUnacknowledgedPriceChange(validatedCart)) {
    throw new Error(
      "One or more item prices changed. Please review and confirm the updated total before placing your order."
    );
  }

  const shippingFeeCentavos = calculateShippingFeeCentavos(
    input.shippingAddress.province,
    validatedCart.subtotalCentavos
  );

  const orderNumber = generateOrderNumber();
  const adminSupabase = createAdminSupabaseClient();

  const rpcItems = validatedCart.items.map((item) => ({
    variant_id: item.variantId,
    quantity: item.requestedQuantity,
  }));

  const { data: orderId, error: rpcError } = await adminSupabase.rpc(
    "create_order_with_reservation",
    {
      p_user_id: userId,
      p_order_number: orderNumber,
      p_shipping_address: input.shippingAddress as unknown as Json,
      p_shipping_fee_centavos: shippingFeeCentavos,
      p_customer_notes: input.customerNotes ?? "",
      p_items: rpcItems as unknown as Json,
    }
  );

  if (rpcError || !orderId) {
    throw new Error(
      rpcError?.message ?? "Could not reserve inventory for your order."
    );
  }

  const created = await getCustomerOrderById(userId, orderId);
  if (!created) {
    throw new Error("Order created, but failed to retrieve confirmation.");
  }

  return created;
}

export async function listCustomerOrders(
  userId: string
): Promise<OrderSummary[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id, order_number, order_status, payment_status, total_centavos, created_at, tracking_number, shipping_courier"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load orders: ${error.message}`);
  }

  return (data ?? []).map((row) => ({
    ...row,
    order_status: row.order_status as OrderStatus,
    payment_status: row.payment_status as PaymentStatus,
  }));
}

export async function getCustomerOrderById(
  userId: string,
  orderId: string
): Promise<OrderWithItems | null> {
  const supabase = await createServerSupabaseClient();

  const { data: order, error } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load order: ${error.message}`);
  }
  if (!order) {
    return null;
  }

  assertOrderOwnership(order.user_id, userId);

  const { data: items, error: itemsErr } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", order.id)
    .order("created_at", { ascending: true });

  if (itemsErr) {
    throw new Error(`Failed to load order items: ${itemsErr.message}`);
  }

  return {
    ...normalizeOrderRow(order),
    items: (items ?? []) as OrderItem[],
  };
}

export async function listAdminOrders(filters?: {
  view?: AdminOrderViewFilter;
  query?: string;
}): Promise<AdminOrderListRow[]> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("orders")
    .select(
      `
      id,
      order_number,
      order_status,
      payment_status,
      total_centavos,
      created_at,
      tracking_number,
      shipping_courier,
      profiles!inner(email, full_name)
    `
    )
    .order("created_at", { ascending: false })
    .limit(100);

  const view = filters?.view ?? "all";
  if (view === "today") {
    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);
    query = query.gte("created_at", startOfToday.toISOString());
  } else if (view === "pending") {
    query = query.in("order_status", ["pending", "processing", "shipped"]);
  } else if (view === "completed") {
    query = query.eq("order_status", "delivered");
  } else if (view === "cancelled") {
    query = query.eq("order_status", "cancelled");
  } else if (view === "refunded") {
    query = query.in("payment_status", ["refunded", "partially_refunded"]);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load admin orders: ${error.message}`);
  }

  let rows: AdminOrderListRow[] = (data ?? []).map((row) => ({
    id: row.id,
    order_number: row.order_number,
    order_status: row.order_status as OrderStatus,
    payment_status: row.payment_status as PaymentStatus,
    total_centavos: row.total_centavos,
    created_at: row.created_at,
    tracking_number: row.tracking_number,
    shipping_courier: row.shipping_courier,
    customer_email: row.profiles?.email ?? "",
    customer_name: row.profiles?.full_name ?? null,
  }));

  if (filters?.query?.trim()) {
    const q = filters.query.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.order_number.toLowerCase().includes(q) ||
        r.customer_email.toLowerCase().includes(q) ||
        (r.customer_name?.toLowerCase().includes(q) ?? false)
    );
  }

  return rows;
}

export async function getAdminOrderById(
  orderId: string
): Promise<AdminOrderDetail | null> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const { data: order, error } = await supabase
    .from("orders")
    .select(
      `
      *,
      profiles!inner(email, full_name, phone)
    `
    )
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load order: ${error.message}`);
  }
  if (!order) return null;

  const { data: items, error: itemsErr } = await supabase
    .from("order_items")
    .select("*")
    .eq("order_id", order.id)
    .order("created_at", { ascending: true });

  if (itemsErr) {
    throw new Error(`Failed to load order items: ${itemsErr.message}`);
  }

  return {
    ...normalizeOrderRow(order),
    items: (items ?? []) as OrderItem[],
    customer_email: order.profiles?.email ?? "",
    customer_name: order.profiles?.full_name ?? null,
    customer_phone: order.profiles?.phone ?? null,
  };
}

export async function updateOrderStatus(
  orderId: string,
  input: UpdateOrderStatusInput,
  adminUserId: string
): Promise<AdminOrderDetail> {
  await requireAdmin();
  const existing = await getAdminOrderById(orderId);
  if (!existing) {
    throw new Error("Order not found.");
  }

  if (
    !canFulfillOrTransitionOrder(
      existing.order_status,
      existing.payment_status,
      input.orderStatus
    )
  ) {
    throw new Error(
      existing.order_status === "pending" &&
        input.orderStatus === "processing" &&
        existing.payment_status !== "paid"
        ? "Unpaid orders cannot be moved to processing before payment confirmation."
        : `Cannot transition order from "${existing.order_status}" to "${input.orderStatus}".`
    );
  }

  const adminSupabase = createAdminSupabaseClient();

  if (
    input.orderStatus === "cancelled" &&
    existing.order_status === "pending" &&
    existing.payment_status === "unpaid"
  ) {
    await adminSupabase.rpc("release_order_reservation", {
      p_order_id: orderId,
      p_new_payment_status: "unpaid",
      p_reason: "Cancelled by admin before payment",
    });
  } else {
    const patch: TablesUpdate<"orders"> = {
      order_status: input.orderStatus,
      shipping_courier: input.shippingCourier ? input.shippingCourier : null,
      tracking_number: input.trackingNumber ? input.trackingNumber : null,
    };

    if (input.orderStatus === "shipped" && !existing.shipped_at) {
      patch.shipped_at = new Date().toISOString();
    }
    if (input.orderStatus === "delivered" && !existing.delivered_at) {
      patch.delivered_at = new Date().toISOString();
    }
    if (input.orderStatus === "cancelled" && !existing.cancelled_at) {
      patch.cancelled_at = new Date().toISOString();
    }

    const { error: updateErr } = await adminSupabase
      .from("orders")
      .update(patch)
      .eq("id", orderId);

    if (updateErr) {
      throw new Error(`Failed to update order: ${updateErr.message}`);
    }

    if (
      input.orderStatus === "cancelled" &&
      existing.order_status !== "cancelled" &&
      input.restockOnCancel &&
      (existing.payment_status === "paid" ||
        existing.payment_status === "refunded" ||
        existing.payment_status === "partially_refunded")
    ) {
      const { error: restockErr } = await adminSupabase.rpc(
        "restock_cancelled_order_items",
        {
          p_order_id: orderId,
          p_admin_user_id: adminUserId,
          p_reason: `Admin restock on cancelled order ${existing.order_number}`,
        }
      );
      if (restockErr) {
        throw new Error(`Order cancelled, but restock failed: ${restockErr.message}`);
      }
    }
  }

  const updated = await getAdminOrderById(orderId);
  if (!updated) {
    throw new Error("Order updated but could not be reloaded.");
  }
  return updated;
}

export async function cancelUnpaidCustomerOrder(
  userId: string,
  orderId: string
): Promise<boolean> {
  const order = await getCustomerOrderById(userId, orderId);
  if (!order || order.order_status !== "pending" || order.payment_status !== "unpaid") {
    return false;
  }

  const adminSupabase = createAdminSupabaseClient();
  const { data, error } = await adminSupabase.rpc("release_order_reservation", {
    p_order_id: orderId,
    p_new_payment_status: "unpaid",
    p_reason: "Customer cancelled unpaid checkout",
  });

  if (error) {
    throw new Error(`Failed to release reservation: ${error.message}`);
  }
  return Boolean(data);
}
