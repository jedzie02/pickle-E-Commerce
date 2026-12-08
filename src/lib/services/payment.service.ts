import type Stripe from "stripe";
import { getStripeClient } from "@/lib/stripe/client";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { OrderWithItems } from "@/types/domain.types";

const THIRTY_MINUTES_SECONDS = 30 * 60;

export function computeCheckoutExpiryUnixSeconds(
  nowMs: number = Date.now()
): number {
  return Math.floor(nowMs / 1000) + THIRTY_MINUTES_SECONDS;
}

/**
 * Maps server-verified order items and shipping fee into Stripe Checkout line items (PHP centavos).
 */
export function buildStripeLineItems(
  order: OrderWithItems
): Stripe.Checkout.SessionCreateParams.LineItem[] {
  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
    order.items.map((item) => ({
      quantity: item.quantity,
      price_data: {
        currency: "php",
        unit_amount: item.unit_price_centavos,
        product_data: {
          name: item.product_name,
          description: `${item.variant_title} (SKU: ${item.sku})`,
        },
      },
    }));

  if (order.shipping_fee_centavos > 0) {
    lineItems.push({
      quantity: 1,
      price_data: {
        currency: "php",
        unit_amount: order.shipping_fee_centavos,
        product_data: {
          name: "Philippine Shipping Fee",
          description: `Delivery to ${order.shipping_address_snapshot.province}`,
        },
      },
    });
  }

  return lineItems;
}

export async function createCheckoutSession(
  order: OrderWithItems,
  customerEmail: string
): Promise<{ sessionId: string; checkoutUrl: string }> {
  const stripe = getStripeClient();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: customerEmail,
    line_items: buildStripeLineItems(order),
    expires_at: computeCheckoutExpiryUnixSeconds(),
    success_url: `${siteUrl}/checkout/success?orderId=${encodeURIComponent(order.id)}`,
    cancel_url: `${siteUrl}/checkout/cancel?orderId=${encodeURIComponent(order.id)}`,
    metadata: {
      order_id: order.id,
      order_number: order.order_number,
    },
    payment_intent_data: {
      metadata: {
        order_id: order.id,
        order_number: order.order_number,
      },
    },
  });

  if (!session.url) {
    throw new Error("Stripe did not return a checkout redirect URL.");
  }

  const adminSupabase = createAdminSupabaseClient();
  const { error } = await adminSupabase.from("payments").insert({
    order_id: order.id,
    provider: "stripe",
    provider_session_id: session.id,
    amount_centavos: order.total_centavos,
    currency: "PHP",
    status: "pending",
  });

  if (error) {
    throw new Error(`Failed to record payment session: ${error.message}`);
  }

  return {
    sessionId: session.id,
    checkoutUrl: session.url,
  };
}
