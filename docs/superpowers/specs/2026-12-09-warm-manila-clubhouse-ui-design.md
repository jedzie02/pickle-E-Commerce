# Warm Manila Clubhouse UI Redesign — Design Spec

## Intent & Why
Transform **Dink & Smash PH** from a generic neutral/emerald storefront into the **Warm Manila Clubhouse** aesthetic selected during visual brainstorming: a welcoming, boutique Philippine pickleball pro-shop feel with warm sand surfaces, forest-green primary actions, and terracotta/clay accents.

## Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Apply the Warm Manila Clubhouse palette (`#FBF8F3` sand canvas, `#F5EFE6` warm hero/card tint, `#E7E5E4` stone borders, `#14532D` forest green primary actions, `#C2410C` terracotta/clay accents) consistently across Storefront, Catalog, Product Detail, Cart, Checkout, Account, Auth, and Layout (`Navbar`, `Footer`).
  - Upgrade the homepage (`/`) with a split hero featuring a live **Clubhouse Pick** spotlight card (pulled from featured/latest active products in Supabase — no mock data), a **Metro Manila vs. Provincial Shipping** clarity strip, and warm `rounded-2xl` category/product cards.
  - Preserve all existing server-side data flows, Next.js 16 `<Suspense>` + `await io()` boundaries, cart `useSyncExternalStore` behavior, and accessibility.
- **Non-Goals:**
  - Restyling `/admin/*` pages (admin keeps its clean high-density operational UI).
  - Adding new database tables, migrations, or payment/order logic changes.
- **Anti-Goals:**
  - Hardcoding mock/demo products in the hero spotlight or category tiles; all spotlight/category/product UI must render from live Supabase queries with graceful empty states.

## Constraints
- **Next.js 16 (`cacheComponents: true`) & React 19:** Keep `await io()` inside `<Suspense>` boundaries for any dynamic data, and avoid `useEffect` + `setState` patterns.
- **Zero Functional Regressions:** Keep all existing routes, links, `CartBadgeLink`, `VariantSelector`, `CheckoutForm`, and `npm run lint && npx vitest run && npm run build` passing.

## Approaches Considered
1. **CSS Theme Tokens + Targeted Component Restyle (Chosen):** Define Warm Manila Clubhouse CSS variables/tokens in `src/app/globals.css`, update `src/components/ui/button.tsx` & `card.tsx` defaults, restyle `Navbar`, `Footer`, `(storefront)/layout.tsx`, `(storefront)/page.tsx`, `ProductCard`, and warm-tint Cart/Checkout/Account/Auth surfaces.
   - *Trade-off:* Cleanest diff, zero runtime overhead, easy to maintain with Tailwind v4.
2. **Full Component Library Rewrite (e.g., Radix/MUI):** Unnecessary churn and risk of breaking existing form actions and tests.
3. **Homepage-Only Restyle:** Rejected because Cart, Checkout, and Account would feel visually disconnected from the storefront.

## Scope & File Targets
- **Theme & Primitives:** `src/app/globals.css`, `src/components/ui/button.tsx`, `src/components/ui/card.tsx`
- **Layout & Navigation:** `src/app/(storefront)/layout.tsx`, `src/components/layout/Navbar.tsx`, `src/components/layout/Footer.tsx`
- **Storefront & Catalog:** `src/app/(storefront)/page.tsx`, `src/components/storefront/ProductCard.tsx`, `src/components/storefront/ProductFilters.tsx`, `src/components/storefront/VariantSelector.tsx`, `src/app/(storefront)/products/page.tsx`, `src/app/(storefront)/products/[slug]/page.tsx`
- **Cart, Checkout, Account & Auth:** `src/components/cart/CartView.tsx`, `src/components/cart/CartBadgeLink.tsx`, `src/components/checkout/CheckoutForm.tsx`, `src/app/(storefront)/cart/page.tsx`, `src/app/(storefront)/checkout/page.tsx`, `src/app/(storefront)/account/**`, `src/app/(auth)/**`

## Open to Builder
- Exact spacing/border-radius tweaks (`rounded-2xl` on cards, `rounded-xl` on inputs/buttons) and responsive breakpoints while preserving mobile usability.
