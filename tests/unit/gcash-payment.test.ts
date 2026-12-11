import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  checkoutSubmitSchema,
  gcashSubmissionSchema,
} from "@/lib/validators/checkout.validator";

const {
  rpcMock,
  paymentsSelectExistingMock,
  paymentsSelectAdminMock,
  paymentsInsertMock,
  paymentsUpdateMock,
  paymentsUpdateEqMock,
  ordersSelectRowMock,
  ordersUpdateMock,
  ordersUpdateEqMock,
  serverFromMock,
} = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  paymentsSelectExistingMock: vi.fn(),
  paymentsSelectAdminMock: vi.fn(),
  paymentsInsertMock: vi.fn(),
  paymentsUpdateMock: vi.fn(),
  paymentsUpdateEqMock: vi.fn(),
  ordersSelectRowMock: vi.fn(),
  ordersUpdateMock: vi.fn(),
  ordersUpdateEqMock: vi.fn(),
  serverFromMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    rpc: rpcMock,
    from: (table: string) => {
      if (table === "payments") {
        return {
          select: (cols?: string) => ({
            eq: () => ({
              order: () => ({
                limit: () => ({
                  maybeSingle:
                    cols === "id"
                      ? paymentsSelectExistingMock
                      : paymentsSelectAdminMock,
                }),
              }),
            }),
          }),
          insert: paymentsInsertMock,
          update: (payload: unknown) => {
            paymentsUpdateMock(payload);
            return { eq: paymentsUpdateEqMock };
          },
        };
      }
      if (table === "orders") {
        return {
          select: () => ({
            eq: () => ({
              single: ordersSelectRowMock,
            }),
          }),
          update: (payload: unknown) => {
            ordersUpdateMock(payload);
            return { eq: ordersUpdateEqMock };
          },
        };
      }
      throw new Error(`Unexpected admin table: ${table}`);
    },
  }),
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: async () => ({
    from: serverFromMock,
  }),
}));

import {
  markOrderAsGcashQr,
  rejectGcashOrderPayment,
  submitGcashPaymentProof,
  verifyGcashOrderPayment,
} from "@/lib/services/order.service";

const VALID_UUID = "550e8400-e29b-41d4-a716-446655440000";

describe("GCash validation", () => {
  it("accepts a valid 13-digit GCash reference number and rejects invalid ones", () => {
    expect(
      gcashSubmissionSchema.safeParse({
        orderId: VALID_UUID,
        referenceNumber: "0012345678901",
      }).success
    ).toBe(true);

    expect(
      gcashSubmissionSchema.safeParse({
        orderId: VALID_UUID,
        referenceNumber: "123456789012", // 12 digits
      }).success
    ).toBe(false);

    expect(
      gcashSubmissionSchema.safeParse({
        orderId: VALID_UUID,
        referenceNumber: "001234567890A", // non-numeric
      }).success
    ).toBe(false);
  });

  it("defaults checkout paymentMethod to stripe and accepts gcash_qr", () => {
    const base = {
      items: [{ variantId: VALID_UUID, quantity: 1 }],
      shippingAddress: {
        recipientName: "Juan Dela Cruz",
        phone: "09171234567",
        streetLine1: "123 High St",
        barangay: "Fort Bonifacio",
        city: "Taguig",
        province: "Metro Manila",
        postalCode: "1634",
      },
    };

    const stripeRes = checkoutSubmitSchema.parse(base);
    expect(stripeRes.paymentMethod).toBe("stripe");

    const gcashRes = checkoutSubmitSchema.parse({
      ...base,
      paymentMethod: "gcash_qr",
    });
    expect(gcashRes.paymentMethod).toBe("gcash_qr");
  });
});

