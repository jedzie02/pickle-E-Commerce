import React from "react";
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { StorefrontProductCard } from "@/lib/services/product.service";

vi.mock("next/image", () => ({
  default: ({
    src,
    alt,
    className,
  }: {
    src: string;
    alt: string;
    className?: string;
  }) => React.createElement("img", { src, alt, className }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    className,
    children,
  }: {
    href: string;
    className?: string;
    children: React.ReactNode;
  }) => React.createElement("a", { href, className }, children),
}));

import {
  ProductCard,
  derivePaddleSpecScores,
} from "@/components/storefront/ProductCard";

const baseProduct: StorefrontProductCard = {
  id: "prod-1",
  name: "Joola Perseus 16mm Carbon Paddle",
  slug: "joola-perseus-16mm",
  brand: "Joola",
  description:
    "Raw T700 carbon fiber face engineered for spin, touch, and tournament power.",
  categoryName: "Paddles",
  categorySlug: "pickleball-paddles",
  displayPriceCentavos: 1249000,
  primaryImageUrl:
    "https://example.supabase.co/storage/v1/object/public/product-images/perseus.jpg",
  totalAvailableStock: 14,
  isFeatured: true,
};

describe("ProductCard", () => {
  it("renders paddle name, truncated description, image, and product link", () => {
    const html = renderToStaticMarkup(
      React.createElement(ProductCard, { product: baseProduct })
    );

    expect(html).toContain('href="/products/joola-perseus-16mm"');
    expect(html).toContain("Joola Perseus 16mm Carbon Paddle");
    expect(html).toContain(
      "Raw T700 carbon fiber face engineered for spin, touch, and tournament power."
    );
    expect(html).toContain("line-clamp-2");
    expect(html).toContain("<img");
    expect(html).toContain("perseus.jpg");
    expect(html).not.toContain("Power");
  });

  it("renders spec bars when playstyle or skillLevel is present", () => {
    const html = renderToStaticMarkup(
      React.createElement(ProductCard, {
        product: {
          ...baseProduct,
          playstyle: "power",
          skillLevel: "advanced",
        },
      })
    );

    expect(html).toContain("Power");
    expect(html).toContain("Control");
    expect(html).toContain("Spin");
    expect(html).toContain("94");
    expect(html).toContain("72");
    expect(html).toContain("92");
  });

  it("derives expected spec scores for playstyle and skillLevel", () => {
    expect(derivePaddleSpecScores(null, null)).toBeNull();
    expect(derivePaddleSpecScores("control", "beginner")).toEqual({
      power: 58,
      control: 96,
      spin: 72,
    });
  });

  it("renders fallback placeholder when primaryImageUrl is null", () => {
    const html = renderToStaticMarkup(
      React.createElement(ProductCard, {
        product: { ...baseProduct, primaryImageUrl: null },
      })
    );

    expect(html).toContain("No Photo Yet");
    expect(html).not.toContain("<img");
  });
});
