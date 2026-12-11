# Dynamic Storefront Category Nav & Instant Catalog Filters Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the storefront desktop and mobile navbars dynamically list active Admin categories and make `/products` category/sort/in-stock filters navigate immediately and stay in sync with URL params.

**Architecture:** Extract pure helper functions for building nav links (`buildStoreNavLinks`) and filter URLs (`buildProductsFilterHref`) so both can be unit-tested in Node with Vitest. Update `Navbar.tsx` to stream `LiveCategoryNav` inside `<Suspense>` using `await io()` + `listCategories({ activeOnly: true })`, and update `ProductFilters.tsx` + `products/page.tsx` so select/checkbox changes push the new URL immediately and state resets cleanly on URL navigation.

**Tech Stack:** Next.js 16 App Router (`await io()`, `<Suspense>`), React 19, TypeScript, Tailwind CSS, Vitest (`environment: "node"`).

**Spec:** [2026-12-11-dynamic-category-nav-and-filters-design.md](file:///c:/dev/pickleball-store/docs/superpowers/specs/2026-12-11-dynamic-category-nav-and-filters-design.md)

## Global Constraints
- Next.js App Router with `await io()` + `<Suspense>` boundaries for dynamic server data in `src/components/layout/Navbar.tsx`.
- Keep existing `listCategories({ activeOnly: true })` and `listStorefrontProducts` service behavior unchanged.
- Do not modify Admin category management, database schema, `PaddleDiscoveryFilters`, or `PaddleQuiz`.
- All new unit tests live under `tests/unit/*.test.ts` and run in Vitest `node` environment (`npm test`).

## Review Focus
- Empty active categories list in DB: navbar still renders `Shop All` without crashing or showing an empty nav.
- Category slug with special characters: `encodeURIComponent(c.slug)` produces valid `/products?category=...` links.
- Switching category from the dropdown while text search, sort, `inStock`, `level`, or `playstyle` is active: `buildProductsFilterHref` preserves all active filters instead of dropping them.
- Navigating from a navbar category link while already on `/products`: `ProductFilters` dropdown updates to match the new `category` URL param instead of keeping stale `useState`.
- Clearing category back to `"All Categories"` (`""`): `category` param is omitted from the URL so `/products` shows all products.

---

### Task 1: Dynamic Storefront Category Navbar

**Files:**
- Modify: `src/components/layout/nav-links.ts:1-22`
- Modify: `src/components/layout/Navbar.tsx:1-129`
- Test: `tests/unit/storefront-nav-links.test.ts`

**Interfaces:**
- Produces:
  - `buildStoreNavLinks(categories: ReadonlyArray<Pick<Category, "name" | "slug">>): NavLinkItem[]` in `src/components/layout/nav-links.ts`
  - `STORE_NAV_LINKS: readonly NavLinkItem[]` (fallback containing `[{ href: "/products", label: "Shop All" }]`) in `src/components/layout/nav-links.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/storefront-nav-links.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/storefront-nav-links.test.ts`
Expected: FAIL because `buildStoreNavLinks` is not exported from `@/components/layout/nav-links`.

- [ ] **Step 3: Implement `buildStoreNavLinks` and update `STORE_NAV_LINKS` in `src/components/layout/nav-links.ts`**

Keep `ADMIN_NAV_LINKS` intact. Update `STORE_NAV_LINKS` to `[{ href: "/products", label: "Shop All" }]` as the safe fallback, and export `buildStoreNavLinks(categories: ReadonlyArray<Pick<Category, "name" | "slug">>): NavLinkItem[]` returning `Shop All` followed by `{ href: `/products?category=${encodeURIComponent(c.slug)}`, label: c.name }` for each category.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/storefront-nav-links.test.ts`
Expected: PASS (2 tests passed).

- [ ] **Step 5: Update `src/components/layout/Navbar.tsx` to stream `LiveCategoryNav`**

Add `async function LiveCategoryNav()` in `src/components/layout/Navbar.tsx` that calls `await io()`, fetches `await listCategories({ activeOnly: true })`, builds `links = buildStoreNavLinks(categories)`, and renders `<MobileNavMenu links={links} />`, the `CourtLab PH` logo `<Link href="/">`, and the desktop `<nav>` mapping `links`. Wrap `<LiveCategoryNav />` in `<Suspense>` inside `Navbar()` with a fallback that renders `<MobileNavMenu links={STORE_NAV_LINKS} />`, the logo `<Link href="/">`, and the `Shop All` desktop `<nav>` link.

- [ ] **Step 6: Verify typecheck and lint**

Run: `npm run typecheck; npm run lint`
Expected: Exit code 0 with no TypeScript or ESLint errors.

- [ ] **Step 7: Commit**

```bash
git add tests/unit/storefront-nav-links.test.ts src/components/layout/nav-links.ts src/components/layout/Navbar.tsx
git commit -m "feat: load storefront navbar categories dynamically from database"
```

---

### Task 2: Instant Catalog Filters & URL State Sync

**Files:**
- Create: `src/lib/utils/product-filter-url.ts`
- Modify: `src/components/storefront/ProductFilters.tsx:1-130`
- Modify: `src/app/(storefront)/products/page.tsx:53-62`
- Test: `tests/unit/product-filter-url.test.ts`

**Interfaces:**
- Produces:
  - `ProductFilterUrlParams` and `buildProductsFilterHref(params: ProductFilterUrlParams): string` in `src/lib/utils/product-filter-url.ts`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/product-filter-url.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/product-filter-url.test.ts`
Expected: FAIL because `@/lib/utils/product-filter-url` does not exist.

- [ ] **Step 3: Implement `buildProductsFilterHref` in `src/lib/utils/product-filter-url.ts`**

Export `ProductFilterUrlParams` (`{ query?: string; category?: string; sort?: string; inStock?: boolean; level?: string; playstyle?: string }`) and `buildProductsFilterHref(params: ProductFilterUrlParams): string` using `URLSearchParams` in the order `q` (trimmed), `category`, `sort` (omitted when `"newest"`), `inStock` (`"true"` when truthy), `level`, `playstyle`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/product-filter-url.test.ts`
Expected: PASS (3 tests passed).

- [ ] **Step 5: Update `src/components/storefront/ProductFilters.tsx` and `src/app/(storefront)/products/page.tsx`**

1. In `src/components/storefront/ProductFilters.tsx`:
   - Add a `navigateWith(next: Partial<ProductFilterUrlParams>)` helper that calls `router.push(buildProductsFilterHref({ query, category, sort, inStock, level: initialLevel, playstyle: initialPlaystyle, ...next }))`.
   - Use `navigateWith({})` in `applyFilters(e)`.
   - In the Category `<select>` `onChange`, call `setCategory(nextCategory)` and `navigateWith({ category: nextCategory })` immediately.
   - In the Sort `<select>` `onChange`, call `setSort(nextSort)` and `navigateWith({ sort: nextSort })` immediately.
   - In the "In stock only" `<input type="checkbox">` `onChange`, call `setInStock(nextInStock)` and `navigateWith({ inStock: nextInStock })` immediately.
2. In `src/app/(storefront)/products/page.tsx`:
   - Pass a `key` prop to `<ProductFilters>` built from `filters.query`, `filters.categorySlug`, `filters.sort`, and `Boolean(filters.inStockOnly)` so navigating via navbar links resets `ProductFilters` state to match the URL.

- [ ] **Step 6: Verify full test suite, typecheck, and lint**

Run: `npm test; npm run typecheck; npm run lint`
Expected: All unit tests pass, and `typecheck` and `lint` exit with code 0.

- [ ] **Step 7: Commit**

```bash
git add tests/unit/product-filter-url.test.ts src/lib/utils/product-filter-url.ts src/components/storefront/ProductFilters.tsx src/app/(storefront)/products/page.tsx
git commit -m "feat: apply catalog category, sort, and stock filters immediately"
```
