import { describe, expect, it } from "vitest";
import {
  evaluateCartItem,
  mergeCartLineInputs,
} from "@/lib/services/cart.service";
import { cartHydrateRequestSchema } from "@/lib/validators/cart.validator";

describe("cart validators", () => {
  it("rejects zero, negative, and fractional quantities", () => {
    expect(
      cartHydrateRequestSchema.safeParse([
        { variantId: "550e8400-e29b-41d4-a716-446655440000", quantity: 0 },
      ]).success
    ).toBe(false);

    expect(
      cartHydrateRequestSchema.safeParse([
        { variantId: "550e8400-e29b-41d4-a716-446655440000", quantity: -2 },
      ]).success
    ).toBe(false);

    expect(
      cartHydrateRequestSchema.safeParse([
        { variantId: "550e8400-e29b-41d4-a716-446655440000", quantity: 1.5 },
      ]).success
    ).toBe(false);
  });
});

describe("cart server evaluation", () => {
  it("marks inactive variants as unavailable and zeroes payable line total", () => {
    const item = evaluateCartItem(
      { variantId: "v1", quantity: 2 },
      {
        id: "v1",
        product_id: "p1",
        sku: "SKU1",
        title: "4 1/4",
        price_centavos: 100000,
        stock_quantity: 5,
        reserved_quantity: 0,
        is_active: false,
        product_name: "Paddle",
        product_slug: "paddle",
        product_is_active: true,
        category_is_active: true,
        image_url: null,
      }
    );

    expect(item.status).toBe("unavailable");
    expect(item.lineTotalCentavos).toBe(0);
  });

  it("flags insufficient stock and detects server price changes", () => {
    const item = evaluateCartItem(
      { variantId: "v1", quantity: 5, seenPriceCentavos: 100000 },
      {
        id: "v1",
        product_id: "p1",
        sku: "SKU1",
        title: "4 1/4",
        price_centavos: 120000,
        stock_quantity: 3,
        reserved_quantity: 1,
        is_active: true,
        product_name: "Paddle",
        product_slug: "paddle",
        product_is_active: true,
        category_is_active: true,
        image_url: null,
      }
    );

    expect(item.status).toBe("insufficient_stock");
    expect(item.availableStock).toBe(2);
    expect(item.priceChanged).toBe(true);
    expect(item.unitPriceCentavos).toBe(120000);
  });

  it("computes exact server subtotal for valid active items", () => {
    const item = evaluateCartItem(
      { variantId: "v1", quantity: 2, seenPriceCentavos: 450000 },
      {
        id: "v1",
        product_id: "p1",
        sku: "SKU1",
        title: "Standard",
        price_centavos: 450000,
        stock_quantity: 10,
        reserved_quantity: 2,
        is_active: true,
        product_name: "Carbon Paddle",
        product_slug: "carbon-paddle",
        product_is_active: true,
        category_is_active: true,
        image_url: null,
      }
    );

    expect(item.status).toBe("ok");
    expect(item.priceChanged).toBe(false);
    expect(item.lineTotalCentavos).toBe(900000);
  });

  it("deduplicates repeated variantIds by summing quantities", () => {
    const merged = mergeCartLineInputs([
      { variantId: "v1", quantity: 1 },
      { variantId: "v2", quantity: 2 },
      { variantId: "v1", quantity: 3 },
    ]);
    expect(merged).toEqual([
      { variantId: "v1", quantity: 4 },
      { variantId: "v2", quantity: 2 },
    ]);
  });
});
