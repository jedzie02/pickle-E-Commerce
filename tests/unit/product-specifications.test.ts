import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ProductSpecifications,
  buildProductSpecRows,
} from "@/components/storefront/ProductSpecifications";

describe("ProductSpecifications", () => {
  it("renders Skill Level, Playstyle, Grip Size, SKU, and stock for paddles", () => {
    const rows = buildProductSpecRows({
      skillLevel: "advanced",
      playstyle: "control",
      selectedVariant: {
        title: "4.25\" Standard / Navy",
        sku: "DS-AERO-NVY-425",
        options: { grip_size: "4.25\"" },
      },
      availableStock: 7,
    });

    expect(rows).toEqual([
      { label: "Skill Level", value: "Advanced / Pro" },
      { label: "Playstyle", value: "Control" },
      { label: "Variation", value: "4.25\" Standard / Navy" },
      { label: "Grip Size", value: "4.25\"", isMono: true },
      { label: "SKU", value: "DS-AERO-NVY-425", isMono: true },
      {
        label: "Availability",
        value: "7 in stock",
        isAvailability: true,
        inStock: true,
      },
    ]);

    const html = renderToStaticMarkup(
      React.createElement(ProductSpecifications, {
        skillLevel: "advanced",
        playstyle: "control",
        selectedVariant: {
          title: '4.25" Standard / Navy',
          sku: "DS-AERO-NVY-425",
          options: { grip_size: '4.25"' },
        },
        availableStock: 7,
      })
    );

    expect(html).toContain("Skill Level");
    expect(html).toContain("Advanced / Pro");
    expect(html).toContain("Playstyle");
    expect(html).toContain("Control");
    expect(html).toContain("DS-AERO-NVY-425");
    expect(html).toContain("7 in stock");
  });

  it("gracefully omits null skill_level and playstyle rows for non-paddle gear", () => {
    const html = renderToStaticMarkup(
      React.createElement(ProductSpecifications, {
        skillLevel: null,
        playstyle: null,
        selectedVariant: {
          title: "6-Pack Optic Lime",
          sku: "DS-BALL-PRO40",
          options: {},
        },
        availableStock: 0,
      })
    );

    expect(html).not.toContain("Skill Level");
    expect(html).not.toContain("Playstyle");
    expect(html).not.toContain("Grip Size");
    expect(html).toContain("DS-BALL-PRO40");
    expect(html).toContain("Out of stock");
  });
});
