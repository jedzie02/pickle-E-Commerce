import { describe, expect, it } from "vitest";
import {
  assertOrderOwnership,
  generateOrderNumber,
} from "@/lib/services/order.service";
import { calculateShippingFeeCentavos } from "@/lib/services/shipping.service";
import { checkoutSubmitSchema } from "@/lib/validators/checkout.validator";

describe("calculateShippingFeeCentavos", () => {
  it("charges ₱150 for Metro Manila / NCR under threshold", () => {
    expect(calculateShippingFeeCentavos("Metro Manila", 150000)).toBe(15000);
    expect(calculateShippingFeeCentavos("ncr", 299900)).toBe(15000);
    expect(calculateShippingFeeCentavos("Metro Manila - Makati", 100000)).toBe(15000);
  });

  it("charges ₱200 for Luzon (outside NCR) and ₱300 for Visayas", () => {
    expect(calculateShippingFeeCentavos("Laguna", 150000)).toBe(20000);
    expect(calculateShippingFeeCentavos("Benguet", 150000)).toBe(20000);
    expect(calculateShippingFeeCentavos("Cebu", 150000)).toBe(30000);
    expect(calculateShippingFeeCentavos("Cebu Province", 150000)).toBe(30000);
  });

  it("charges ₱350 for Mindanao and remote island provinces", () => {
    expect(calculateShippingFeeCentavos("Davao del Sur", 250000)).toBe(35000);
    expect(calculateShippingFeeCentavos("Palawan", 250000)).toBe(35000);
    expect(calculateShippingFeeCentavos("Batanes", 250000)).toBe(35000);
    expect(calculateShippingFeeCentavos("Unknown Area", 250000)).toBe(35000);
  });

  it("grants free shipping at threshold ONLY for Metro Manila", () => {
    expect(calculateShippingFeeCentavos("Metro Manila", 300000)).toBe(0);
    expect(calculateShippingFeeCentavos("Laguna", 300000)).toBe(20000);
    expect(calculateShippingFeeCentavos("Cebu", 300000)).toBe(30000);
    expect(calculateShippingFeeCentavos("Davao del Sur", 450000)).toBe(35000);
  });

  it("resolves Mountain Province, city aliases, and disabled free-shipping threshold (0)", () => {
    expect(calculateShippingFeeCentavos("Mountain Province", 150000)).toBe(20000);
    expect(calculateShippingFeeCentavos("Cagayan de Oro", 150000)).toBe(35000);
    expect(calculateShippingFeeCentavos("Quezon City", 150000)).toBe(15000);
    expect(calculateShippingFeeCentavos("Makati City", 150000)).toBe(15000);
    expect(calculateShippingFeeCentavos("Manila", 150000)).toBe(15000);
    expect(calculateShippingFeeCentavos("Bacolod City", 150000)).toBe(30000);
    expect(
      calculateShippingFeeCentavos("Metro Manila", 500000, {
        freeThresholdCentavos: 0,
      })
    ).toBe(15000);
  });
});

describe("order helpers and ownership guard", () => {
  it("rejects cross-customer order access", () => {
    expect(() => assertOrderOwnership("user-a", "user-b")).toThrow(/Forbidden/i);
    expect(() => assertOrderOwnership("user-a", "user-a")).not.toThrow();
  });

  it("generates formatted PB-YYYYMMDD-XXXXXX order numbers", () => {
    expect(generateOrderNumber()).toMatch(/^PB-\d{8}-[A-Z0-9]{6}$/);
  });
});

describe("checkoutSubmitSchema", () => {
  it("rejects empty items or invalid 4-digit PH postal code", () => {
    const res = checkoutSubmitSchema.safeParse({
      items: [],
      shippingAddress: {
        recipientName: "Juan Dela Cruz",
        phone: "09171234567",
        streetLine1: "123 Bonifacio High St",
        barangay: "Fort Bonifacio",
        city: "Taguig",
        province: "Metro Manila",
        postalCode: "12",
      },
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid Philippine shipping address and cart lines", () => {
    const res = checkoutSubmitSchema.safeParse({
      items: [
        { variantId: "550e8400-e29b-41d4-a716-446655440000", quantity: 2 },
      ],
      shippingAddress: {
        recipientName: "Juan Dela Cruz",
        phone: "09171234567",
        streetLine1: "123 Bonifacio High St",
        barangay: "Fort Bonifacio",
        city: "Taguig",
        province: "Metro Manila",
        postalCode: "1634",
      },
      customerNotes: "Leave with lobby guard",
    });
    expect(res.success).toBe(true);
  });
});
