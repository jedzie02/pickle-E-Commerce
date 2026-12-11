import type { Category } from "@/types/domain.types";

export interface NavLinkItem {
  readonly href: string;
  readonly label: string;
}

export const STORE_NAV_LINKS: readonly NavLinkItem[] = [
  { href: "/products", label: "Shop All" },
];

export function buildStoreNavLinks(
  categories: ReadonlyArray<Pick<Category, "name" | "slug">>
): NavLinkItem[] {
  return [
    { href: "/products", label: "Shop All" },
    ...categories.map((category) => ({
      href: `/products?category=${encodeURIComponent(category.slug)}`,
      label: category.name,
    })),
  ];
}

export const ADMIN_NAV_LINKS: readonly NavLinkItem[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/settings", label: "Settings" },
];
