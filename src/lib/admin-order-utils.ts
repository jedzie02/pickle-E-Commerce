import type {
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingAddressInput,
} from "@/types/domain.types";

export const GCASH_RESERVATION_EXPIRY_MS = 24 * 60 * 60 * 1000;

export function formatOrderWaybill(order: {
  order_number: string;
  payment_status: PaymentStatus;
  shipping_address_snapshot: ShippingAddressInput;
  items: ReadonlyArray<
    Pick<OrderItem, "quantity" | "product_name" | "variant_title" | "sku">
  >;
}): string {
  const addr = order.shipping_address_snapshot;
  const paymentLabel = order.payment_status === "paid" ? "PAID" : "PENDING";
  const street = addr.streetLine2
    ? `${addr.streetLine1}, ${addr.streetLine2}`
    : addr.streetLine1;
  const fullAddress = `${street}, Brgy. ${addr.barangay}, ${addr.city}, ${addr.province} ${addr.postalCode}`;

  const itemLines = order.items.map(
    (item) =>
      `- ${item.quantity}x ${item.product_name} (${item.variant_title} | SKU: ${item.sku})`
  );

  return [
    `Order: ${order.order_number} (${paymentLabel})`,
    `Recipient: ${addr.recipientName}`,
    `Mobile: ${addr.phone}`,
    `Address: ${fullAddress}`,
    "Items:",
    ...itemLines,
  ].join("\n");
}

export function isExpiredGcashReservation(
  order: {
    order_status: OrderStatus;
    payment_status: PaymentStatus;
    payment_method?: PaymentMethod;
    created_at: string;
  },
  nowMs: number = Date.now()
): boolean {
  if (
    order.payment_method !== "gcash_qr" ||
    order.payment_status !== "pending_verification" ||
    order.order_status !== "pending"
  ) {
    return false;
  }

  const createdMs = Date.parse(order.created_at);
  if (!Number.isFinite(createdMs)) {
    return false;
  }

  return nowMs - createdMs > GCASH_RESERVATION_EXPIRY_MS;
}

export function filterExpiredGcashOrderIds(
  orders: ReadonlyArray<{
    id: string;
    order_status: OrderStatus;
    payment_status: PaymentStatus;
    payment_method?: PaymentMethod;
    created_at: string;
  }>,
  nowMs: number = Date.now()
): string[] {
  return orders
    .filter((ord) => isExpiredGcashReservation(ord, nowMs))
    .map((ord) => ord.id);
}
