import type Stripe from "stripe";
import { getStripeClient } from "@/lib/stripe/client";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import type { OrderWithItems } from "@/types/domain.types";

const THIRTY_MINUTES_SECONDS = 30 * 60;

export function normalizePaymentIntentId(raw?: string | null): string | null {
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}

export function applyRefundTransition(
  currentStatus: string,
  incomingRefundStatus: "refunded" | "partially_refunded",
  processedEventIds: string[],
  eventId: string
): { shouldApply: boolean; nextStatus: string } {
  if (processedEventIds.includes(eventId)) {
    return { shouldApply: false, nextStatus: currentStatus };
  }
  if (
    currentStatus === "refunded" &&
    incomingRefundStatus === "partially_refunded"
  ) {
    return { shouldApply: false, nextStatus: currentStatus };
  }
  return { shouldApply: true, nextStatus: incomingRefundStatus };
}

export class WebhookSignatureError extends Error {
  constructor(message = "Invalid Stripe webhook signature") {
    super(message);
    this.name = "WebhookSignatureError";
  }
}

export interface WebhookDbDeps {
  confirmPayment: (
    orderId: string,
    eventId: string,
    paymentIntentId: string | null,
    paymentMethodType?: string
  ) => Promise<boolean>;
  releaseReservation: (
    orderId: string,
    newPaymentStatus: "expired" | "failed",
    reason: string
  ) => Promise<boolean>;
  markRefund: (
    paymentIntentId: string,
    eventId: string,
    refundStatus: "refunded" | "partially_refunded"
  ) => Promise<boolean>;
}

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

export function resolveSiteUrl(
  env: Record<string, string | undefined> = process.env
): string {
  const raw = env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (env.NODE_ENV === "production") {
    if (!raw || /\b(localhost|127\.0\.0\.1)\b/i.test(raw)) {
      throw new Error(
        "Missing or invalid NEXT_PUBLIC_SITE_URL in production environment."
      );
    }
    return raw;
  }
  return raw || "http://localhost:3000";
}