describe("GCash order submission and admin verification", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    paymentsSelectExistingMock.mockResolvedValue({
      data: { id: "pay-1" },
      error: null,
    });
    paymentsSelectAdminMock.mockResolvedValue({
      data: {
        payment_method: "gcash_qr",
        gcash_reference_number: "0012345678901",
        gcash_receipt_url: null,
      },
      error: null,
    });
    paymentsInsertMock.mockResolvedValue({ error: null });
    paymentsUpdateEqMock.mockResolvedValue({ error: null });
    ordersSelectRowMock.mockResolvedValue({
      data: { total_centavos: 115000, currency: "PHP" },
      error: null,
    });
    ordersUpdateEqMock.mockResolvedValue({ error: null });
  });

  it("submits GCash reference and receipt URL and marks order pending_verification", async () => {
    serverFromMock.mockImplementation((table: string) => {
      if (table === "orders") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: VALID_UUID,
                  order_number: "PB-20261210-ABC123",
                  user_id: "user-1",
                  order_status: "pending",
                  payment_status: "unpaid",
                  subtotal_centavos: 100000,
                  shipping_fee_centavos: 15000,
                  total_centavos: 115000,
                  currency: "PHP",
                  shipping_address_snapshot: {},
                  shipping_courier: null,
                  tracking_number: null,
                  customer_notes: null,
                  reserved_until: null,
                  paid_at: null,
                  shipped_at: null,
                  delivered_at: null,
                  cancelled_at: null,
                  created_at: "2026-12-10T00:00:00Z",
                  updated_at: "2026-12-10T00:00:00Z",
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "order_items") {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: [], error: null }),
            }),
          }),
        };
      }
      throw new Error(`Unexpected server table: ${table}`);
    });

    await submitGcashPaymentProof({
      userId: "user-1",
      orderId: VALID_UUID,
      referenceNumber: "0012345678901",
      receiptUrl: "https://example.com/receipt.png",
    });

    expect(paymentsUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        payment_method: "gcash_qr",
        provider: "gcash_qr",
        status: "pending_verification",
        gcash_reference_number: "0012345678901",
        gcash_receipt_url: "https://example.com/receipt.png",
      })
    );
    expect(paymentsUpdateEqMock).toHaveBeenCalledWith("id", "pay-1");
    expect(ordersUpdateMock).toHaveBeenCalledWith({
      payment_status: "pending_verification",
    });
    expect(ordersUpdateEqMock).toHaveBeenCalledWith("id", VALID_UUID);
  });

  it("inserts a payments row with payment_method gcash_qr when no row exists yet", async () => {
    paymentsSelectExistingMock.mockResolvedValueOnce({ data: null, error: null });
    await markOrderAsGcashQr(VALID_UUID);
    expect(paymentsInsertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        order_id: VALID_UUID,
        amount_centavos: 115000,
        currency: "PHP",
        payment_method: "gcash_qr",
        provider: "gcash_qr",
        payment_method_type: "gcash_qr",
        status: "pending_verification",
      })
    );
  });

  it("calls confirm_order_payment RPC when verifying a GCash order", async () => {
    rpcMock.mockResolvedValue({ data: true, error: null });

    const ok = await verifyGcashOrderPayment(VALID_UUID, "admin-1");
    expect(ok).toBe(true);
    expect(rpcMock).toHaveBeenCalledWith("confirm_order_payment", {
      p_order_id: VALID_UUID,
      p_webhook_event_id: `gcash-verify-${VALID_UUID}-admin-1`,
      p_payment_intent_id: undefined,
      p_payment_method_type: "gcash_qr",
    });
  });

  it("calls release_order_reservation RPC when rejecting a GCash order", async () => {
    rpcMock.mockResolvedValue({ data: true, error: null });

    const ok = await rejectGcashOrderPayment(VALID_UUID);
    expect(ok).toBe(true);
    expect(rpcMock).toHaveBeenCalledWith("release_order_reservation", {
      p_order_id: VALID_UUID,
      p_new_payment_status: "failed",
      p_reason: "GCash payment rejected by admin",
    });
  });

  it("enforces order ownership and allows GCash resubmission when payment_status is failed", async () => {
    serverFromMock.mockImplementation((table: string) => {
      if (table === "orders") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: async () => ({
                data: {
                  id: VALID_UUID,
                  order_number: "PB-20261210-ABC123",
                  user_id: "user-1",
                  order_status: "pending",
                  payment_status: "failed",
                  subtotal_centavos: 100000,
                  shipping_fee_centavos: 15000,
                  total_centavos: 115000,
                  currency: "PHP",
                  shipping_address_snapshot: {},
                  shipping_courier: null,
                  tracking_number: null,
                  customer_notes: null,
                  reserved_until: null,
                  paid_at: null,
                  shipped_at: null,
                  delivered_at: null,
                  cancelled_at: null,
                  created_at: "2026-12-10T00:00:00Z",
                  updated_at: "2026-12-10T00:00:00Z",
                },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === "order_items") {
        return {
          select: () => ({
            eq: () => ({
              order: async () => ({ data: [], error: null }),
            }),
          }),
        };
      }
      throw new Error(`Unexpected server table: ${table}`);
    });

    await expect(
      submitGcashPaymentProof({
        userId: "other-user",
        orderId: VALID_UUID,
        referenceNumber: "0012345678909",
      })
    ).rejects.toThrow(/Forbidden/);

    await submitGcashPaymentProof({
      userId: "user-1",
      orderId: VALID_UUID,
      referenceNumber: "0012345678909",
    });

    expect(paymentsUpdateMock).toHaveBeenCalledWith(
      expect.objectContaining({
        payment_method: "gcash_qr",
        status: "pending_verification",
        gcash_reference_number: "0012345678909",
      })
    );
    expect(ordersUpdateMock).toHaveBeenCalledWith({
      payment_status: "pending_verification",
    });
  });
});
