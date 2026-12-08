import { describe, expect, it } from "vitest";
import {
  computeNextStockQuantity,
  getAvailableStock,
  isLowStock,
} from "@/lib/services/inventory.service";
import { stockAdjustmentSchema } from "@/lib/validators/inventory.validator";

describe("inventory helpers", () => {
  it("computes available stock safely clamped at zero", () => {
    expect(getAvailableStock({ stock_quantity: 10, reserved_quantity: 3 })).toBe(7);
    expect(getAvailableStock({ stock_quantity: 2, reserved_quantity: 5 })).toBe(0);
  });

  it("detects low stock based on available quantity and threshold", () => {
    expect(
      isLowStock({
        stock_quantity: 6,
        reserved_quantity: 2,
        low_stock_threshold: 5,
      })
    ).toBe(true);
    expect(
      isLowStock({
        stock_quantity: 12,
        reserved_quantity: 2,
        low_stock_threshold: 5,
      })
    ).toBe(false);
  });

  it("prevents stock from dropping below reserved quantity", () => {
    expect(computeNextStockQuantity(10, 3, -5)).toBe(5);
    expect(() => computeNextStockQuantity(10, 3, -8)).toThrow(
      /reserved quantity/i
    );
  });
});

describe("stockAdjustmentSchema", () => {
  it("rejects zero delta, fractional delta, and empty reason", () => {
    expect(
      stockAdjustmentSchema.safeParse({
        variantId: "550e8400-e29b-41d4-a716-446655440000",
        delta: 0,
        reason: "Correction",
      }).success
    ).toBe(false);

    expect(
      stockAdjustmentSchema.safeParse({
        variantId: "550e8400-e29b-41d4-a716-446655440000",
        delta: 1.5,
        reason: "Correction",
      }).success
    ).toBe(false);

    expect(
      stockAdjustmentSchema.safeParse({
        variantId: "550e8400-e29b-41d4-a716-446655440000",
        delta: 10,
        reason: "   ",
      }).success
    ).toBe(false);
  });

  it("accepts valid restock input", () => {
    const res = stockAdjustmentSchema.safeParse({
      variantId: "550e8400-e29b-41d4-a716-446655440000",
      delta: 15,
      reason: "New Joola shipment received",
    });
    expect(res.success).toBe(true);
  });
});
