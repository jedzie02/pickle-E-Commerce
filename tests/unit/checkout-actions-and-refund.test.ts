import { describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

const mockRedirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`);
});

vi.mock("next/navigation", () => ({
  redirect: (url: string) => mockRedirect(url),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/services/auth.service", () => ({
  requireCustomer: vi.fn().mockResolvedValue({
    userId: "user-1",
    email: "buyer@example.com",
  }),
}));

const mockCancelUnpaidCustomerOrder = vi.fn();
vi.mock("@/lib/services/order.service", () => ({
  cancelUnpaidCustomerOrder: (...args: unknown[]) =>
    mockCancelUnpaidCustomerOrder(...args),
  createPendingOrder: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: vi.fn().mockResolvedValue({
            data: null,
            error: { message: "connection timeout" },
          }),
        }),
      }),
    }),
  }),
}));

import { cancelPendingOrderAction } from "@/app/actions/checkout.actions";
import { processStripeEvent } from "@/lib/services/payment.service";

describe("cancelPendingOrderAction", () => {
  it("redirects back to cancel page with error message when cancellation fails", async () => {
    mockCancelUnpaidCustomerOrder.mockRejectedValueOnce(
      new Error("Order is already paid.")
    );

    const formData = new FormData();
    formData.set("orderId", "ord-123");

    await expect(cancelPendingOrderAction(formData)).rejects.toThrow(
      "NEXT_REDIRECT:/checkout/cancel?orderId=ord-123&error=Order%20is%20already%20paid."
    );
  });
});

describe("markRefund DB error handling", () => {
  it("throws when initial payments select query fails so Stripe retries", async () => {
    const event = {
      id: "evt_ref_err_1",
      type: "charge.refunded",
      data: {
        object: {
          payment_intent: "pi_err_1",
          amount: 10000,
          amount_refunded: 10000,
        },
      },
    } as unknown as Stripe.Event;

    await expect(processStripeEvent(event)).rejects.toThrow(
      "Failed to load payment for refund: connection timeout"
    );
  });
});
