import { filterExpiredGcashOrderIds } from "@/lib/admin-order-utils";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ForbiddenError, requireAdmin } from "@/lib/services/auth.service";
import {
  hasUnacknowledgedPriceChange,
  validateAndHydrateCart,
} from "@/lib/services/cart.service";
import { safeReleaseExpiredReservations } from "@/lib/services/inventory.service";
import { getStoreSettings } from "@/lib/services/settings.service";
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
  PaymentMethod,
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
  customer_phone?: string | null;
  subtotal_centavos?: number;
  shipping_fee_centavos?: number;
  shipping_address_snapshot?: ShippingAddressInput;
  items_summary?: string;
  payment_method?: PaymentMethod;
  gcash_reference_number?: string | null;
  gcash_receipt_url?: string | null;
}

export interface AdminOrderDetail extends OrderWithItems {
  customer_email: string;
  customer_name: string | null;
  customer_phone: string | null;
  payment_method?: PaymentMethod;
  gcash_reference_number?: string | null;
  gcash_receipt_url?: string | null;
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

export function generateGuestAccessToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function assertOrderOwnership(
  orderUserId: string | null,
  requesterUserId: string
): void {
  if (!orderUserId || orderUserId !== requesterUserId) {
    throw new ForbiddenError("Forbidden: you do not have access to this order.");
  }
}

export function isMatchingGuestToken(
  storedToken: string | null | undefined,
  providedToken: string | null | undefined
): boolean {
  const a = storedToken?.trim() ?? "";
  const b = providedToken?.trim() ?? "";
  if (a.length < 32 || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function normalizeOrderRow(row: {
  id: string;
  order_number: string;
  user_id: string | null;
  guest_email?: string | null;
  guest_access_token?: string | null;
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
  userId: string | null,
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

  const cleanGuestEmail = input.guestEmail?.trim().toLowerCase() || null;
  if (!userId && !cleanGuestEmail) {
    throw new Error("Please enter a valid email address to check out as a guest.");
  }

  const settings = await getStoreSettings();
  if (input.paymentMethod === "gcash_qr" && !settings.gcash_enabled) {
    throw new Error("GCash QR payment is currently disabled.");
  }

  const shippingFeeCentavos = calculateShippingFeeCentavos(
    input.shippingAddress.province,
    validatedCart.subtotalCentavos,
    {
      metroManilaCentavos: settings.metro_manila_shipping_centavos,
      luzonCentavos: settings.luzon_shipping_centavos,
      visayasCentavos: settings.visayas_shipping_centavos,
      mindanaoRemoteCentavos: settings.mindanao_shipping_centavos,
      freeThresholdCentavos: settings.free_shipping_threshold_centavos,
    }
  );

  const orderNumber = generateOrderNumber();
  const guestAccessToken = userId ? null : generateGuestAccessToken();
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
      p_guest_email: userId ? null : cleanGuestEmail,
      p_guest_access_token: guestAccessToken,
    }
  );

  if (rpcError || !orderId) {
    throw new Error(
      rpcError?.message ?? "Could not reserve inventory for your order."
    );
  }

  if (input.paymentMethod === "gcash_qr") {
    await upsertOrderPaymentRecord(orderId, {
      payment_method: "gcash_qr",
      provider: "gcash_qr",
      payment_method_type: "gcash_qr",
      status: "pending_verification",
    });

    const { error: ordErr } = await adminSupabase
      .from("orders")
      .update({ payment_status: "pending_verification" })
      .eq("id", orderId);

    if (ordErr) {
      throw new Error(`Failed to set GCash order status: ${ordErr.message}`);
    }
  }

  const created = userId
    ? await getCustomerOrderById(userId, orderId)
    : await getGuestOrderByToken(orderId, guestAccessToken!);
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

  const adminSupabase = createAdminSupabaseClient();
  const [{ data: items, error: itemsErr }, { data: paymentRow }] = await Promise.all([
    supabase
      .from("order_items")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true }),
    adminSupabase
      .from("payments")
      .select("payment_method, gcash_reference_number, gcash_receipt_url")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (itemsErr) {
    throw new Error(`Failed to load order items: ${itemsErr.message}`);
  }

  return {
    ...normalizeOrderRow(order),
    items: (items ?? []) as OrderItem[],
    payment_method: (paymentRow?.payment_method as PaymentMethod | undefined) ?? "stripe",
    gcash_reference_number: paymentRow?.gcash_reference_number ?? null,
    gcash_receipt_url: paymentRow?.gcash_receipt_url ?? null,
  };
}

/**
 * Loads a guest order exclusively via service_role after constant-time token verification.
 */
export async function getGuestOrderByToken(
  orderId: string,
  guestToken: string
): Promise<OrderWithItems | null> {
  const cleanToken = guestToken.trim();
  if (cleanToken.length < 32) {
    return null;
  }

  const adminSupabase = createAdminSupabaseClient();
  const { data: order, error } = await adminSupabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .is("user_id", null)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load guest order: ${error.message}`);
  }
  if (!order || !isMatchingGuestToken(order.guest_access_token, cleanToken)) {
    return null;
  }

  const [{ data: items, error: itemsErr }, { data: paymentRow }] = await Promise.all([
    adminSupabase
      .from("order_items")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true }),
    adminSupabase
      .from("payments")
      .select("payment_method, gcash_reference_number, gcash_receipt_url")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (itemsErr) {
    throw new Error(`Failed to load order items: ${itemsErr.message}`);
  }

  return {
    ...normalizeOrderRow(order),
    items: (items ?? []) as OrderItem[],
    payment_method: (paymentRow?.payment_method as PaymentMethod | undefined) ?? "stripe",
    gcash_reference_number: paymentRow?.gcash_reference_number ?? null,
    gcash_receipt_url: paymentRow?.gcash_receipt_url ?? null,
  };
}

/**
 * Looks up a guest order by Order Number + Email (case-insensitive) via service_role.
 * Returns the order ID and its guest_access_token so the caller can redirect to the tokenized view.
 */
export async function findGuestOrderByNumberAndEmail(
  orderNumber: string,
  email: string
): Promise<{ orderId: string; guestAccessToken: string } | null> {
  const cleanNumber = orderNumber.trim().toUpperCase();
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanNumber || !cleanEmail) {
    return null;
  }

  const adminSupabase = createAdminSupabaseClient();
  const { data: order, error } = await adminSupabase
    .from("orders")
    .select("id, guest_email, guest_access_token")
    .eq("order_number", cleanNumber)
    .is("user_id", null)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to look up order: ${error.message}`);
  }

