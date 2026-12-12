# White-Label Per-Buyer Deployment & Launch Readiness Design

**Date:** 2026-12-12  
**Size:** Small change

## Intent & Why

The store is being advertised on Facebook as a ready-to-launch pickleball e-commerce system where each paying shop gets its own separate deployment. Today, brand references (`CourtLab PH`, `dink-smash-orders.csv`) are hardcoded in ~25 files, uploaded `store-assets` images (like custom GCash QRs) are blocked by `next.config.ts`, email configuration status is invisible in `/admin/settings`, and live checkout/uncommitted auth edits haven't been verified end-to-end.

## Goals, Non-Goals & Anti-Goals

- **Goals:**
  1. Rebrand a new client deployment in minutes by changing env vars and logo assets, with zero code edits and zero new DB migrations.
  2. Fix `next/image` so uploaded files in Supabase's `store-assets` bucket render without runtime errors on `/admin/settings` and `/checkout/gcash/[orderId]`.
  3. Surface transactional email (`RESEND_API_KEY` / `RESEND_FROM_EMAIL`) configuration status clearly on `/admin/settings` and make email templates use the configured store name.
  4. Verify the uncommitted `auth.actions.ts` signup redirect fix and smoke-test live GCash QR checkout + Stripe checkout session creation against the running app.
- **Non-Goals:**
  - Multi-tenant database schema (`stores` / `store_id` tables, subdomain routing, self-serve shop onboarding).
  - Provisioning a Resend account or API key on the owner's behalf.
  - Replacing the existing `/admin/settings` GCash & shipping rate editor.
- **Anti-Goals:**
  - Leaving any stray `CourtLab PH` or `Dink & Smash` strings visible to a white-label buyer's customers (in metadata, emails, legal pages, or CSV downloads).
  - Breaking Next.js 16 Partial Prerendering / static metadata by introducing uncached DB queries into root layout.

## Constraints

- Keep the existing Supabase schema (`0001`–`0013`) unchanged (no new SQL migration).
- Keep all prices, shipping fees, and stock checks strictly server-authoritative.
- Keep `NEXT_PUBLIC_SITE_URL`, `RESEND_API_KEY`, and `RESEND_FROM_EMAIL` aligned with `.env.example` so each buyer deployment has a single clean checklist.

## Approaches Considered

1. **Option 1 — Config-file / env-var branding (Selected):**  
   Introduce a single `src/lib/brand.ts` module reading `NEXT_PUBLIC_STORE_*` env vars (falling back to `CourtLab PH` defaults so existing deployments and tests keep working) and route all hardcoded brand strings, logo paths, and CSV filename prefixes through it. Keep GCash and shipping rates in `/admin/settings`.
   - *Tradeoffs:* Zero DB migrations, works synchronously in static `metadata` and email templates, fastest per-buyer spin-up. Renaming a store requires updating env vars and redeploying.
2. **Option 2 — Admin-editable branding in `store_settings`:**  
   Add migration `0014` (`store_name`, `support_email`, `logo_url`) and edit forms in `/admin/settings`.
   - *Tradeoffs:* Lets buyers rename/re-logo in the UI without redeploying, but adds a migration per deployment and async settings fetches in layouts, legal pages, and email builders.

**Why Option 1:** The user chose separate per-buyer deployments. Config/env branding gives instant rebranding on deploy with minimal complexity and zero risk to Partial Prerendering.

## Decided Design & Builder Calls

- **Brand config module (`src/lib/brand.ts`) *(our call for exact env var names)*:**
  - `NEXT_PUBLIC_STORE_NAME` (default: `"CourtLab PH"`)
  - `NEXT_PUBLIC_STORE_TAGLINE` (default: `"Pickleball Paddles & Court Gear"`)
  - `NEXT_PUBLIC_STORE_LOGO_URL` (default: `"/logo.svg"`)
  - `NEXT_PUBLIC_STORE_LOGO_MARK_URL` (default: `"/logo-mark.svg"`)
  - `NEXT_PUBLIC_STORE_EXPORT_PREFIX` (default: derived slug from `STORE_NAME`, e.g., `courtlab-ph`, replacing `dink-smash-orders.csv`)
  - Update `.env.example` to document these vars cleanly and replace remaining `Dink & Smash PH` examples.
- **Replace hardcoded brand references:**
  - Root metadata (`src/app/layout.tsx`), auth forms/pages, storefront legal/contact/checkout/tracking pages, `Navbar`, `Footer`, `AdminLayout`, `VariantSelector`, `OrdersTable`, `settings.service.ts` default, and email sender/templates (`src/lib/email/resend.ts`, `src/lib/email/templates.ts`).
- **Image remote pattern fix (`next.config.ts`):**
  - Add `/storage/v1/object/public/store-assets/**` alongside `product-images/**` under `images.remotePatterns`.
- **Email status visibility (`/admin/settings`):**
  - Read `Boolean(process.env.RESEND_API_KEY?.trim())` and resolved `from` address on the server in `/admin/settings` and pass a read-only status banner/card to `StoreSettingsForm` (no secrets exposed to the client) so owners see immediately if order emails are active or skipped.
- **Uncommitted auth edits & live verification:**
  - Keep and verify the existing `emailRedirectTo` changes in `src/app/actions/auth.actions.ts` and `tests/unit/auth-register-action.test.ts`.
  - Add unit tests for `src/lib/brand.ts` (defaults + custom env overrides) and `next.config.ts` `store-assets` pattern.
  - Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, and a live dev-server smoke test covering GCash QR checkout submission and Stripe checkout session creation (cleaning up any test orders afterward).

## Left to the Builder

- Exact styling of the read-only email status card in `/admin/settings` (matching existing `Card`/`Badge` primitives).
- Whether `AdminLayout` renders the store name as plain text (`{brand.name} Admin`) rather than hardcoding the `Court` / `Lab` two-tone split so arbitrary store names look right.
