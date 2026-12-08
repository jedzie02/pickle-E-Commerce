# Pickleball E-commerce System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a production-ready, single-store Philippine pickleball e-commerce web application (customer storefront + admin dashboard) in 14 incremental, mentored phases.

**Architecture:** Layered Next.js App Router architecture (`src/app/` UI -> `src/components/` reusable UI -> `src/lib/services/` business logic -> `src/lib/supabase/` & `src/lib/stripe/` -> Supabase PostgreSQL + RLS + Storage). Server Components are used by default; all pricing, cart hydration, stock reservation, and Stripe payment verification execute strictly server-side with money stored in integer PHP centavos.

**Tech Stack:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, Zod, Supabase (`@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL, Storage), Stripe (`stripe`), Vitest (`vitest`). Package manager: `npm` (Node `v24.18.0`, npm `11.16.0`, Git `2.56.0`).

**Spec:** [srs-and-architecture-design.md](file:///C:/Users/jedrik/.gemini/antigravity/brain/2ff60ad5-9e21-4f76-bde2-2c908b25764b/srs-and-architecture-design.md)

## Global Constraints

- Single physical pickleball retail business in the Philippines; currency is PHP (`₱`), stored as integer centavos (`price_centavos`, `100` centavos = `₱1.00`).
- Assumed defaults from Spec §2.11 (pending final confirmation): Stripe in test mode behind `payment.service.ts`, login required at checkout (anonymous browsing/cart allowed), flat/zone PH shipping fee in `shipping.service.ts`, delivery-only in MVP, VAT-inclusive PHP prices.
- Database strictly uses the 10 core tables (`profiles`, `categories`, `products`, `product_images`, `product_variants`, `shipping_addresses`, `orders`, `order_items`, `payments`, `inventory_transactions`) with Row Level Security (RLS) enabled on every table.
- Uniform Default Variant rule: every product has at least one row in `product_variants` (`is_default = true` for simple items) so cart, orders, and inventory always reference `variant_id`.
- Never trust client-supplied prices, quantities, shipping fees, or payment statuses; never expose `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, or `SUPABASE_SERVICE_ROLE_KEY` to the browser.
- Build incrementally phase-by-phase: explain new concepts in plain English at the start of each phase and wait for developer review before moving to the next phase.

## Review Focus

1. **Concurrent checkout for last unit in stock:** Two parallel requests claiming the final 1 available unit must yield exactly 1 reserved order and 1 insufficient-stock rejection (`Task 8`).
2. **Cart tampering & stale catalog state:** Client submitting negative/fractional quantities, fake prices, or deactivated product variants must be blocked/recomputed server-side (`Task 7`).
3. **Duplicate or forged Stripe webhooks:** Invalid `Stripe-Signature` headers must return HTTP `400`, and replaying an already-processed `event.id` must be a safe no-op with zero double stock deduction (`Task 10`).
4. **Privilege escalation & cross-customer access:** Non-admin users hitting `/admin/*` or trying to mutate `profiles.role`, and customers requesting another user's order ID, must be rejected (`Task 2`, `Task 8`).
5. **Abandoned unpaid reservation lock:** Unpaid orders older than 30 minutes (`checkout.session.expired` or elapsed `reserved_until`) must release `reserved_quantity` back to available stock (`Task 10`).

---

### Task 1 (Phase 1): Project Architecture & Database Schema

**Learning Focus:** Next.js App Router layout, environment variable boundaries (`NEXT_PUBLIC_` vs server-only), PostgreSQL constraints, RLS, and `centavos` integer math.

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.env.example`, `.gitignore`
- Create: `src/types/domain.types.ts`, `src/types/database.types.ts`
- Create: `src/lib/utils/currency.ts`, `src/lib/utils/slug.ts`
- Create: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`
- Create: `supabase/migrations/0001_initial_schema.sql`, `supabase/migrations/0002_rls_policies.sql`, `supabase/migrations/0003_inventory_rpc.sql`
- Test: `tests/unit/currency.test.ts`

**Interfaces:**
- Produces:
  - `UserRole`, `OrderStatus`, `PaymentStatus`, `InventoryTxType`, `CartLineInput`, `ProductFilterInput`, `ShippingAddressInput`, `CreateOrderInput` in `src/types/domain.types.ts`
  - `formatPhp(centavos: number): string`, `pesosToCentavos(pesos: number): number` in `src/lib/utils/currency.ts`
  - `createBrowserSupabaseClient()`, `createServerSupabaseClient()`, `createAdminSupabaseClient()` in `src/lib/supabase/*`

- [ ] **Step 1: Scaffold Next.js App Router + TypeScript + Tailwind + Vitest + shadcn/ui**
  Run `npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-npm` (or initialize in temp and move if directory has `docs/`), install `@supabase/supabase-js`, `@supabase/ssr`, `stripe`, `zod`, `lucide-react`, and dev dependency `vitest`. Initialize `npx shadcn@latest init -d`.

- [ ] **Step 2: Write the failing currency utility test**
  ```ts
  // tests/unit/currency.test.ts
  import { describe, expect, it } from "vitest";
  import { formatPhp, pesosToCentavos } from "@/lib/utils/currency";

  describe("currency utilities", () => {
    it("formats centavos as PHP currency", () => {
      expect(formatPhp(450050)).toBe("₱4,500.50");
      expect(formatPhp(0)).toBe("₱0.00");
    });
    it("converts pesos to integer centavos without float drift", () => {
      expect(pesosToCentavos(1499.99)).toBe(149999);
      expect(() => pesosToCentavos(-10)).toThrow();
    });
  });
  ```

- [ ] **Step 3: Run test to verify it fails**
  Run: `npx vitest run tests/unit/currency.test.ts`
  Expected: FAIL with module not found `@/lib/utils/currency`.

- [ ] **Step 4: Implement domain types, Supabase clients, and currency/slug utilities**
  Implement `formatPhp(centavos: number): string` and `pesosToCentavos(pesos: number): number` in `src/lib/utils/currency.ts`, `slugify(text: string): string` in `src/lib/utils/slug.ts`, core TypeScript unions/interfaces in `src/types/domain.types.ts`, and `client.ts` / `server.ts` / `admin.ts` in `src/lib/supabase/`.

- [ ] **Step 5: Run currency test to verify it passes**
  Run: `npx vitest run tests/unit/currency.test.ts`
  Expected: PASS (2 tests).

- [ ] **Step 6: Write SQL migrations for 10 tables, RLS policies, and atomic inventory RPCs**
  Write `supabase/migrations/0001_initial_schema.sql` (all 10 tables from Spec §4.2 with `CHECK` constraints, `UNIQUE` keys, indexes, and `handle_new_user()` profile trigger), `0002_rls_policies.sql` (RLS enabled on all 10 tables + `is_admin()` helper), and `0003_inventory_rpc.sql` (`reserve_order_stock`, `confirm_order_payment`, `release_order_reservation`). Explain migrations to user and run them in Supabase SQL Editor / CLI.

- [ ] **Step 7: Verify TypeScript build and commit**
  Run: `npx tsc --noEmit`
  Expected: Exit code 0.
  Commit: `git init && git add . && git commit -m "chore: phase 1 project setup and database schema"`

---

### Task 2 (Phase 2): Authentication & User Roles

**Learning Focus:** Cookies vs JWTs, `@supabase/ssr` middleware token refresh, Server Actions, and defending admin routes server-side (not just hiding UI links).

**Files:**
- Create: `src/middleware.ts`
- Create: `src/lib/services/auth.service.ts`
- Create: `src/lib/validators/auth.validator.ts`
- Create: `src/app/(auth)/login/page.tsx`, `src/app/(auth)/register/page.tsx`
- Create: `src/app/actions/auth.actions.ts`
- Create: `src/app/admin/layout.tsx`
- Test: `tests/unit/auth-guards.test.ts`

**Interfaces:**
- Consumes: `createServerSupabaseClient()` (`Task 1`), `UserRole` (`Task 1`)
- Produces:
  - `getCurrentUserWithProfile(): Promise<{ userId: string; email: string; role: UserRole; fullName: string | null } | null>`
  - `requireCustomer(): Promise<{ userId: string; email: string; role: UserRole }>`
  - `requireAdmin(): Promise<{ userId: string; email: string; role: 'admin' }>`

- [ ] **Step 1: Write the failing auth guard test**
  ```ts
  // tests/unit/auth-guards.test.ts
  import { describe, expect, it } from "vitest";
  import { assertRole } from "@/lib/services/auth.service";

  describe("auth role guard", () => {
    it("allows admin role when admin is required", () => {
      expect(() => assertRole("admin", "admin")).not.toThrow();
    });
    it("throws UnauthorizedError when customer attempts admin access", () => {
      expect(() => assertRole("customer", "admin")).toThrow(/Forbidden/i);
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/auth-guards.test.ts`
  Expected: FAIL (`assertRole` not found).

- [ ] **Step 3: Implement `auth.service.ts`, `auth.validator.ts`, `middleware.ts`, and auth pages**
  Implement `assertRole(actual: UserRole, required: UserRole): void`, `getCurrentUserWithProfile`, `requireCustomer`, `requireAdmin` in `src/lib/services/auth.service.ts`. Configure `src/middleware.ts` to refresh Supabase SSR cookies and redirect unauthenticated users away from `/account/*` and `/admin/*`. Protect `src/app/admin/layout.tsx` with `await requireAdmin()`.

- [ ] **Step 4: Run test & typecheck to verify pass**
  Run: `npx vitest run tests/unit/auth-guards.test.ts && npx tsc --noEmit`
  Expected: PASS, 0 TS errors.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 2 authentication and role guards"`

---

### Task 3 (Phase 3): Product Categories & Product Management

**Learning Focus:** Relational foreign keys (`products.category_id -> categories.id`), Zod validation on Server Actions, and why `is_active` soft-deactivation protects historical orders.

**Files:**
- Create: `src/lib/validators/catalog.validator.ts`
- Create: `src/lib/services/category.service.ts`
- Create: `src/lib/services/product.service.ts`
- Create: `src/app/actions/catalog.actions.ts`
- Create: `src/app/admin/categories/page.tsx`, `src/app/admin/products/page.tsx`, `src/app/admin/products/new/page.tsx`, `src/app/admin/products/[id]/page.tsx`
- Create: `src/components/admin/CategoryForm.tsx`, `src/components/admin/ProductForm.tsx`
- Test: `tests/unit/catalog-validator.test.ts`

**Interfaces:**
- Consumes: `requireAdmin()` (`Task 2`), `pesosToCentavos()`, `slugify()` (`Task 1`)
- Produces:
  - `listCategories(options?: { activeOnly?: boolean }): Promise<Category[]>`
  - `createCategory(input: CategoryInput): Promise<Category>`
  - `updateCategory(id: string, input: Partial<CategoryInput>): Promise<Category>`
  - `listAdminProducts(): Promise<ProductWithCategory[]>`
  - `createProduct(input: ProductInput): Promise<Product>` (automatically creates 1 default `product_variants` row)
  - `updateProduct(id: string, input: Partial<ProductInput>): Promise<Product>`

- [ ] **Step 1: Write failing Zod catalog validation tests**
  ```ts
  // tests/unit/catalog-validator.test.ts
  import { describe, expect, it } from "vitest";
  import { productInputSchema } from "@/lib/validators/catalog.validator";

  describe("productInputSchema", () => {
    it("rejects negative prices and empty names", () => {
      const res = productInputSchema.safeParse({ name: "", categoryId: "bad", basePricePesos: -50 });
      expect(res.success).toBe(false);
    });
    it("accepts valid pickleball paddle input", () => {
      const res = productInputSchema.safeParse({
        name: "Joola Perseus 16mm",
        categoryId: "550e8400-e29b-41d4-a716-446655440000",
        basePricePesos: 12500,
        isActive: true,
      });
      expect(res.success).toBe(true);
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/catalog-validator.test.ts`
  Expected: FAIL (`productInputSchema` not found).

- [ ] **Step 3: Implement `catalog.validator.ts`, `category.service.ts`, `product.service.ts`, and Admin CRUD UI**
  Create category/product services ensuring every `createProduct` inserts a default row into `product_variants` (`is_default = true`) so simple products work uniformly. Build Admin category and product management pages using shadcn/ui forms and tables.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/catalog-validator.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 3 admin categories and products crud"`

---

### Task 4 (Phase 4): Product Variations & Image Management

**Learning Focus:** JSONB variation attributes (`{"grip_size": "4 1/4\"", "color": "Black"}`), unique SKU constraints, and file uploads to Supabase Storage with public read / admin-only write policies.

**Files:**
- Modify: `src/lib/services/product.service.ts`
- Modify: `src/lib/validators/catalog.validator.ts`
- Modify: `src/app/actions/catalog.actions.ts`
- Modify: `src/app/admin/products/[id]/page.tsx`
- Create: `supabase/migrations/0004_storage_bucket.sql`
- Create: `src/components/admin/VariantManager.tsx`, `src/components/admin/ImageUploader.tsx`
- Test: `tests/unit/variant-validator.test.ts`

**Interfaces:**
- Consumes: `requireAdmin()`, `Product`, `ProductVariant`, `ProductImage`
- Produces:
  - `upsertVariant(productId: string, input: VariantInput): Promise<ProductVariant>`
  - `addProductImage(productId: string, file: File, isPrimary?: boolean): Promise<ProductImage>`
  - `deleteProductImage(imageId: string): Promise<void>`

- [ ] **Step 1: Write failing variant validator test**
  Test `variantInputSchema` in `tests/unit/variant-validator.test.ts` ensuring SKU is trimmed/non-empty, `pricePesos >= 0`, `stockQuantity` is a non-negative integer, and `options` is a valid string-to-string record.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/variant-validator.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Create storage bucket migration and implement variant + image services & UI**
  Add `product-images` public bucket + admin upload/delete Storage RLS policy in `0004_storage_bucket.sql`. Add `upsertVariant`, `addProductImage`, `deleteProductImage` to `product.service.ts` and wire `VariantManager` + `ImageUploader` on `/admin/products/[id]`.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/variant-validator.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add supabase/ src/ tests/ && git commit -m "feat: phase 4 product variations and supabase storage images"`

---

### Task 5 (Phase 5): Inventory & Stock Management

**Learning Focus:** Difference between physical `stock_quantity` and `reserved_quantity`, append-only audit ledgers (`inventory_transactions`), and why inventory should never be edited silently without a reason.

**Files:**
- Create: `src/lib/services/inventory.service.ts`
- Create: `src/lib/validators/inventory.validator.ts`
- Create: `src/app/actions/inventory.actions.ts`
- Create: `src/app/admin/inventory/page.tsx`
- Create: `src/components/admin/StockAdjustmentDialog.tsx`
- Test: `tests/unit/inventory-math.test.ts`

**Interfaces:**
- Consumes: `requireAdmin()`, `ProductVariant`, `InventoryTransaction`
- Produces:
  - `getAvailableStock(variant: { stock_quantity: number; reserved_quantity: number }): number`
  - `adjustStock(input: StockAdjustmentInput, adminUserId: string): Promise<ProductVariant>`
  - `listInventoryLedger(variantId?: string): Promise<InventoryTransaction[]>`

- [ ] **Step 1: Write failing inventory math & validation tests**
  ```ts
  // tests/unit/inventory-math.test.ts
  import { describe, expect, it } from "vitest";
  import { getAvailableStock } from "@/lib/services/inventory.service";
  import { stockAdjustmentSchema } from "@/lib/validators/inventory.validator";

  describe("inventory helpers", () => {
    it("computes available stock safely clamped at zero", () => {
      expect(getAvailableStock({ stock_quantity: 10, reserved_quantity: 3 })).toBe(7);
      expect(getAvailableStock({ stock_quantity: 2, reserved_quantity: 5 })).toBe(0);
    });
    it("requires a non-empty reason and non-zero integer delta", () => {
      expect(stockAdjustmentSchema.safeParse({ variantId: "id", delta: 0, reason: "" }).success).toBe(false);
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/inventory-math.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `inventory.service.ts`, `inventory.validator.ts`, and `/admin/inventory`**
  Implement `getAvailableStock`, `adjustStock` (updates `product_variants.stock_quantity` ensuring it never drops below `reserved_quantity` and inserts an `inventory_transactions` row), and `listInventoryLedger`. Build `/admin/inventory` table + `StockAdjustmentDialog`.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/inventory-math.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 5 inventory tracking and audit ledger"`

---

### Task 6 (Phase 6): Customer Storefront & Product Browsing

**Learning Focus:** React Server Components vs Client Components, URL search params (`?category=paddles&sort=price_asc&q=carbon`) for shareable filters, and `getAvailableStock` display states.

**Files:**
- Modify: `src/lib/services/product.service.ts` (add `listStorefrontProducts`, `getProductBySlug`)
- Create: `src/components/layout/Navbar.tsx`, `src/components/layout/Footer.tsx`
- Create: `src/components/storefront/ProductCard.tsx`, `src/components/storefront/ProductFilters.tsx`, `src/components/storefront/VariantSelector.tsx`
- Create: `src/app/(storefront)/layout.tsx`, `src/app/(storefront)/page.tsx`, `src/app/(storefront)/products/page.tsx`, `src/app/(storefront)/products/[slug]/page.tsx`
- Test: `tests/unit/storefront-query.test.ts`

**Interfaces:**
- Consumes: `listCategories({ activeOnly: true })`, `getAvailableStock()`, `formatPhp()`
- Produces:
  - `listStorefrontProducts(filters: ProductFilterInput): Promise<ProductListItem[]>`
  - `getProductBySlug(slug: string): Promise<ProductDetail | null>`

- [ ] **Step 1: Write failing storefront filter normalization test**
  Test `normalizeProductFilters(rawParams)` in `tests/unit/storefront-query.test.ts` verifying default sorting (`newest`), valid sort whitelist (`price_asc`, `price_desc`, `newest`), and trimmed search query.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/storefront-query.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement storefront queries and pages**
  Add `listStorefrontProducts` and `getProductBySlug` (filtering `is_active = true` on both product and category). Build landing page, `/products` catalog with search/filter/sort, and `/products/[slug]` with multi-image gallery and interactive `VariantSelector` Client Component.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/storefront-query.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 6 customer storefront and product detail"`

---

### Task 7 (Phase 7): Shopping Cart (Hybrid Client IDs + Server Validation)

**Learning Focus:** Why storing prices in `localStorage` is a security vulnerability, React Context / custom hooks for browser cart state, and server-side cart hydration.

**Files:**
- Create: `src/lib/services/cart.service.ts`
- Create: `src/lib/validators/cart.validator.ts`
- Create: `src/app/actions/cart.actions.ts`
- Create: `src/components/cart/CartProvider.tsx`, `src/components/cart/CartDrawer.tsx`, `src/components/cart/CartItemRow.tsx`
- Create: `src/app/(storefront)/cart/page.tsx`
- Test: `tests/unit/cart-service.test.ts`

**Interfaces:**
- Consumes: `CartLineInput`, `getAvailableStock()` (`Task 5`), `formatPhp()` (`Task 1`)
- Produces:
  - `validateAndHydrateCart(items: CartLineInput[], clientKnownPrices?: Record<string, number>): Promise<CartValidationResult>`
  - `useCart()` context hook (browser state storing ONLY `{ variantId, quantity }`)

- [ ] **Step 1: Write failing cart validation tests (covers Review Focus #2)**
  ```ts
  // tests/unit/cart-service.test.ts
  import { describe, expect, it } from "vitest";
  import { evaluateCartItem } from "@/lib/services/cart.service";

  describe("cart server validation", () => {
    it("marks inactive products as unavailable and excludes from payable subtotal", () => {
      const item = evaluateCartItem(
        { variantId: "v1", quantity: 2 },
        { id: "v1", is_active: false, product_is_active: true, price_centavos: 100000, stock_quantity: 5, reserved_quantity: 0, title: "4 1/4", product_name: "Paddle", sku: "SKU1" }
      );
      expect(item.status).toBe("unavailable");
      expect(item.lineTotalCentavos).toBe(0);
    });
    it("clamps or flags quantity exceeding available stock and detects price changes", () => {
      const item = evaluateCartItem(
        { variantId: "v1", quantity: 5 },
        { id: "v1", is_active: true, product_is_active: true, price_centavos: 120000, stock_quantity: 3, reserved_quantity: 1, title: "4 1/4", product_name: "Paddle", sku: "SKU1" },
        100000
      );
      expect(item.status).toBe("insufficient_stock");
      expect(item.availableStock).toBe(2);
      expect(item.priceChanged).toBe(true);
    });
  });
  ```

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/cart-service.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `cart.service.ts`, `cart.validator.ts`, `CartProvider`, and `/cart` page**
  Enforce positive whole integers via `cartLineInputSchema` (`z.number().int().positive()`). Implement `evaluateCartItem` + `validateAndHydrateCart` querying fresh variant + product data from Supabase. Wire `CartProvider` to `VariantSelector`, `Navbar` cart badge, and `/cart` review page.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/cart-service.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 7 server-validated shopping cart"`

---

### Task 8 (Phase 8): Checkout, Shipping & Atomic Order Creation

**Learning Focus:** Database transactions and row-level locking via PostgreSQL RPCs (`reserve_order_stock`), snapshot columns (`order_items` & `shipping_address_snapshot`), and PH address validation.

**Files:**
- Create: `src/lib/validators/checkout.validator.ts`
- Create: `src/lib/services/shipping.service.ts`
- Create: `src/lib/services/order.service.ts`
- Create: `src/app/actions/checkout.actions.ts`
- Create: `src/app/(storefront)/checkout/page.tsx`
- Create: `src/components/checkout/ShippingAddressForm.tsx`, `src/components/checkout/OrderReview.tsx`
- Create: `src/app/(storefront)/account/page.tsx`, `src/app/(storefront)/account/orders/page.tsx`, `src/app/(storefront)/account/orders/[id]/page.tsx`
- Test: `tests/unit/shipping-and-order.test.ts`

**Interfaces:**
- Consumes: `requireCustomer()` (`Task 2`), `validateAndHydrateCart()` (`Task 7`), `reserve_order_stock` RPC (`Task 1`)
- Produces:
  - `calculateShippingFeeCentavos(province: string, subtotalCentavos: number): number`
  - `listSavedAddresses(userId: string): Promise<ShippingAddress[]>`
  - `saveShippingAddress(userId: string, input: ShippingAddressInput): Promise<ShippingAddress>`
  - `createPendingOrder(userId: string, input: CreateOrderInput): Promise<OrderWithItems>`
  - `listCustomerOrders(userId: string): Promise<OrderSummary[]>`
  - `getCustomerOrderById(userId: string, orderId: string): Promise<OrderWithItems | null>`

- [ ] **Step 1: Write failing shipping fee & order total calculation tests (covers Review Focus #1, #4)**
  Test `calculateShippingFeeCentavos` (e.g., Metro Manila `15000` centavos, Provincial `25000` centavos, free shipping threshold `>= 300000` centavos -> `0`), and test `assertOrderOwnership(orderUserId, requesterUserId)` throwing Forbidden when mismatched, plus `createPendingOrder` rejecting empty/invalid carts before calling RPC.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/shipping-and-order.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `shipping.service.ts`, `order.service.ts`, checkout UI & `/account/orders`**
  `createPendingOrder` re-validates the cart on the server, calculates shipping fee & total in centavos, and invokes Supabase RPC `create_order_with_reservation` (which atomically locks `product_variants`, increments `reserved_quantity`, inserts `orders` + `order_items` snapshots, sets `reserved_until = now() + 30 min`, and logs `reserve` in `inventory_transactions`).

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/shipping-and-order.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 8 checkout and atomic stock reservation"`

---

### Task 9 (Phase 9): Stripe Payment Integration (Checkout Session)

**Learning Focus:** Keeping `STRIPE_SECRET_KEY` strictly on the server, creating Stripe Checkout Sessions in `php` centavos with 30-minute expiry, and why `/checkout/success` must NOT trust query params to mark an order paid.

**Files:**
- Create: `src/lib/stripe/client.ts`
- Create: `src/lib/services/payment.service.ts`
- Modify: `src/app/actions/checkout.actions.ts` (chain `createPendingOrder` -> `createCheckoutSession`)
- Create: `src/app/(storefront)/checkout/success/page.tsx`, `src/app/(storefront)/checkout/cancel/page.tsx`
- Test: `tests/unit/payment-session.test.ts`

**Interfaces:**
- Consumes: `OrderWithItems` (`Task 8`), `stripe` SDK
- Produces:
  - `buildStripeLineItems(order: OrderWithItems)` (pure helper mapping `order_items` + shipping fee to Stripe `php` centavos)
  - `createCheckoutSession(order: OrderWithItems, customerEmail: string): Promise<{ sessionId: string; checkoutUrl: string }>`

- [ ] **Step 1: Write failing Stripe line-item mapping test**
  Test `buildStripeLineItems(order)` verifying currency is `'php'`, `unit_amount` matches `unit_price_centavos`, shipping fee is included as a line item when `> 0`, and sum of line items equals `order.total_centavos`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/payment-session.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `stripe/client.ts`, `createCheckoutSession`, and `/checkout/success` + `/checkout/cancel`**
  Create a `payments` row (`status = 'pending'`, `provider = 'stripe'`, `provider_session_id`), set `expires_at` to 30 minutes, pass `metadata: { order_id, order_number }`, and redirect browser to `checkoutUrl`. Success page reads real `orders.payment_status` from DB (displaying "Confirming payment..." until webhook completes).

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/payment-session.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 9 stripe checkout session integration"`

---

### Task 10 (Phase 10): Stripe Webhook & Payment Verification

**Learning Focus:** Cryptographic webhook signature verification (`stripe.webhooks.constructEvent` on raw request body), webhook idempotency (ignoring duplicate events), and converting reserved stock into deducted stock.

**Files:**
- Modify: `src/lib/services/payment.service.ts` (add `handleStripeWebhookEvent`)
- Modify: `src/lib/services/inventory.service.ts` (add `releaseExpiredReservations`)
- Create: `src/app/api/webhooks/stripe/route.ts`
- Test: `tests/unit/stripe-webhook.test.ts`

**Interfaces:**
- Consumes: `createAdminSupabaseClient()` (`Task 1`), `stripe` (`Task 9`), `confirm_order_payment` & `release_order_reservation` RPCs (`Task 1`)
- Produces:
  - `handleStripeWebhookEvent(rawBody: string, signature: string): Promise<{ received: boolean; eventId: string; duplicate?: boolean }>`
  - `releaseExpiredReservations(): Promise<number>`

- [ ] **Step 1: Write failing webhook verification & idempotency tests (covers Review Focus #3, #5)**
  Test `handleStripeWebhookEvent` with:
  1. Missing/invalid signature -> throws `WebhookSignatureError` (route returns HTTP `400`).
  2. Valid `checkout.session.completed` -> calls `confirm_order_payment` RPC once.
  3. Replayed event with already-recorded `last_webhook_event_id` -> returns `{ received: true, duplicate: true }` without calling `confirm_order_payment` again.
  4. Valid `checkout.session.expired` -> calls `release_order_reservation` RPC.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/stripe-webhook.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `/api/webhooks/stripe/route.ts`, `handleStripeWebhookEvent`, and `releaseExpiredReservations`**
  Read raw body via `await request.text()`, verify `Stripe-Signature` header, handle `checkout.session.completed`, `checkout.session.expired`, `payment_intent.payment_failed`, and `charge.refunded`. Add `releaseExpiredReservations` to sweep any unpaid orders past `reserved_until`.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/stripe-webhook.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 10 stripe webhook verification and stock release"`

---

### Task 11 (Phase 11): Admin Order & Shipping Management

**Learning Focus:** State-machine transitions (`pending -> processing -> shipped -> delivered` or `cancelled`), keeping `payment_status` separate from `order_status`, and enforcing restocking policies on cancellations/refunds.

**Files:**
- Modify: `src/lib/services/order.service.ts` (add `listAdminOrders`, `getAdminOrderById`, `updateOrderStatus`)
- Create: `src/lib/validators/order.validator.ts`
- Create: `src/app/actions/admin-order.actions.ts`
- Create: `src/app/admin/orders/page.tsx`, `src/app/admin/orders/[id]/page.tsx`
- Create: `src/components/admin/OrderStatusForm.tsx`, `src/components/admin/OrdersTable.tsx`
- Test: `tests/unit/order-state-machine.test.ts`

**Interfaces:**
- Consumes: `requireAdmin()` (`Task 2`), `release_order_reservation` (`Task 1`), `adjustStock` (`Task 5`)
- Produces:
  - `isValidOrderTransition(from: OrderStatus, to: OrderStatus): boolean`
  - `listAdminOrders(filters: AdminOrderFilter): Promise<OrderSummary[]>`
  - `updateOrderStatus(orderId: string, input: UpdateOrderStatusInput, adminUserId: string): Promise<OrderWithItems>`

- [ ] **Step 1: Write failing order transition tests**
  Test `isValidOrderTransition`: allows `processing -> shipped`, `shipped -> delivered`, `pending/processing -> cancelled`; rejects `delivered -> pending` or `cancelled -> shipped`.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/order-state-machine.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement admin order services, status/courier forms & filterable order queue**
  Support filters for Today's Orders, Pending/Upcoming, Completed, Cancelled, Refunded, and search by `order_number` / customer name. Support adding `shipping_courier` + `tracking_number` and optional restock toggle when handling cancellations/refunds.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/order-state-machine.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 11 admin order and shipping management"`

---

### Task 12 (Phase 12): Dashboard, Sales Reports & Customer Management

**Learning Focus:** SQL aggregation vs JS `.reduce()`, counting only verified `paid` revenue (excluding unpaid/refunded orders), and protecting customer PII in admin-only views.

**Files:**
- Create: `src/lib/services/customer.service.ts`
- Create: `src/lib/services/dashboard.service.ts`
- Create: `src/app/admin/page.tsx`, `src/app/admin/customers/page.tsx`, `src/app/admin/reports/page.tsx`
- Create: `src/components/admin/KpiCards.tsx`, `src/components/admin/SalesReportTable.tsx`
- Test: `tests/unit/dashboard-metrics.test.ts`

**Interfaces:**
- Consumes: `requireAdmin()`, `formatPhp()`, `orders`, `payments`, `product_variants`, `profiles`
- Produces:
  - `getDashboardMetrics(): Promise<DashboardMetrics>`
  - `getSalesReport(fromDate: string, toDate: string): Promise<SalesReportRow[]>`
  - `listCustomersWithStats(): Promise<CustomerSummary[]>`

- [ ] **Step 1: Write failing revenue aggregation tests**
  Test `computeRevenueMetrics(orders)` ensuring `paid` orders add to revenue while `unpaid`, `failed`, `expired`, and `refunded` orders are excluded.

- [ ] **Step 2: Run test to verify it fails**
  Run: `npx vitest run tests/unit/dashboard-metrics.test.ts`
  Expected: FAIL.

- [ ] **Step 3: Implement `dashboard.service.ts`, `customer.service.ts`, and admin pages**
  Build KPI cards (today's orders, paid revenue, pending shipments, low-stock variants), date-range sales reports, and customer directory.

- [ ] **Step 4: Run test & typecheck**
  Run: `npx vitest run tests/unit/dashboard-metrics.test.ts && npx tsc --noEmit`
  Expected: PASS.

- [ ] **Step 5: Commit**
  Commit: `git add src/ tests/ && git commit -m "feat: phase 12 admin dashboard, customers, and sales reports"`

---

### Task 13 (Phase 13): Validation, Error Handling, Loading States & Edge Cases

**Learning Focus:** Next.js App Router `loading.tsx`, `error.tsx`, `not-found.tsx` conventions, graceful empty states, and running expired reservation sweeps safely.

**Files:**
- Create: `src/app/(storefront)/loading.tsx`, `src/app/(storefront)/error.tsx`, `src/app/(storefront)/products/[slug]/not-found.tsx`
- Create: `src/app/admin/loading.tsx`, `src/app/admin/error.tsx`
- Modify: `src/app/(storefront)/products/[slug]/page.tsx` (trigger `releaseExpiredReservations()` opportunistically + clean `notFound()`)
- Modify: `src/app/(storefront)/cart/page.tsx`, `src/app/admin/orders/page.tsx` (polished empty states)

**Interfaces:**
- Consumes: `releaseExpiredReservations()` (`Task 10`)

- [ ] **Step 1: Audit all storefront and admin routes for missing loading/error/empty states**
  Verify every async Server Component route has a skeleton `loading.tsx`, friendly `error.tsx` reset boundary, and explicit empty state UI.

- [ ] **Step 2: Implement loading skeletons, error boundaries, and `not-found.tsx`**
  Wire `releaseExpiredReservations()` safely before checkout/product stock queries so stale unpaid orders never permanently block buyers even if a webhook was missed.

- [ ] **Step 3: Verify full TypeScript check and Next.js production build**
  Run: `npx tsc --noEmit && npm run build`
  Expected: Exit code 0 with zero build or type errors.

- [ ] **Step 4: Commit**
  Commit: `git add src/ && git commit -m "feat: phase 13 loading skeletons, error boundaries, and edge-case polish"`

---

### Task 14 (Phase 14): Testing & Production Preparation

**Learning Focus:** Full verification before release, checking client bundles for leaked secrets, verifying RLS policies, and Stripe CLI webhook end-to-end checklist.

**Files:**
- Create: `README.md` (setup, Supabase migration steps, Stripe CLI local webhook testing, production env checklist)
- Modify: `next.config.ts` (verify `images.remotePatterns` for Supabase Storage hostname)

- [ ] **Step 1: Run full automated test suite**
  Run: `npx vitest run`
  Expected: All unit & service tests pass with 0 failures.

- [ ] **Step 2: Run strict typecheck, lint, and production build**
  Run: `npx tsc --noEmit && npm run lint && npm run build`
  Expected: All pass cleanly.

- [ ] **Step 3: Security & environment leak audit**
  Search `src/` for any client-side reference to `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, or `SUPABASE_SERVICE_ROLE_KEY`, verify `.env.local` is gitignored, and confirm every table in `0001_initial_schema.sql` has `ENABLE ROW LEVEL SECURITY` in `0002_rls_policies.sql`.

- [ ] **Step 4: Final commit**
  Commit: `git add README.md next.config.ts && git commit -m "docs: phase 14 production checklist and verification"`
