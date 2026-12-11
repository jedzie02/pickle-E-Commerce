import { describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import { POST as stripeWebhookPost } from "@/app/api/webhooks/stripe/route";
import {
  applyRefundTransition,
  normalizePaymentIntentId,
  processStripeEvent,
} from "@/lib/services/payment.service";

describe("POST /api/webhooks/stripe signature enforcement", () => {
  it("returns HTTP 400 when Stripe-Signature header is missing or invalid", async () => {
    const req = new Request("http://localhost:3000/api/webhooks/stripe", {
      method: "POST",
      body: JSON.stringify({ id: "evt_fake", type: "checkout.session.completed" }),
    });

    const res = await stripeWebhookPost(req);
    expect(res.status).toBe(400);
  });
});

describe("Stripe webhook idempotency & refund invariants", () => {
  it("passes null (never empty string) when payment_intent is absent", async () => {
    expect(normalizePaymentIntentId(null)).toBeNull();
    expect(normalizePaymentIntentId("")).toBeNull();
    expect(normalizePaymentIntentId("pi_123")).toBe("pi_123");

    const confirmPayment = vi.fn().mockResolvedValue(true);
    const event = {
      id: "evt_no_pi",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_no_pi",
          payment_status: "paid",
          payment_intent: null,
          payment_method_types: ["card"],
          metadata: { order_id: "order-99" },
        },
      },
    } as unknown as Stripe.Event;

    await processStripeEvent(event, {
      confirmPayment,
      releaseReservation: vi.fn(),
      markRefund: vi.fn(),
    });

    expect(confirmPayment).toHaveBeenCalledWith(
      "order-99",
      "evt_no_pi",
      null,
      "card"
    );
  });

  it("never downgrades a full refund back to partially_refunded on out-of-order replay", () => {
    expect(
      applyRefundTransition("refunded", "partially_refunded", ["evt_1"], "evt_0")
    ).toEqual({ shouldApply: false, nextStatus: "refunded" });

    expect(
      applyRefundTransition("paid", "refunded", ["evt_1"], "evt_1")
    ).toEqual({ shouldApply: false, nextStatus: "paid" });

    expect(
      applyRefundTransition("paid", "partially_refunded", ["evt_1"], "evt_2")
    ).toEqual({ shouldApply: true, nextStatus: "partially_refunded" });
  });
});
