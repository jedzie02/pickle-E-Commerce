export interface NavLinkItem {
  readonly href: string;
  readonly label: string;
}

export const STORE_NAV_LINKS: readonly NavLinkItem[] = [
  { href: "/products", label: "Shop All" },
  { href: "/products?category=pickleball-paddles", label: "Paddles" },
  { href: "/products?category=pickleball-balls", label: "Balls" },
  { href: "/products?category=bags-accessories", label: "Bags & Gear" },
];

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
