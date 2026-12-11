# Dynamic Storefront Category Nav & Instant Catalog Filters

**Size:** Small change

## Intent & Why
Categories created or edited in Admin currently don't work cleanly on the storefront: hardcoded slugs in the navbar (`pickleball-balls`, `bags-accessories`) lead to empty catalog pages when Admin categories have different slugs, and selecting a category in the `/products` dropdown doesn't filter until clicking **Apply** (nor does it stay in sync with navbar navigation).

## Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Storefront desktop and mobile navbars show **Shop All** followed by active Admin categories in `sort_order`.
  - Selecting a category (or changing sort / "In stock only") in `/products` filters immediately without needing to click **Apply**.
  - `ProductFilters` stays in sync with URL search params when navigating via navbar links.
- **Non-goals:**
  - Changing Admin category management, database schema, or `PaddleDiscoveryFilters` / `PaddleQuiz`.
- **Anti-goals:**
  - Hardcoded category slug mappings that drift from Admin categories, or client-side fetching flicker in the navbar.

## Constraints
- Next.js App Router with `await io()` + `<Suspense>` boundaries for dynamic server data in `Navbar.tsx`.
- Keep existing `listCategories({ activeOnly: true })` and `listStorefrontProducts` service behavior.

## Approaches
1. **Server-loaded `<Suspense>` category nav + instant filter navigation (Chosen):** Add an async `LiveCategoryNav` inside `Navbar.tsx` (wrapped in `<Suspense>`) calling `listCategories({ activeOnly: true })` to feed both the desktop `<nav>` and `MobileNavMenu`. Update `ProductFilters.tsx` to navigate via `router.push` immediately on select/checkbox changes and sync state with URL props. Chosen because it matches existing `Navbar.tsx` patterns (`LiveStoreShippingNote`, `AuthNavLinks`) with zero client flicker or extra API routes.
2. **Client-fetched navbar categories:** Fetch active categories on mount from a new API route or browser Supabase client. Rejected because it adds a network round-trip, a loading pop-in on every page, and an unnecessary endpoint.

## Decided Behavior
- Navbar shows **Shop All** (`/products`) plus active categories (`/products?category=<slug>`) from the database.
- Picking a category in the `/products` dropdown filters the product list immediately on change; **Apply** and **Reset** remain for text search and clearing all filters.

## Left to the Builder
- Exact `<Suspense>` fallback markup in `Navbar.tsx` (e.g., showing `Shop All` while streaming) and whether `MobileNavMenu` is rendered inside `LiveCategoryNav` or receives links alongside the desktop nav.
- Syncing `ProductFilters` state with `initial*` props (e.g., keying `ProductFilters` by search params in `products/page.tsx` or syncing on prop change).
