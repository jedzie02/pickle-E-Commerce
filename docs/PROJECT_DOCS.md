# Dink & Smash PH — Project Documentation

Complete technical and developer documentation for the **Pickleball E-commerce System** (`pickleball-store`).

---

## 1. Project Overview

**Dink & Smash PH** is a single-store e-commerce web application built for a physical pickleball retail business operating in the **Philippines**.

- **Currency:** Philippine Peso (**PHP / ₱**), stored everywhere in the database as **integer centavos** (e.g., `₱4,999.00` = `499900`) to avoid floating-point rounding bugs.
- **User Roles:**
  - **Guest / Customer:** Browse catalog, filter/search products, choose variants (size, color, grip size), manage shopping cart, check out, pay online via Stripe, and (when signed in) view order history and manage profile.
  - **Admin / Store Owner:** Manage categories, products, variants, product images, inventory adjustments, orders, shipping tracking, customers, and sales reports.

### Technology Stack

| Layer | Technology | Version |
|---|---|---|
| Framework | Next.js (App Router, Turbopack, `cacheComponents`) | `16.5.1` |
| UI Library | React + TypeScript (strict) | `19.3.1` / `5.x` |
| Styling | Tailwind CSS v4 + custom shadcn-style primitives (`clsx`, `cva`, `tailwind-merge`) | `4.3.3` |
| Icons | Lucide React | `1.89.0` |
| Validation | Zod | `4.6.7` |
| Backend / Auth / DB / Storage | Supabase (`@supabase/ssr`, `@supabase/supabase-js`, PostgreSQL, RLS, Storage) | `0.12.7` / `2.120.0` |
| Payments | Stripe Checkout + Webhooks (`stripe` SDK) | `23.2.0` |
| Testing | Vitest | `5.1.2` |

---

## 2. Layered Architecture & Folder Structure

The codebase separates presentation, server actions, business logic, validation, and data access so that UI components stay thin and security rules live on the server.

```text
c:\dev\pickleball-store\
├── docs/
│   ├── PROJECT_DOCS.md                         # This documentation
│   └── superpowers/plans/                      # Original 14-phase implementation plan
├── supabase/
│   └── migrations/                             # Ordered SQL migrations (0001 → 0007)
├── src/
│   ├── proxy.ts                                # Next.js 16 request proxy (session refresh + route protection)
│   ├── app/
│   │   ├── (auth)/                             # Login & Register pages
│   │   ├── (storefront)/                       # Customer storefront, cart, checkout, account pages
│   │   ├── admin/                              # Admin dashboard & management pages
│   │   ├── actions/                            # Next.js Server Actions (form & button mutations)
│   │   └── api/webhooks/stripe/route.ts        # Stripe webhook HTTP endpoint
│   ├── components/
│   │   ├── ui/                                 # Reusable primitives (button, card, input, label)
│   │   ├── layout/                             # Navbar, Footer
│   │   ├── auth/                               # LoginForm, RegisterForm
│   │   ├── storefront/                         # ProductCard, ProductFilters, VariantSelector
│   │   ├── cart/                               # CartProvider, CartBadgeLink, CartView
│   │   ├── checkout/                           # CheckoutForm, ClearCartOnSuccess
│   │   └── admin/                              # Admin forms, tables, KPI cards, skeleton
│   ├── lib/
│   │   ├── services/                           # Server-side business logic & Supabase queries (10 services)
│   │   ├── validators/                         # Zod schemas for server-side validation (6 modules)
│   │   ├── supabase/                           # Browser, Server, and Service-Role clients
│   │   ├── stripe/                             # Server-only Stripe SDK client
│   │   └── utils/                              # Currency formatting (PHP centavos) & slug helpers
│   └── types/
│       ├── database.types.ts                   # Auto-generated Supabase PostgreSQL types
│       └── domain.types.ts                     # App-level interfaces & status union types
└── tests/                                      # Vitest unit tests (18 test files, 63 tests)
```

---

## 3. Application Routes

### Public & Customer Routes (`src/app/(storefront)/` & `src/app/(auth)/`)

| Route | Purpose | Access |
|---|---|---|
| `/` | Storefront landing page & featured products | Public |
| `/products` | Full catalog with category filter, search, price/sort controls | Public |
| `/products/[slug]` | Product detail page with image gallery, variant selector, live stock | Public |
| `/cart` | Shopping cart with server-verified prices & stock availability | Public |
| `/checkout` | Shipping address form & server-validated order creation → Stripe Checkout | Public (Guest or Signed-in) |
| `/checkout/success` | Order confirmation screen (clears local cart on success) | Public |
| `/checkout/cancel` | Cancelled payment screen (releases stock reservation if still pending) | Public |
| `/login` | Customer / Admin sign-in | Public |
| `/register` | New customer registration (always creates `customer` role) | Public |
| `/account` | Customer profile overview | Authenticated |
| `/account/orders` | Personal order history | Authenticated |
| `/account/orders/[id]` | Single order detail, items snapshot, payment & shipping tracking | Authenticated (own orders only) |