  if (
    !order ||
    !order.guest_access_token ||
    (order.guest_email?.trim().toLowerCase() ?? "") !== cleanEmail
  ) {
    return null;
  }

  return {
    orderId: order.id,
    guestAccessToken: order.guest_access_token,
  };
}

export async function countPendingVerificationOrders(): Promise<number> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();
  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("payment_status", "pending_verification");

  if (error) {
    throw new Error(
      `Failed to count pending verification orders: ${error.message}`
    );
  }
  return count ?? 0;
}

export async function listAdminOrders(filters?: {
  view?: AdminOrderViewFilter;
  paymentStatus?: "pending_verification";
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
      subtotal_centavos,
      shipping_fee_centavos,
      total_centavos,
      shipping_address_snapshot,
      created_at,
      tracking_number,
      shipping_courier,
      guest_email,
      profiles(email, full_name, phone),
      order_items(product_name, variant_title, sku, quantity),
      payments(payment_method, gcash_reference_number, gcash_receipt_url)
    `
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (filters?.paymentStatus === "pending_verification") {
    query = query.eq("payment_status", "pending_verification");
  } else {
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
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Failed to load admin orders: ${error.message}`);
  }

  let rows: AdminOrderListRow[] = (data ?? []).map((row) => {
    const payment = Array.isArray(row.payments) ? row.payments[0] : row.payments;
    const items = Array.isArray(row.order_items) ? row.order_items : [];
    const itemsSummary = items
      .map(
        (i) =>
          `${i.quantity}x ${i.product_name} (${i.variant_title} | SKU: ${i.sku})`
      )
      .join("; ");

    const shippingSnapshot =
      row.shipping_address_snapshot as unknown as ShippingAddressInput;

    return {
      id: row.id,
      order_number: row.order_number,
      order_status: row.order_status as OrderStatus,
      payment_status: row.payment_status as PaymentStatus,
      subtotal_centavos: row.subtotal_centavos,
      shipping_fee_centavos: row.shipping_fee_centavos,
      total_centavos: row.total_centavos,
      shipping_address_snapshot: shippingSnapshot,
      items_summary: itemsSummary,
      created_at: row.created_at,
      tracking_number: row.tracking_number,
      shipping_courier: row.shipping_courier,
      customer_email: row.profiles?.email ?? row.guest_email ?? "",
      customer_name:
        row.profiles?.full_name ?? shippingSnapshot?.recipientName ?? null,
      customer_phone: row.profiles?.phone ?? shippingSnapshot?.phone ?? null,
      payment_method:
        (payment?.payment_method as PaymentMethod | undefined) ?? "stripe",
      gcash_reference_number: payment?.gcash_reference_number ?? null,
      gcash_receipt_url: payment?.gcash_receipt_url ?? null,
    };
  });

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
      profiles(email, full_name, phone)
    `
    )
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to load order: ${error.message}`);
  }
  if (!order) return null;

  const adminSupabase = createAdminSupabaseClient();
  const [{ data: items, error: itemsErr }, { data: paymentRow }] = await Promise.all([
    supabase
      .from("order_items")
      .select("*")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true }),
    adminSupabase
      .from("payments")
      .select("payment_method, gcash_reference_number, gcash_receipt_url")
      .eq("order_id", order.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (itemsErr) {
    throw new Error(`Failed to load order items: ${itemsErr.message}`);
  }

  const normalized = normalizeOrderRow(order);
  return {
    ...normalized,
    items: (items ?? []) as OrderItem[],
    customer_email: order.profiles?.email ?? order.guest_email ?? "",
    customer_name:
      order.profiles?.full_name ??
      normalized.shipping_address_snapshot?.recipientName ??
      null,
    customer_phone:
      order.profiles?.phone ??
      normalized.shipping_address_snapshot?.phone ??
      null,
    payment_method: (paymentRow?.payment_method as PaymentMethod | undefined) ?? "stripe",
    gcash_reference_number: paymentRow?.gcash_reference_number ?? null,
    gcash_receipt_url: paymentRow?.gcash_receipt_url ?? null,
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

export async function cancelUnpaidGuestOrder(
  orderId: string,
  guestToken: string
): Promise<boolean> {
  const order = await getGuestOrderByToken(orderId, guestToken);
  if (!order || order.order_status !== "pending" || order.payment_status !== "unpaid") {
    return false;
  }

  const adminSupabase = createAdminSupabaseClient();
  const { data, error } = await adminSupabase.rpc("release_order_reservation", {
    p_order_id: orderId,
    p_new_payment_status: "unpaid",
    p_reason: "Guest customer cancelled unpaid checkout",
  });

  if (error) {
    throw new Error(`Failed to release reservation: ${error.message}`);
  }
  return Boolean(data);
}

async function upsertOrderPaymentRecord(
  orderId: string,
  values: TablesUpdate<"payments">
): Promise<void> {
  const adminSupabase = createAdminSupabaseClient();
  const { data: existing, error: fetchErr } = await adminSupabase
    .from("payments")
    .select("id")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fetchErr) {
    throw new Error(`Failed to inspect payment record: ${fetchErr.message}`);
  }

  if (existing) {
    const { error: updErr } = await adminSupabase
      .from("payments")
      .update(values)
      .eq("id", existing.id);

    if (updErr) {
      throw new Error(`Failed to update payment record: ${updErr.message}`);
    }
    return;
  }

  const { data: orderRow, error: orderErr } = await adminSupabase
    .from("orders")
    .select("total_centavos, currency")
    .eq("id", orderId)
    .single();

  if (orderErr || !orderRow) {
    throw new Error(
      orderErr?.message ?? "Order not found when creating payment record."
    );
  }

  const { error: insErr } = await adminSupabase.from("payments").insert({
    order_id: orderId,
    amount_centavos: orderRow.total_centavos,
    currency: orderRow.currency,
    provider: values.provider ?? "gcash_qr",
    payment_method: values.payment_method ?? "gcash_qr",
    payment_method_type: values.payment_method_type ?? "gcash_qr",
    status: values.status ?? "pending_verification",
    gcash_reference_number: values.gcash_reference_number ?? null,
    gcash_receipt_url: values.gcash_receipt_url ?? null,
  });

  if (insErr) {
    throw new Error(`Failed to create payment record: ${insErr.message}`);
  }
}

export async function markOrderAsGcashQr(orderId: string): Promise<void> {
  await upsertOrderPaymentRecord(orderId, {
    payment_method: "gcash_qr",
    provider: "gcash_qr",
    payment_method_type: "gcash_qr",
    status: "pending_verification",
  });
}

export async function submitGcashPaymentProof(params: {
  userId?: string | null;
  guestToken?: string | null;
  orderId: string;
  referenceNumber: string;
  receiptUrl?: string | null;
}): Promise<void> {
  const order = params.userId
    ? await getCustomerOrderById(params.userId, params.orderId)
    : params.guestToken
      ? await getGuestOrderByToken(params.orderId, params.guestToken)
      : null;
  if (!order) {
    throw new Error("Order not found.");
  }
  if (
    order.order_status === "cancelled" ||
    (order.payment_status !== "unpaid" &&
      order.payment_status !== "pending_verification" &&
      order.payment_status !== "failed")
  ) {
    throw new Error("This order is no longer awaiting GCash payment.");
  }

  const paymentUpdate: TablesUpdate<"payments"> = {
    payment_method: "gcash_qr",
    provider: "gcash_qr",
    payment_method_type: "gcash_qr",
    status: "pending_verification",
    gcash_reference_number: params.referenceNumber,
  };
  if (params.receiptUrl) {
    paymentUpdate.gcash_receipt_url = params.receiptUrl;
  }

  await upsertOrderPaymentRecord(params.orderId, paymentUpdate);

  const adminSupabase = createAdminSupabaseClient();
  const { error: ordErr } = await adminSupabase
    .from("orders")
    .update({ payment_status: "pending_verification" })
    .eq("id", params.orderId);

  if (ordErr) {
    throw new Error(`Failed to update order status: ${ordErr.message}`);
  }
}

export async function verifyGcashOrderPayment(
  orderId: string,
  adminUserId: string
): Promise<boolean> {
  const adminSupabase = createAdminSupabaseClient();
  const { data, error } = await adminSupabase.rpc("confirm_order_payment", {
    p_order_id: orderId,
    p_webhook_event_id: `gcash-verify-${orderId}-${adminUserId}`,
    p_payment_intent_id: undefined,
    p_payment_method_type: "gcash_qr",
  });

  if (error) {
    throw new Error(`Failed to verify GCash payment: ${error.message}`);
  }
  if (!data) {
    throw new Error(
      "Order could not be verified (it may already be paid or cancelled)."
    );
  }
  return true;
}

export async function rejectGcashOrderPayment(
  orderId: string,
  reason = "GCash payment rejected by admin"
): Promise<boolean> {
  const adminSupabase = createAdminSupabaseClient();
  const { data, error } = await adminSupabase.rpc("release_order_reservation", {
    p_order_id: orderId,
    p_new_payment_status: "failed",
    p_reason: reason,
  });

  if (error) {
    throw new Error(`Failed to reject GCash payment: ${error.message}`);
  }
  if (!data) {
    throw new Error(
      "Order reservation could not be cancelled (it may already be processed)."
    );
  }
  return true;
}

export async function findExpiredGcashOrderIds(
  nowMs: number = Date.now()
): Promise<string[]> {
  const adminSupabase = createAdminSupabaseClient();
  const { data, error } = await adminSupabase
    .from("orders")
    .select(
      `
      id,
      order_status,
      payment_status,
      created_at,
      payments(payment_method)
    `
    )
    .eq("order_status", "pending")
    .eq("payment_status", "pending_verification");

  if (error) {
    throw new Error(`Failed to check expired GCash orders: ${error.message}`);
  }

  return filterExpiredGcashOrderIds(
    (data ?? []).map((row) => {
      const payment = Array.isArray(row.payments)
        ? row.payments[0]
        : row.payments;
      return {
        id: row.id,
        order_status: row.order_status as OrderStatus,
        payment_status: row.payment_status as PaymentStatus,
        payment_method:
          (payment?.payment_method as PaymentMethod | undefined) ?? "gcash_qr",
        created_at: row.created_at,
      };
    }),
    nowMs
  );
}

export async function releaseExpiredGcashReservations(
  explicitOrderIds?: ReadonlyArray<string>
): Promise<{ releasedCount: number; failedCount: number }> {
  const orderIds = explicitOrderIds ?? (await findExpiredGcashOrderIds());
  if (orderIds.length === 0) {
    return { releasedCount: 0, failedCount: 0 };
  }

  const adminSupabase = createAdminSupabaseClient();
  let releasedCount = 0;
  let failedCount = 0;

  for (const orderId of orderIds) {
    try {
      const { data, error } = await adminSupabase.rpc(
        "release_order_reservation",
        {
          p_order_id: orderId,
          p_new_payment_status: "expired",
          p_reason: "GCash reservation expired (>24h)",
        }
      );

      if (error || !data) {
        failedCount += 1;
      } else {
        releasedCount += 1;
      }
    } catch {
      failedCount += 1;
    }
  }

  return { releasedCount, failedCount };
}
