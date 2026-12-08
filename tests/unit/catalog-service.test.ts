import { describe, expect, it } from "vitest";
import { buildDefaultVariantPayload } from "@/lib/services/product.service";

describe("buildDefaultVariantPayload", () => {
  it("creates a standard active default variant priced in centavos", () => {
    const variant = buildDefaultVariantPayload(
      "prod-123",
      "Joola Perseus 16mm",
      1250000
    );

    expect(variant.product_id).toBe("prod-123");
    expect(variant.title).toBe("Standard");
    expect(variant.price_centavos).toBe(1250000);
    expect(variant.is_default).toBe(true);
    expect(variant.is_active).toBe(true);
    expect(variant.stock_quantity).toBe(0);
    expect(variant.sku).toMatch(/^JOOLA-PERSEUS-16MM-/);
  });
});
