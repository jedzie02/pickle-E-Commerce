import { describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";
import {
  processStripeEvent,
  verifyStripeWebhookEvent,
  WebhookSignatureError,
} from "@/lib/services/payment.service";

describe("verifyStripeWebhookEvent", () => {
  it("throws WebhookSignatureError when signature header is missing", () => {
    expect(() => verifyStripeWebhookEvent("{}", "")).toThrow(
      WebhookSignatureError
    );
  });
});

describe("processStripeEvent", () => {
  it("confirms payment once on checkout.session.completed and detects duplicates", async () => {
    const confirmPayment = vi
      .fn()
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);
    const releaseReservation = vi.fn();
    const markRefund = vi.fn();

    const event = {
      id: "evt_complete_1",
      type: "checkout.session.completed",
      data: {
        object: {
          id: "cs_test_1",
          payment_intent: "pi_test_1",
          payment_method_types: ["card"],
          metadata: { order_id: "order-1" },
        },
      },
    } as unknown as Stripe.Event;

    const first = await processStripeEvent(event, {
      confirmPayment,
      releaseReservation,
      markRefund,
    });
    expect(first).toEqual({
      received: true,
      eventId: "evt_complete_1",
      duplicate: false,
    });
    expect(confirmPayment).toHaveBeenCalledTimes(1);

    const replay = await processStripeEvent(event, {
      confirmPayment,
      releaseReservation,
      markRefund,
    });
    expect(replay).toEqual({
      received: true,
      eventId: "evt_complete_1",
      duplicate: true,
    });
  });

  it("releases reservation on checkout.session.expired", async () => {
    const confirmPayment = vi.fn();
    const releaseReservation = vi.fn().mockResolvedValue(true);
    const markRefund = vi.fn();

    const event = {
      id: "evt_exp_1",
      type: "checkout.session.expired",
      data: {
        object: {
          id: "cs_test_2",
          metadata: { order_id: "order-2" },
        },
      },
    } as unknown as Stripe.Event;

    await processStripeEvent(event, {
      confirmPayment,
      releaseReservation,
      markRefund,
    });

    expect(releaseReservation).toHaveBeenCalledWith(
      "order-2",
      "expired",
      "Stripe checkout session expired"
    );
  });

  it("marks full or partial refunds on charge.refunded", async () => {
    const confirmPayment = vi.fn();
    const releaseReservation = vi.fn();
    const markRefund = vi.fn().mockResolvedValue(true);

    const event = {
      id: "evt_ref_1",
      type: "charge.refunded",
      data: {
        object: {
          payment_intent: "pi_test_9",
          amount: 50000,
          amount_refunded: 50000,
        },
      },
    } as unknown as Stripe.Event;

    await processStripeEvent(event, {
      confirmPayment,
      releaseReservation,
      markRefund,
    });

    expect(markRefund).toHaveBeenCalledWith("pi_test_9", "evt_ref_1", "refunded");
  });
});