### Admin Dashboard Routes (`src/app/admin/`)

All `/admin/*` routes are protected by both `src/proxy.ts` and `src/app/admin/layout.tsx` (`requireAdmin()`).

| Route | Purpose |
|---|---|
| `/admin` | Dashboard KPIs (revenue, today's orders, pending orders, low stock alerts) |
| `/admin/categories` | Create, edit, toggle active, and delete product categories |
| `/admin/products` | List all products with status and category |
| `/admin/products/new` | Create a new product |
| `/admin/products/[id]` | Edit product details, manage variants (`VariantManager`), upload/order images (`ImageUploader`) |
| `/admin/inventory` | View stock levels, reserved counts, manual stock adjustments, and audit log |
| `/admin/orders` | Search and filter all store orders by order status and payment status |
| `/admin/orders/[id]` | Inspect full order details, update status, enter shipping courier/tracking, cancel/refund with optional restock |
| `/admin/customers` | View registered customers and order counts |
| `/admin/reports` | Sales history and revenue summaries by date range |

### API Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/webhooks/stripe` | `POST` | Receives signed Stripe webhook events (`checkout.session.completed`, `checkout.session.expired`, `payment_intent.payment_failed`, `charge.refunded`). Excluded from `proxy.ts` auth redirects. |

---

## 4. Services, Server Actions & Validators

### Services Layer (`src/lib/services/`)

UI components never query Supabase directly; all business logic lives in these 10 services:

| Service | Responsibility |
|---|---|
| `auth.service.ts` | Sign up, sign in, sign out, get current user/profile, `requireUser()`, `requireAdmin()` |
| `category.service.ts` | Category CRUD and active category queries for storefront filters |
| `product.service.ts` | Product CRUD, variant CRUD, Supabase Storage image upload/delete/primary toggle, storefront catalog listing & search |
| `inventory.service.ts` | Stock adjustment logging, low-stock queries, and lazy expiration of stale 15-minute stock reservations |
| `cart.service.ts` | Server-side cart re-validation (fetches authoritative DB prices, active flags, and available stock; detects price changes or out-of-stock items) |
| `shipping.service.ts` | Philippine shipping fee calculation (`₱150` Metro Manila, `₱250` Provincial, free shipping above threshold) & saved address helpers |
| `order.service.ts` | Atomic checkout orchestration (`create_order_with_reservation` RPC), customer/admin order queries, status transitions, and atomic restocking on cancel/refund |
| `payment.service.ts` | Creates Stripe Checkout Sessions (PHP currency), verifies webhook signatures, and handles idempotent payment/refund updates |
| `customer.service.ts` | Admin customer listing and order summaries |
| `dashboard.service.ts` | Admin KPI aggregations and date-range sales reports |

### Server Actions (`src/app/actions/`)

- `auth.actions.ts` — Login, register, logout form actions
- `catalog.actions.ts` — Admin category, product, variant, and image mutations
- `inventory.actions.ts` — Admin manual stock adjustments
- `cart.actions.ts` — Server-side cart validation action
- `checkout.actions.ts` — Checkout submission (validates cart → reserves stock → creates Stripe session → redirects)
- `admin-order.actions.ts` — Admin order status updates, shipping tracking updates, cancellations & restocks

### Validators (`src/lib/validators/`)

Every input is validated on the server with Zod before touching the database:
- `auth.validator.ts`
- `catalog.validator.ts`
- `inventory.validator.ts`
- `cart.validator.ts`
- `checkout.validator.ts`
- `order.validator.ts`

---

## 5. Database Schema & Migrations

All migrations live in `supabase/migrations/` and must be applied in order (`0001` → `0007`):

1. **`0001_initial_schema.sql`** — Creates the 10 core tables + `handle_new_user()` trigger (auto-creates a `profiles` row with role `customer` when a user registers in `auth.users`).
2. **`0002_rls_policies.sql`** — Enables Row Level Security (RLS) on all 10 tables.
3. **`0003_inventory_rpc.sql`** — Atomic PostgreSQL functions:
   - `create_order_with_reservation` (locks variant rows `FOR UPDATE`, verifies stock, increments `reserved_quantity`, inserts order + items + payment + inventory transaction)
   - `confirm_order_payment` (converts reservation into actual stock deduction and marks order `paid` / `processing`)
   - `release_order_reservation` (releases `reserved_quantity` on expiration or cancellation)
4. **`0004_security_and_index_hardening.sql`** — Moves `is_admin()` to non-exposed `private.is_admin()` schema, restricts `SECURITY DEFINER` RPCs to `service_role`, and adds covering foreign-key indexes.
5. **`0005_data_api_grants.sql`** — Least-privilege table `GRANT`s (`anon` can only `SELECT` public catalog tables; `authenticated` gets scoped access enforced by RLS).
6. **`0006_storage_bucket.sql`** — Creates public `product-images` bucket (5 MB limit, JPEG/PNG/WebP only) with admin-only write/delete policies.
7. **`0007_webhook_idempotency_and_restock_rpc.sql`** — Adds `payments.processed_event_ids text[]` to prevent duplicate Stripe webhook processing, tightens `confirm_order_payment` guards, and adds atomic `restock_cancelled_order_items` RPC.

### Core Tables (10)

| Table | Purpose |
|---|---|
| `profiles` | Extends `auth.users` with `full_name`, `phone`, `role` (`customer` \| `admin`) |
| `categories` | Product categories (`name`, `slug`, `is_active`) |
| `products` | Core product info (`category_id`, `name`, `slug`, `description`, `base_price_centavos`, `is_active`) |
| `product_images` | Multiple images per product stored in Supabase Storage (`storage_path`, `public_url`, `is_primary`, `sort_order`) |
| `product_variants` | Purchasable SKUs (`sku`, `size`, `color`, `grip_size`, `price_centavos`, `stock_quantity`, `reserved_quantity`, `is_active`) |
| `shipping_addresses` | Saved customer shipping addresses |
| `orders` | Order header with separate `order_status` and `payment_status`, shipping address snapshot, totals in centavos, courier/tracking, and `reservation_expires_at` |
| `order_items` | Immutable purchase snapshot (`product_name`, `variant_label`, `unit_price_centavos`, `quantity`, `line_total_centavos`) — never changes if product is edited later |
| `payments` | Stripe Checkout Session ID, Payment Intent ID, amount, status, and `processed_event_ids` for webhook idempotency |
| `inventory_transactions` | Audit log of every stock change (`sale`, `reservation`, `release`, `restock`, `manual_adjustment`) |

---

## 6. Core Business Flows

### A. Never Trust the Client (Security Rule)
- Prices, totals, stock availability, and shipping fees are **always recalculated on the server** from PostgreSQL.
- The browser cart (`localStorage`, synced via `CartProvider` + `useSyncExternalStore`) only stores `{ variantId, quantity }`.
- Stripe secret keys (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) and `SUPABASE_SERVICE_ROLE_KEY` are strictly server-only (no `NEXT_PUBLIC_` prefix).

### B. Checkout & Stock Reservation Flow
1. Customer clicks **Proceed to Checkout** and submits shipping details.
2. `checkout.actions.ts` validates the form with Zod, then calls `order.service.ts`.
3. `order.service.ts` releases any expired reservations first, fetches fresh variant prices from Supabase, computes shipping fees, and calls the atomic `create_order_with_reservation` RPC.
4. The RPC locks the chosen `product_variants` rows (`FOR UPDATE`), checks `stock_quantity - reserved_quantity >= requested`, reserves stock for **15 minutes**, and creates a `pending` / `unpaid` order.
5. `payment.service.ts` creates a Stripe Checkout Session in `php` currency and redirects the customer to Stripe's hosted payment page.

### C. Stripe Webhook & Idempotency Flow
1. Stripe sends a signed `POST` request to `/api/webhooks/stripe`.
2. `route.ts` reads the raw request body (`request.text()`) and verifies `stripe-signature` using `STRIPE_WEBHOOK_SECRET`.
3. `payment.service.ts` checks `payments.processed_event_ids` — if the Stripe `event.id` was already processed, it safely returns `200 OK` without repeating side effects.
4. On `checkout.session.completed`, `confirm_order_payment` RPC atomically deducts `stock_quantity`, decrements `reserved_quantity`, and sets `payment_status = 'paid'` and `order_status = 'processing'`.
5. On `checkout.session.expired` or cancellation, `release_order_reservation` RPC returns reserved stock to available inventory.

---

## 7. Next.js 16 & React 19 Conventions Used

Because this project runs **Next.js `16.5.1`** (`cacheComponents: true`) and **React `19.3.1`**, keep these conventions in mind when adding new code:

1. **Request Proxy (`src/proxy.ts`):** Next.js 16 replaced `middleware.ts` with `src/proxy.ts` (`export async function proxy(request: NextRequest)`).
2. **Async Dynamic APIs:** `cookies()`, `params`, and `searchParams` are Promises and must be `await`ed.
3. **`await io()` inside `<Suspense>`:** Any Server Component that reads live request/database data or calls `new Date()` / `@supabase/ssr` (which calls `Date.now()` internally) must call `await io()` from `next/cache` inside a `<Suspense>` boundary at that route segment.
4. **Error Boundaries (`error.tsx`):** Next.js 16 passes `{ error: unknown; retry: () => void }` (not `reset`).
5. **External Browser Storage in React 19:** `CartProvider` uses `useSyncExternalStore` instead of `useEffect` + `setState` to stay compatible with React 19 ESLint rules.

---

## 8. Local Development, Testing & Deployment

### Local Commands (run inside `c:\dev\pickleball-store`)

```bash
npm run dev        # Start Next.js dev server on http://localhost:3000
npm test           # Run all 18 Vitest test suites (63 tests)
npm run typecheck  # TypeScript strict check (tsc --noEmit)
npm run lint       # ESLint check
npm run build      # Production build
```

### Stripe Local Webhook Forwarding

```bash
stripe login
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```
Paste the printed `whsec_...` value into `STRIPE_WEBHOOK_SECRET` in `.env.local` and restart `npm run dev`.

### Production Deployment Checklist

1. **Database:** Confirm all 7 migrations (`0001`–`0007`) are applied to the production Supabase project and Supabase Security Advisors report 0 errors.
2. **Environment Variables:** Set `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`, and `STRIPE_WEBHOOK_SECRET` in your hosting provider (e.g., Vercel).
3. **Stripe Webhook Endpoint:** Register `https://<your-domain>/api/webhooks/stripe` in the Stripe Dashboard for events:
   - `checkout.session.completed`
   - `checkout.session.expired`
   - `payment_intent.payment_failed`
   - `charge.refunded`
4. **Admin Account:** Register your store owner account via `/register`, then promote it to `admin` in Supabase SQL Editor:
   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'your-email@example.com';
   ```
5. **Verify:** Run `npm test && npm run typecheck && npm run lint && npm run build`.

### Per-Buyer White-Label & Resend Email Setup

When deploying a separate copy of the store for a new pickleball shop:

1. **White-Label Branding (no DB migration required):**
   - Set these environment variables in `.env.local` / Vercel:
     - `NEXT_PUBLIC_STORE_NAME` (e.g. `"Ace Pickleball PH"`)
     - `NEXT_PUBLIC_STORE_TAGLINE` (e.g. `"Pickleball Paddles & Court Gear"`)
     - `NEXT_PUBLIC_STORE_LOGO_URL` (default `/logo.svg`)
     - `NEXT_PUBLIC_STORE_LOGO_MARK_URL` (default `/logo-mark.svg`)
     - `NEXT_PUBLIC_STORE_EXPORT_PREFIX` (optional CSV filename prefix, e.g. `ace-pickleball-ph`)
   - Replace `public/logo.svg`, `public/logo-mark.svg`, `src/app/icon.svg`, and `src/app/favicon.ico` with the client's brand assets (or point `NEXT_PUBLIC_STORE_LOGO_URL` / `NEXT_PUBLIC_STORE_LOGO_MARK_URL` to hosted `https://` assets).
   - Configure the buyer's GCash QR image, GCash account name/number, and shipping tiers in `/admin/settings`.
2. **Order Emails via Resend (`src/lib/email/resend.ts`):**
   - Create a Resend API key (`re_...`) and verify the client's sending domain in Resend.
   - Set `RESEND_API_KEY` and `RESEND_FROM_EMAIL` (e.g. `"Ace Pickleball PH <orders@acepickleball.ph>"`) in your host's environment variables.
   - Open `/admin/settings` and confirm the **Transactional Email (Resend)** card displays **Configured**.
3. **High-Volume Sign-Up & Password-Reset Emails (Supabase Custom SMTP):**
   - Supabase's built-in mailer enforces a strict hourly rate limit that triggers sign-up rate-limit errors under real traffic.
   - In **Supabase Dashboard → Authentication → SMTP Settings**, enable **Custom SMTP** using the same Resend account:
     - **Host:** `smtp.resend.com`
     - **Port:** `465`
     - **Username:** `resend`
     - **Password:** your `RESEND_API_KEY` (`re_...`)
     - **Sender email / name:** your verified domain email and store name.
   - Confirm `NEXT_PUBLIC_SITE_URL` matches the production domain and is listed under Supabase **Authentication → URL Configuration** (`Site URL` and `Redirect URLs` including `https://<your-domain>/auth/callback`).

