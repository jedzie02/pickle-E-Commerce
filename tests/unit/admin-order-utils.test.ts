import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  GCASH_RESERVATION_EXPIRY_MS,
  filterExpiredGcashOrderIds,
  formatOrderWaybill,
} from "@/lib/admin-order-utils";

const { rpcMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminSupabaseClient: () => ({
    rpc: rpcMock,
  }),
}));

import { releaseExpiredGcashReservations } from "@/lib/services/order.service";

describe("formatOrderWaybill", () => {
  it("formats order number, payment label, recipient, address, and SKUs cleanly", () => {
    const text = formatOrderWaybill({
      order_number: "PB-20261210-123456",
      payment_status: "paid",
      shipping_address_snapshot: {
        recipientName: "Marco Santos",
        phone: "09171234567",
        streetLine1: "28th St, High Street South",
        streetLine2: "Unit 12B",
        barangay: "Fort Bonifacio",
        city: "Taguig",
        province: "Metro Manila",
        postalCode: "1634",
      },
      items: [
        {
          quantity: 2,
          product_name: "Aero Carbon 16mm",
          variant_title: '4.25" Standard',
          sku: "DS-AERO-425",
        },
      ],
    });

    expect(text).toContain("Order: PB-20261210-123456 (PAID)");
    expect(text).toContain("Recipient: Marco Santos");
    expect(text).toContain("Mobile: 09171234567");
    expect(text).toContain(
      "Address: 28th St, High Street South, Unit 12B, Brgy. Fort Bonifacio, Taguig, Metro Manila 1634"
    );
    expect(text).toContain(
      '- 2x Aero Carbon 16mm (4.25" Standard | SKU: DS-AERO-425)'
    );
  });
});

describe("filterExpiredGcashOrderIds & batch release", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("identifies only pending GCash orders in pending_verification older than 24h", () => {
    const now = Date.UTC(2026, 11, 10, 12, 0, 0);
    const expiredIso = new Date(
      now - GCASH_RESERVATION_EXPIRY_MS - 60_000
    ).toISOString();
    const freshIso = new Date(
      now - GCASH_RESERVATION_EXPIRY_MS + 60_000
    ).toISOString();

    const ids = filterExpiredGcashOrderIds(
      [
        {
          id: "ord-expired-gcash",
          order_status: "pending",
          payment_status: "pending_verification",
          payment_method: "gcash_qr",
          created_at: expiredIso,
        },
        {
          id: "ord-fresh-gcash",
          order_status: "pending",
          payment_status: "pending_verification",
          payment_method: "gcash_qr",
          created_at: freshIso,
        },
        {
          id: "ord-expired-stripe",
          order_status: "pending",
          payment_status: "pending_verification",
          payment_method: "stripe",
          created_at: expiredIso,
        },
        {
          id: "ord-paid-gcash",
          order_status: "processing",
          payment_status: "paid",
          payment_method: "gcash_qr",
          created_at: expiredIso,
        },
      ],
      now
    );

    expect(ids).toEqual(["ord-expired-gcash"]);
  });

  it("calls release_order_reservation per order and isolates per-order errors", async () => {
    rpcMock
      .mockResolvedValueOnce({ data: true, error: null })
      .mockRejectedValueOnce(new Error("transient db error"))
      .mockResolvedValueOnce({ data: true, error: null });

    const res = await releaseExpiredGcashReservations([
      "ord-1",
      "ord-2",
      "ord-3",
    ]);

    expect(res).toEqual({ releasedCount: 2, failedCount: 1 });
    expect(rpcMock).toHaveBeenCalledTimes(3);
    expect(rpcMock).toHaveBeenCalledWith("release_order_reservation", {
      p_order_id: "ord-1",
      p_new_payment_status: "expired",
      p_reason: "GCash reservation expired (>24h)",
    });
  });
});
