import { describe, expect, it } from "vitest";
import { buildProductsFilterHref } from "@/lib/utils/product-filter-url";

describe("buildProductsFilterHref", () => {
  it("returns /products when all filters are empty or default", () => {
    expect(
      buildProductsFilterHref({
        query: "   ",
        category: "",
        sort: "newest",
        inStock: false,
      })
    ).toBe("/products");
  });

  it("includes category and preserves active query, sort, inStock, level, and playstyle", () => {
    expect(
      buildProductsFilterHref({
        query: "  carbon ",
        category: "bags",
        sort: "price_asc",
        inStock: true,
        level: "intermediate",
        playstyle: "control",
      })
    ).toBe(
      "/products?q=carbon&category=bags&sort=price_asc&inStock=true&level=intermediate&playstyle=control"
    );
  });

  it("omits category when cleared back to All Categories", () => {
    expect(
      buildProductsFilterHref({
        query: "",
        category: "",
        sort: "price_desc",
        inStock: false,
      })
    ).toBe("/products?sort=price_desc");
  });
});
