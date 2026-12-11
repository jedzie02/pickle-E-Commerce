# Dink & Smash PH — Pickleball E-commerce System

Single-store pickleball equipment e-commerce platform built for a Philippine retail store (currency: **PHP / ₱**, stored in integer centavos) using **Next.js 16 (App Router)**, **TypeScript**, **Tailwind CSS**, **Supabase**, and **Stripe**.

---

## Architecture Overview

- `src/app/` — Next.js App Router pages, Server Actions (`src/app/actions/`), and Route Handlers (`src/app/api/webhooks/stripe/`).
- `src/components/` — Reusable UI primitives (`ui/`), layout (`Navbar`, `Footer`), storefront, cart, checkout, and admin components.
- `src/lib/services/` — Server-side business logic (`auth`, `category`, `product`, `inventory`, `cart`, `shipping`, `order`, `payment`, `customer`, `dashboard`).
- `src/lib/validators/` — Zod schemas validating every form/API input on the server.
- `src/lib/supabase/` — Browser, Server (`await cookies()`), and Service-Role admin clients.
- `src/lib/stripe/` — Server-only Stripe SDK client.
- `supabase/migrations/` — PostgreSQL schema, Row Level Security (RLS), atomic inventory RPCs, Storage bucket, and least-privilege Data API grants.

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-publishable-or-anon-key>
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

# Server-only secrets (never prefix with NEXT_PUBLIC_)
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-secret-key>
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

## Documentation

- **[Full Project Documentation](docs/PROJECT_DOCS.md)** — Complete guide covering architecture, routes, services, database schema, checkout/payment/webhook flows, Next.js 16 conventions, and deployment checklist.
- **[Implementation Plan](docs/superpowers/plans/2026-12-08-pickleball-ecommerce.md)** — Original 14-phase build plan.

---

## Database Setup (Supabase)

Run the SQL migrations in `supabase/migrations/` in exact numeric order (`0001` through `0007`):

1. `0001_initial_schema.sql` — 10 core tables + `handle_new_user()` profile trigger
2. `0002_rls_policies.sql` — RLS policies on all 10 tables
3. `0003_inventory_rpc.sql` — `create_order_with_reservation`, `confirm_order_payment`, `release_order_reservation`
4. `0004_security_and_index_hardening.sql` — `private.is_admin()` isolation, locked `SECURITY DEFINER` RPCs, FK indexes
5. `0005_data_api_grants.sql` — least-privilege Data API grants for `anon`, `authenticated`, `service_role`
6. `0006_storage_bucket.sql` — public `product-images` bucket (5 MB JPEG/PNG/WebP limit) + admin-only write policies
7. `0007_webhook_idempotency_and_restock_rpc.sql` — webhook event idempotency (`processed_event_ids`) + atomic `restock_cancelled_order_items` RPC

### Promoting an Admin User

New signups always start as `customer`. To promote your account to store owner in Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'
where email = 'your-email@example.com';
```

---

## Local Development & Stripe Webhook Testing

> **Windows OneDrive Note:** If your repository resides inside a synced `OneDrive` folder, Node.js v24 may throw `EPERM: operation not permitted, stat '...OneDrive'` during `next dev` / `next build`. Moving the project folder outside OneDrive (e.g. `C:\dev\pickleball-store`) or mapping a virtual drive (`subst Z: "path\to\parent"`) avoids this Windows cloud-filter quirk.

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. In a second terminal, forward Stripe webhook events locally using the Stripe CLI:
   ```bash
   stripe listen --forward-to localhost:3000/api/webhooks/stripe
   ```
   Copy the printed `whsec_...` signing secret into `STRIPE_WEBHOOK_SECRET` in `.env.local`.

---

## Verification Scripts

- `npm test` — Run all Vitest unit tests
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm run build` — Run Next.js production build
