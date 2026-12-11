import { describe, expect, it } from "vitest";
import { buildStoreNavLinks, STORE_NAV_LINKS } from "@/components/layout/nav-links";

describe("buildStoreNavLinks", () => {
  it("always starts with Shop All even when categories are empty", () => {
    expect(buildStoreNavLinks([])).toEqual([
      { href: "/products", label: "Shop All" },
    ]);
    expect(STORE_NAV_LINKS).toEqual([
      { href: "/products", label: "Shop All" },
    ]);
  });

  it("appends active categories in order with encoded category query params", () => {
    const links = buildStoreNavLinks([
      { name: "Paddles", slug: "paddles" },
      { name: "Bags", slug: "bags" },
      { name: "Balls & Gear", slug: "balls & gear" },
    ]);

    expect(links).toEqual([
      { href: "/products", label: "Shop All" },
      { href: "/products?category=paddles", label: "Paddles" },
      { href: "/products?category=bags", label: "Bags" },
      { href: "/products?category=balls%20%26%20gear", label: "Balls & Gear" },
    ]);
  });
});
