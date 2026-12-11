import { describe, expect, it } from "vitest";
import {
  resolveActiveImageForVariant,
  resolveVariantImageIndex,
} from "@/components/storefront/VariantSelector";

const IMAGES = [
  { id: "img-1", alt_text: "Default black carbon paddle" },
  { id: "img-2", alt_text: "Emerald Green Edition" },
  { id: "img-3", alt_text: null },
];

describe("resolveVariantImageIndex", () => {
  it("matches explicit options.image_id first", () => {
    const idx = resolveVariantImageIndex(
      { title: "Emerald", options: { image_id: "img-3", color: "Black" } },
      IMAGES
    );
    expect(idx).toBe(2);
  });

  it("falls back to matching variant color or title against alt_text", () => {
    const idx = resolveVariantImageIndex(
      { title: '4 1/4" Grip', options: { color: "Emerald" } },
      IMAGES
    );
    expect(idx).toBe(1);
  });

  it("returns null when no image matches", () => {
    const idx = resolveVariantImageIndex(
      { title: '4 1/8" Grip', options: { grip_size: '4 1/8"' } },
      IMAGES
    );
    expect(idx).toBeNull();
  });

  it("returns null when images list is empty", () => {
    const idx = resolveVariantImageIndex(
      { title: "Standard", options: { image_id: "img-1" } },
      []
    );
    expect(idx).toBeNull();
  });
});

describe("resolveActiveImageForVariant", () => {
  it("falls back to variant index when multiple variants and images have no explicit links", () => {
    const variants = [
      { id: "v1", title: "Standard", options: {} },
      { id: "v2", title: "Pro Edition", options: {} },
    ];
    const unlinkedImages = [
      { id: "img-a", alt_text: null },
      { id: "img-b", alt_text: null },
    ];

    expect(resolveActiveImageForVariant(variants[0], variants, unlinkedImages)).toBe(0);
    expect(resolveActiveImageForVariant(variants[1], variants, unlinkedImages)).toBe(1);
  });

  it("resets to primary image (0) for unlinked variants when another variant has an explicit link", () => {
    const variants: Array<{
      id: string;
      title: string;
      options: Record<string, string>;
    }> = [
      { id: "v1", title: "Standard", options: {} },
      { id: "v2", title: "Emerald", options: { image_id: "img-2" } },
    ];

    expect(resolveActiveImageForVariant(variants[1], variants, IMAGES)).toBe(1);
    expect(resolveActiveImageForVariant(variants[0], variants, IMAGES)).toBe(0);
  });
});
