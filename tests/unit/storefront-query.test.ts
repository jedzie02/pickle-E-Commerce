import { describe, expect, it } from "vitest";
import {
  getStockBadgeInfo,
  normalizeProductFilters,
} from "@/lib/services/product.service";

describe("normalizeProductFilters", () => {
  it("defaults sort to newest and trims query strings", () => {
    const res = normalizeProductFilters({
      q: "  carbon paddle  ",
      category: " paddles ",
      sort: "invalid_sort",
    });

    expect(res).toEqual({
      query: "carbon paddle",
      categorySlug: "paddles",
      sort: "newest",
      minPriceCentavos: undefined,
      maxPriceCentavos: undefined,
      inStockOnly: false,
    });
  });

  it("whitelists valid sort options and converts peso bounds to centavos", () => {
    const res = normalizeProductFilters({
      sort: "price_asc",
      minPrice: "1500",
      maxPrice: "8000",
      inStock: "true",
    });

    expect(res.sort).toBe("price_asc");
    expect(res.minPriceCentavos).toBe(150000);
    expect(res.maxPriceCentavos).toBe(800000);
    expect(res.inStockOnly).toBe(true);
  });
});

describe("getStockBadgeInfo", () => {
  it("returns out of stock, low stock, or in stock labels accurately", () => {
    expect(getStockBadgeInfo(0, 5)).toEqual({
      label: "Out of stock",
      tone: "out",
    });
    expect(getStockBadgeInfo(3, 5)).toEqual({
      label: "Only 3 left",
      tone: "low",
    });
    expect(getStockBadgeInfo(12, 5)).toEqual({
      label: "In stock",
      tone: "ok",
    });
  });
});
