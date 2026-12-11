import { describe, expect, it } from "vitest";
import {
  buildStripeLineItems,
  computeCheckoutExpiryUnixSeconds,
  resolveSiteUrl,
} from "@/lib/services/payment.service";
import type { OrderWithItems } from "@/types/domain.types";

const sampleOrder: OrderWithItems = {
  id: "order-123",
  order_number: "PB-20261208-ABC123",
  user_id: "user-123",
  order_status: "pending",
  payment_status: "unpaid",
  subtotal_centavos: 900000,
  shipping_fee_centavos: 15000,
  total_centavos: 915000,
  currency: "PHP",
  shipping_address_snapshot: {
    recipientName: "Juan Dela Cruz",
    phone: "09171234567",
    streetLine1: "123 High St",
    barangay: "Fort Bonifacio",
    city: "Taguig",
    province: "Metro Manila",
    postalCode: "1634",
  },
  shipping_courier: null,
  tracking_number: null,
  customer_notes: null,
  reserved_until: null,
  paid_at: null,
  shipped_at: null,
  delivered_at: null,
  cancelled_at: null,
  created_at: "2026-12-08T12:00:00Z",
  updated_at: "2026-12-08T12:00:00Z",
  items: [
    {
      id: "item-1",
      order_id: "order-123",
      product_id: "prod-1",
      variant_id: "var-1",
      product_name: "Joola Perseus 16mm",
      variant_title: "4 1/4 Grip",
      sku: "JOOLA-425",
      unit_price_centavos: 450000,
      quantity: 2,
      line_total_centavos: 900000,
      created_at: "2026-12-08T12:00:00Z",
    },
  ],
};

describe("buildStripeLineItems", () => {
  it("maps order items and shipping fee into php centavos matching total_centavos", () => {
    const lines = buildStripeLineItems(sampleOrder);
    expect(lines).toHaveLength(2);
    expect(lines[0].price_data?.currency).toBe("php");
    expect(lines[0].price_data?.unit_amount).toBe(450000);
    expect(lines[0].quantity).toBe(2);
    expect(lines[1].price_data?.unit_amount).toBe(15000);

    const sum = lines.reduce(
      (acc, l) => acc + (l.price_data?.unit_amount ?? 0) * (l.quantity ?? 0),
      0
    );
    expect(sum).toBe(sampleOrder.total_centavos);
  });

  it("omits shipping line item when shipping_fee_centavos is zero", () => {
    const freeShipOrder: OrderWithItems = {
      ...sampleOrder,
      shipping_fee_centavos: 0,
      total_centavos: 900000,
    };
    const lines = buildStripeLineItems(freeShipOrder);
    expect(lines).toHaveLength(1);
  });
});

describe("computeCheckoutExpiryUnixSeconds", () => {
  it("sets Stripe session expiration 30 minutes ahead", () => {
    const nowMs = 1_700_000_000_000;
    expect(computeCheckoutExpiryUnixSeconds(nowMs)).toBe(1_700_001_800);
  });
});

describe("resolveSiteUrl", () => {
  it("throws in production when NEXT_PUBLIC_SITE_URL is missing or points to localhost", () => {
    expect(() => resolveSiteUrl({ NODE_ENV: "production" })).toThrow(
      "Missing or invalid NEXT_PUBLIC_SITE_URL in production environment."
    );
    expect(() =>
      resolveSiteUrl({
        NODE_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
      })
    ).toThrow("Missing or invalid NEXT_PUBLIC_SITE_URL in production environment.");
    expect(() =>
      resolveSiteUrl({
        NODE_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3000",
      })
    ).toThrow("Missing or invalid NEXT_PUBLIC_SITE_URL in production environment.");
  });

  it("normalizes trailing slashes for valid production URLs and falls back in non-production", () => {
    expect(
      resolveSiteUrl({
        NODE_ENV: "production",
        NEXT_PUBLIC_SITE_URL: "https://shop.dinkandsmash.ph/",
      })
    ).toBe("https://shop.dinkandsmash.ph");
    expect(resolveSiteUrl({ NODE_ENV: "development" })).toBe(
      "http://localhost:3000"
    );
  });
});
