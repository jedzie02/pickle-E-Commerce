import { describe, expect, it } from "vitest";
import { hasUnacknowledgedPriceChange } from "@/lib/services/cart.service";
import { canFulfillOrTransitionOrder } from "@/lib/services/order.service";
import { computeVariantStockDelta } from "@/lib/services/product.service";

describe("order payment-aware transition guards", () => {
  it("blocks moving an unpaid pending order to processing", () => {
    expect(canFulfillOrTransitionOrder("pending", "unpaid", "processing")).toBe(
      false
    );
    expect(canFulfillOrTransitionOrder("pending", "paid", "processing")).toBe(
      true
    );
    expect(canFulfillOrTransitionOrder("pending", "unpaid", "cancelled")).toBe(
      true
    );
  });
});

describe("checkout price drift protection", () => {
  it("detects unacknowledged price changes on validated cart", () => {
    expect(
      hasUnacknowledgedPriceChange({
        items: [
          {
            variantId: "v1",
            productId: "p1",
            productName: "Paddle",
            productSlug: "paddle",
            variantTitle: "Standard",
            sku: "SKU-1",
            imageUrl: null,
            requestedQuantity: 1,
            availableStock: 5,
            unitPriceCentavos: 500000,
            lineTotalCentavos: 500000,
            status: "ok",
            priceChanged: true,
            previousPriceCentavos: 450000,
            message: "Price was updated by the store.",
          },
        ],
        subtotalCentavos: 500000,
        canCheckout: true,
        hasWarnings: true,
      })
    ).toBe(true);
  });
});

describe("variant stock audit delta helper", () => {
  it("computes non-zero stock delta for ledger logging on variant upsert", () => {
    expect(computeVariantStockDelta(0, 10)).toBe(10);
    expect(computeVariantStockDelta(10, 7)).toBe(-3);
    expect(computeVariantStockDelta(10, 10)).toBe(0);
  });
});
