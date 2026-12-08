import { describe, expect, it } from "vitest";
import {
  parseVariantOptionsInput,
  variantInputSchema,
} from "@/lib/validators/catalog.validator";

describe("variantInputSchema", () => {
  it("rejects empty SKU, negative price, and negative stock", () => {
    const res = variantInputSchema.safeParse({
      sku: "   ",
      title: "4 1/4 Grip",
      pricePesos: -100,
      stockQuantity: -2,
    });
    expect(res.success).toBe(false);
  });

  it("rejects fractional stock quantities", () => {
    const res = variantInputSchema.safeParse({
      sku: "PADDLE-001",
      title: "4 1/4 Grip",
      pricePesos: 4500,
      stockQuantity: 1.5,
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid variation input with optional attributes", () => {
    const res = variantInputSchema.safeParse({
      sku: "  JOOLA-G425-BLK  ",
      title: "4 1/4\" Grip / Black",
      pricePesos: 12500,
      stockQuantity: 10,
      lowStockThreshold: 3,
      options: { grip_size: "4 1/4\"", color: "Black" },
      isActive: true,
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.sku).toBe("JOOLA-G425-BLK");
    }
  });
});

describe("parseVariantOptionsInput", () => {
  it("parses non-empty option pairs and ignores blank fields", () => {
    expect(
      parseVariantOptionsInput({
        size: " M ",
        color: "Navy",
        gripSize: "  ",
      })
    ).toEqual({ size: "M", color: "Navy" });
  });
});
