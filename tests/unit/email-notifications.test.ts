import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  buildGcashVerifiedEmail,
  buildOrderShippedEmail,
  escapeHtml,
} from "@/lib/email/templates";
import {
  getEmailConfigStatus,
  getEmailStatusSummary,
  sendTransactionalEmail,
} from "@/lib/email/resend";
import type { AdminOrderDetail } from "@/lib/services/order.service";

const {
  verifyGcashOrderPaymentMock,
  updateOrderStatusMock,
  getAdminOrderByIdMock,
  fetchMock,
} = vi.hoisted(() => ({
  verifyGcashOrderPaymentMock: vi.fn(),
  updateOrderStatusMock: vi.fn(),
  getAdminOrderByIdMock: vi.fn(),
  fetchMock: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));

vi.mock("@/lib/services/auth.service", () => ({
  requireAdmin: async () => ({ userId: "admin-1", email: "admin@test.ph" }),
}));

vi.mock("@/lib/services/payment.service", () => ({
  resolveSiteUrl: () => "https://dinkandsmash.ph",
}));

vi.mock("@/lib/services/order.service", () => ({
  verifyGcashOrderPayment: verifyGcashOrderPaymentMock,
  rejectGcashOrderPayment: vi.fn(),
  releaseExpiredGcashReservations: vi.fn(),
  updateOrderStatus: updateOrderStatusMock,
  getAdminOrderById: getAdminOrderByIdMock,
}));

import {
  updateAdminOrderAction,
  verifyGcashOrderAction,
} from "@/app/actions/admin-order.actions";

const SAMPLE_ORDER: AdminOrderDetail = {
  id: "ord-1",
  order_number: "PB-20261210-777888",
  user_id: "user-1",
  order_status: "processing",
  payment_status: "paid",
  subtotal_centavos: 649000,
  shipping_fee_centavos: 0,
  total_centavos: 649000,
  currency: "PHP",
  shipping_address_snapshot: {
    recipientName: 'Marco <script>alert(1)</script> & Co',
    phone: "09171234567",
    streetLine1: "28th St",
    barangay: "Fort Bonifacio",
    city: "Taguig",
    province: "Metro Manila",
    postalCode: "1634",
  },
  shipping_courier: "J&T Express",
  tracking_number: "JT-<9988>",
  customer_notes: null,
  reserved_until: null,
  paid_at: "2026-12-10T10:00:00Z",
  shipped_at: null,
  delivered_at: null,
  cancelled_at: null,
  created_at: "2026-12-10T09:00:00Z",
  updated_at: "2026-12-10T10:00:00Z",
  customer_email: "marco@example.ph",
  customer_name: "Marco",
  customer_phone: "09171234567",
  payment_method: "gcash_qr",
  gcash_reference_number: "0012345678901",
  gcash_receipt_url: null,
  items: [
    {
      id: "item-1",
      order_id: "ord-1",
      product_id: "prod-1",
      variant_id: "var-1",
      product_name: "Aero Carbon 16mm",
      variant_title: '4.25" Standard',
      sku: "DS-AERO-425",
      unit_price_centavos: 649000,
      quantity: 1,
      line_total_centavos: 649000,
      created_at: "2026-12-10T09:00:00Z",
    },
  ],
};

describe("email templates & escaping", () => {
  it("escapes HTML special characters and formats PHP centavos in GCash & Shipped emails", () => {
    expect(escapeHtml(`<img src="x" onerror='y'> &`)).toBe(
      "&lt;img src=&quot;x&quot; onerror=&#39;y&#39;&gt; &amp;"
    );

    const gcash = buildGcashVerifiedEmail(SAMPLE_ORDER, "https://dinkandsmash.ph");
    expect(gcash.subject).toContain("PB-20261210-777888");
    expect(gcash.html).toContain("0012345678901");
    expect(gcash.html).toContain("₱6,490.00");
    expect(gcash.html).toContain("30-Day Manufacturing Defect Warranty");
    expect(gcash.html).toContain("https://dinkandsmash.ph/account/orders/ord-1");

    const shipped = buildOrderShippedEmail(
      { ...SAMPLE_ORDER, order_status: "shipped" },
      "https://dinkandsmash.ph"
    );
    expect(shipped.html).toContain("J&amp;T Express");
    expect(shipped.html).toContain("JT-&lt;9988&gt;");
    expect(shipped.html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(shipped.html).not.toContain("<script>");
  });

  it("uses NEXT_PUBLIC_STORE_NAME in email subject/text and HTML-escapes it in HTML bodies", () => {
    const prev = process.env.NEXT_PUBLIC_STORE_NAME;
    process.env.NEXT_PUBLIC_STORE_NAME = "Dink & Smash <PH>";
    try {
      const gcash = buildGcashVerifiedEmail(SAMPLE_ORDER, "https://dinkandsmash.ph");
      expect(gcash.subject).toContain("Dink & Smash <PH>");
      expect(gcash.text).toContain("Dink & Smash <PH>");
      expect(gcash.html).toContain("Dink &amp; Smash &lt;PH&gt;");
      expect(gcash.html).not.toContain("Dink & Smash <PH>");

      const shipped = buildOrderShippedEmail(
        { ...SAMPLE_ORDER, order_status: "shipped" },
        "https://dinkandsmash.ph"
      );
      expect(shipped.subject).toContain("Dink & Smash <PH>");
      expect(shipped.text).toContain("Dink & Smash <PH>");
      expect(shipped.html).toContain("Dink &amp; Smash &lt;PH&gt;");
      expect(shipped.html).not.toContain("Dink & Smash <PH>");
    } finally {
      if (prev === undefined) {
        delete process.env.NEXT_PUBLIC_STORE_NAME;
      } else {
        process.env.NEXT_PUBLIC_STORE_NAME = prev;
      }
    }
  });
});

describe("getEmailConfigStatus", () => {
  it("reports missing env vars and default sender when Resend is unconfigured", () => {
    expect(getEmailConfigStatus({})).toEqual({
      configured: false,
      fromEmail: "CourtLab PH <orders@courtlab.ph>",
      missingEnvVars: ["RESEND_API_KEY", "RESEND_FROM_EMAIL"],
    });
  });

  it("reports configured status without leaking RESEND_API_KEY", () => {
    const status = getEmailConfigStatus({
      RESEND_API_KEY: "re_secret_abc",
      RESEND_FROM_EMAIL: "Ace Shop <orders@aceshop.ph>",
    });
    expect(status).toEqual({
      configured: true,
      fromEmail: "Ace Shop <orders@aceshop.ph>",
      missingEnvVars: [],
    });
    expect(JSON.stringify(status)).not.toContain("re_secret_abc");
  });

  it("distinguishes missing RESEND_API_KEY from missing RESEND_FROM_EMAIL without misleading warning copy", () => {
    const missingBoth = getEmailStatusSummary(getEmailConfigStatus({}));
    expect(missingBoth.badgeLabel).toBe("Not Configured");
    expect(missingBoth.warningMessage).toContain("RESEND_API_KEY");
    expect(missingBoth.warningMessage).toMatch(/skipped/i);

    const missingFromOnly = getEmailStatusSummary(
      getEmailConfigStatus({ RESEND_API_KEY: "re_secret_abc" })
    );
    expect(missingFromOnly.badgeLabel).toBe("Action Needed");
    expect(missingFromOnly.warningMessage).toContain("RESEND_FROM_EMAIL");
    expect(missingFromOnly.warningMessage).not.toMatch(/skipped until RESEND_API_KEY/i);

    const ready = getEmailStatusSummary(
      getEmailConfigStatus({
        RESEND_API_KEY: "re_secret_abc",
        RESEND_FROM_EMAIL: "Ace Shop <orders@aceshop.ph>",
      })
    );
    expect(ready.badgeLabel).toBe("Configured");
    expect(ready.warningMessage).toBeNull();
  });
});

describe("sendTransactionalEmail graceful degradation", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    delete process.env.RESEND_API_KEY;
    vi.stubGlobal("fetch", fetchMock);
  });

  it("never throws when RESEND_API_KEY is missing and returns sent: false", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    const res = await sendTransactionalEmail({
      to: "marco@example.ph",
      subject: "Test",
      html: "<p>Test</p>",
      text: "Test",
    });

    expect(res).toEqual({ sent: false, reason: "RESEND_API_KEY_MISSING" });
    expect(warnSpy).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("admin email triggers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.RESEND_API_KEY = "re_test_123";
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({ ok: true, text: async () => "{}" });
  });

  it("sends GCash verified email after verifyGcashOrderPayment succeeds", async () => {
    verifyGcashOrderPaymentMock.mockResolvedValue(true);
    getAdminOrderByIdMock.mockResolvedValue(SAMPLE_ORDER);

    const res = await verifyGcashOrderAction("ord-1");
    expect(res.error).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.to).toEqual(["marco@example.ph"]);
    expect(body.subject).toContain("GCash Payment Verified");
  });

  it("sends Order Shipped email on transition to shipped and skips duplicate on unrelated edits", async () => {
    getAdminOrderByIdMock.mockResolvedValue({
      ...SAMPLE_ORDER,
      order_status: "processing",
      tracking_number: null,
    });
    updateOrderStatusMock.mockResolvedValue({
      ...SAMPLE_ORDER,
      order_status: "shipped",
      tracking_number: "JT-112233",
    });

    const fd = new FormData();
    fd.set("orderStatus", "shipped");
    fd.set("shippingCourier", "J&T Express");
    fd.set("trackingNumber", "JT-112233");

    const res = await updateAdminOrderAction("ord-1", {}, fd);
    expect(res.error).toBeUndefined();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Second save with same shipped status and same tracking number should NOT re-send
    fetchMock.mockClear();
    getAdminOrderByIdMock.mockResolvedValue({
      ...SAMPLE_ORDER,
      order_status: "shipped",
      tracking_number: "JT-112233",
    });
    updateOrderStatusMock.mockResolvedValue({
      ...SAMPLE_ORDER,
      order_status: "shipped",
      tracking_number: "JT-112233",
    });

    await updateAdminOrderAction("ord-1", {}, fd);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
