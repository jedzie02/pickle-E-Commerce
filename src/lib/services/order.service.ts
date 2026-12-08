import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ForbiddenError } from "@/lib/services/auth.service";
import { validateAndHydrateCart } from "@/lib/services/cart.service";
import { calculateShippingFeeCentavos } from "@/lib/services/shipping.service";
import type { Json } from "@/types/database.types";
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
  const validatedCart = await validateAndHydrateCart(input.items);

  if (!validatedCart.canCheckout || validatedCart.items.length === 0) {
    const firstProblem = validatedCart.items.find((i) => i.status !== "ok");
    throw new Error(
      firstProblem?.message ??
        "Your cart contains unavailable or out-of-stock items."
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