export async function createCheckoutSession(
  order: OrderWithItems,
  customerEmail: string
): Promise<{ sessionId: string; checkoutUrl: string }> {
  const stripe = getStripeClient();
  const siteUrl = resolveSiteUrl();

  const guestTokenSuffix = order.guest_access_token
    ? `&token=${encodeURIComponent(order.guest_access_token)}`
    : "";

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: customerEmail,
    line_items: buildStripeLineItems(order),
    expires_at: computeCheckoutExpiryUnixSeconds(),
    success_url: `${siteUrl}/checkout/success?orderId=${encodeURIComponent(order.id)}${guestTokenSuffix}`,
    cancel_url: `${siteUrl}/checkout/cancel?orderId=${encodeURIComponent(order.id)}${guestTokenSuffix}`,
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

function defaultWebhookDeps(): WebhookDbDeps {
  const adminSupabase = createAdminSupabaseClient();

  return {
    async confirmPayment(orderId, eventId, paymentIntentId, paymentMethodType) {
      const cleanPi = normalizePaymentIntentId(paymentIntentId);
      const { data, error } = await adminSupabase.rpc("confirm_order_payment", {
        p_order_id: orderId,
        p_webhook_event_id: eventId,
        p_payment_intent_id: cleanPi ?? undefined,
        p_payment_method_type: paymentMethodType,
      });
      if (error) {
        throw new Error(`confirm_order_payment failed: ${error.message}`);
      }
      return Boolean(data);
    },

    async releaseReservation(orderId, newPaymentStatus, reason) {
      const { data, error } = await adminSupabase.rpc(
        "release_order_reservation",
        {
          p_order_id: orderId,
          p_new_payment_status: newPaymentStatus,
          p_reason: reason,
        }
      );
      if (error) {
        throw new Error(`release_order_reservation failed: ${error.message}`);
      }
      return Boolean(data);
    },

    async markRefund(paymentIntentId, eventId, refundStatus) {
      const { data: existing, error: selectErr } = await adminSupabase
        .from("payments")
        .select("id, order_id, status, last_webhook_event_id, processed_event_ids")
        .eq("provider_payment_intent_id", paymentIntentId)
        .maybeSingle();

      if (selectErr) {
        throw new Error(`Failed to load payment for refund: ${selectErr.message}`);
      }

      if (!existing || existing.last_webhook_event_id === eventId) {
        return false;
      }

      const processed = existing.processed_event_ids ?? [];
      const transition = applyRefundTransition(
        existing.status,
        refundStatus,
        processed,
        eventId
      );
      if (!transition.shouldApply) {
        return false;
      }

      const nextProcessed = [...processed, eventId];

      const { error: payErr } = await adminSupabase
        .from("payments")
        .update({
          status: transition.nextStatus,
          last_webhook_event_id: eventId,
          processed_event_ids: nextProcessed,
        })
        .eq("id", existing.id);

      if (payErr) throw new Error(payErr.message);

      const { error: ordErr } = await adminSupabase
        .from("orders")
        .update({ payment_status: transition.nextStatus })
        .eq("id", existing.order_id);

      if (ordErr) throw new Error(ordErr.message);

      return true;
    },
  };
}

export function verifyStripeWebhookEvent(
  rawBody: string,
  signature: string
): Stripe.Event {
  if (!signature) {
    throw new WebhookSignatureError("Missing Stripe-Signature header.");
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret || webhookSecret === "whsec_your_webhook_secret") {
    throw new Error("Missing STRIPE_WEBHOOK_SECRET in environment variables.");
  }

  const stripe = getStripeClient();
  try {
    return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    throw new WebhookSignatureError(
      err instanceof Error ? err.message : "Invalid Stripe webhook signature."
    );
  }
}

export async function processStripeEvent(
  event: Stripe.Event,
  deps: WebhookDbDeps = defaultWebhookDeps()
): Promise<{ received: boolean; eventId: string; duplicate: boolean }> {
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (
        event.type === "checkout.session.completed" &&
        session.payment_status !== "paid"
      ) {
        return { received: true, eventId: event.id, duplicate: false };
      }

      const orderId = session.metadata?.order_id;
      if (!orderId) {
        return { received: true, eventId: event.id, duplicate: false };
      }

      const paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.payment_intent?.id ?? null;

      const applied = await deps.confirmPayment(
        orderId,
        event.id,
        paymentIntentId,
        session.payment_method_types?.[0]
      );
      return { received: true, eventId: event.id, duplicate: !applied };
    }

    case "checkout.session.async_payment_failed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.order_id;
      if (orderId) {
        await deps.releaseReservation(
          orderId,
          "failed",
          "Stripe async payment failed"
        );
      }
      return { received: true, eventId: event.id, duplicate: false };
    }

    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.order_id;
      if (orderId) {
        await deps.releaseReservation(
          orderId,
          "expired",
          "Stripe checkout session expired"
        );
      }
      return { received: true, eventId: event.id, duplicate: false };
    }

    case "payment_intent.payment_failed": {
      const pi = event.data.object as Stripe.PaymentIntent;
      const orderId = pi.metadata?.order_id;
      if (orderId) {
        await deps.releaseReservation(
          orderId,
          "failed",
          pi.last_payment_error?.message ?? "Stripe payment failed"
        );
      }
      return { received: true, eventId: event.id, duplicate: false };
    }

    case "charge.refunded": {
      const charge = event.data.object as Stripe.Charge;
      const piId =
        typeof charge.payment_intent === "string"
          ? charge.payment_intent
          : charge.payment_intent?.id;

      if (piId) {
        const refundStatus =
          charge.amount_refunded >= charge.amount
            ? "refunded"
            : "partially_refunded";
        const applied = await deps.markRefund(piId, event.id, refundStatus);
        return { received: true, eventId: event.id, duplicate: !applied };
      }
      return { received: true, eventId: event.id, duplicate: false };
    }

    default:
      return { received: true, eventId: event.id, duplicate: false };
  }
}

export async function handleStripeWebhookEvent(
  rawBody: string,
  signature: string
): Promise<{ received: boolean; eventId: string; duplicate: boolean }> {
  const event = verifyStripeWebhookEvent(rawBody, signature);
  return processStripeEvent(event);
}
