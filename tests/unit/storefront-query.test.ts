import { describe, expect, it } from "vitest";
import {
  aggregateStockBySkillLevel,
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
      skillLevel: undefined,
      playstyle: undefined,
    });
  });

  it("whitelists valid skill level and playstyle filters and ignores invalid ones", () => {
    const valid = normalizeProductFilters({
      level: "intermediate",
      playstyle: "all_court",
    });
    expect(valid.skillLevel).toBe("intermediate");
    expect(valid.playstyle).toBe("all_court");

    const invalid = normalizeProductFilters({
      level: "pro_max",
      playstyle: "spin_only",
    });
    expect(invalid.skillLevel).toBeUndefined();
    expect(invalid.playstyle).toBeUndefined();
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

describe("aggregateStockBySkillLevel", () => {
  it("sums active product stock by skill level, excludes inactive/non-paddle items, and keeps zero-stock tiers at 0", () => {
    const totals = aggregateStockBySkillLevel([
      { skillLevel: "beginner", availableStock: 5, isActive: true },
      { skillLevel: "beginner", availableStock: 3, isActive: true },
      { skillLevel: "intermediate", availableStock: 0, isActive: true },
      { skillLevel: "advanced", availableStock: 10, isActive: false },
      { skillLevel: null, availableStock: 25, isActive: true },
      { skillLevel: "intermediate", availableStock: -2, isActive: true },
    ]);

    expect(totals).toEqual({
      beginner: 8,
      intermediate: 0,
      advanced: 0,
    });
  });
});
