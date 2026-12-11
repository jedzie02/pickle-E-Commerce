import { describe, expect, it } from "vitest";
import {
  buildDefaultVariantPayload,
  selectHeroSpotlightPaddle,
  type StorefrontProductCard,
} from "@/lib/services/product.service";

function makeCard(
  overrides: Partial<StorefrontProductCard> & Pick<StorefrontProductCard, "id" | "name">
): StorefrontProductCard {
  return {
    slug: overrides.id,
    brand: "Selkirk",
    description: null,
    categoryName: "Paddles",
    categorySlug: "paddles",
    displayPriceCentavos: 950000,
    primaryImageUrl: null,
    totalAvailableStock: 5,
    isFeatured: false,
    skillLevel: "intermediate",
    playstyle: "all_court",
    ...overrides,
  };
}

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

describe("selectHeroSpotlightPaddle", () => {
  it("picks the highest-selling in-stock paddle and ignores non-paddles", () => {
    const balls = makeCard({
      id: "balls-1",
      name: "Pro Balls 6-Pack",
      categoryName: "Balls",
      categorySlug: "balls",
      skillLevel: null,
      playstyle: null,
    });
    const outOfStockPaddle = makeCard({
      id: "paddle-oos",
      name: "Sold Out Paddle",
      totalAvailableStock: 0,
    });
    const featuredPaddle = makeCard({
      id: "paddle-featured",
      name: "Featured Paddle",
      isFeatured: true,
    });
    const bestSellerPaddle = makeCard({
      id: "paddle-best",
      name: "Best Seller Paddle",
      isFeatured: false,
    });

    const sales = new Map<string, number>([
      ["balls-1", 50],
      ["paddle-oos", 25],
      ["paddle-featured", 3],
      ["paddle-best", 12],
    ]);

    const result = selectHeroSpotlightPaddle(
      [balls, outOfStockPaddle, featuredPaddle, bestSellerPaddle],
      sales
    );

    expect(result).toEqual({
      product: bestSellerPaddle,
      isBestSeller: true,
    });
  });

  it("falls back to featured in-stock paddle when no paid sales exist", () => {
    const regularPaddle = makeCard({
      id: "paddle-regular",
      name: "Regular Paddle",
      isFeatured: false,
    });
    const featuredPaddle = makeCard({
      id: "paddle-featured",
      name: "Featured Paddle",
      isFeatured: true,
    });

    const result = selectHeroSpotlightPaddle(
      [regularPaddle, featuredPaddle],
      new Map()
    );

    expect(result).toEqual({
      product: featuredPaddle,
      isBestSeller: false,
    });
  });

  it("returns null when there are no products", () => {
    expect(selectHeroSpotlightPaddle([], new Map())).toBeNull();
  });
});
