# White-Label Per-Buyer Deployment & Launch Readiness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the pickleball store cleanly rebrandable per buyer deployment via env vars, fix Supabase `store-assets` image rendering in `next/image`, surface Resend email configuration status in `/admin/settings`, document the 2-step Resend + Supabase SMTP setup, and verify auth + live checkout end-to-end.

**Architecture:** Introduce a pure, synchronous `src/lib/brand.ts` config module backed by `NEXT_PUBLIC_STORE_*` env vars (defaulting to `CourtLab PH` so existing setups and tests remain backward-compatible), wire it across all hardcoded UI/metadata/email/CSV sites, add `store-assets/**` to `next.config.ts`, and surface server-side Resend config readiness as a read-only card in `/admin/settings`.

**Tech Stack:** Next.js 16.5 (App Router, Turbopack, Partial Prerendering), React 19, TypeScript, Tailwind CSS 4, Supabase, Stripe, Resend, Vitest 5.

**Spec:** `docs/superpowers/specs/2026-12-12-white-label-launch-readiness-design.md`

## Global Constraints

- Do NOT add or modify Supabase SQL migrations (`0001`–`0013` remain untouched).
- Keep all prices, shipping fees, and stock checks strictly server-authoritative.
- Keep `src/app/layout.tsx` static metadata synchronous (no uncached DB reads in root layout).
- Never expose `RESEND_API_KEY` or other server-only secrets to Client Components.
- Preserve existing `CourtLab PH` defaults when `NEXT_PUBLIC_STORE_*` env vars are unset so current deployments and unit tests remain green.

## Review Focus

1. Whitespace-only or empty `NEXT_PUBLIC_STORE_*` env vars must fall back to defaults instead of rendering blank titles, alt text, or broken CSV names — pinned in Task 1 (`tests/unit/brand-config.test.ts`).
2. Store names with spaces, punctuation, or `&` (e.g., `"Dink & Smash! PH"`) must produce a safe lowercase ASCII CSV prefix (`dink-smash-ph`), falling back to `"store"` when no alphanumeric chars exist — pinned in Task 1 (`tests/unit/brand-config.test.ts`).
3. Unsafe logo URL schemes (`javascript:alert(1)`, `data:text/html,...`) must be rejected and fall back to `"/logo.svg"` / `"/logo-mark.svg"`, allowing only root-relative `/` paths or `https://` URLs — pinned in Task 1 (`tests/unit/brand-config.test.ts`).
4. Brand names containing HTML metacharacters (`Dink & Smash <PH>`) must be HTML-escaped in transactional emails, and `getEmailConfigStatus()` must never include the raw API key — pinned in Task 3 (`tests/unit/email-notifications.test.ts`).
5. `next.config.ts` must whitelist both `product-images/**` and `store-assets/**` under `images.remotePatterns` whether `NEXT_PUBLIC_SUPABASE_URL` is valid, malformed, or unset — pinned in Task 4 (`tests/unit/next-config.test.ts`).

---

### Task 1: Central Brand Config Module (`src/lib/brand.ts`) & `.env.example`

**Files:**
- Create: `src/lib/brand.ts`
- Modify: `.env.example`
- Test: `tests/unit/brand-config.test.ts`

**Interfaces:**
- Consumes: `process.env` (`NEXT_PUBLIC_STORE_NAME`, `NEXT_PUBLIC_STORE_TAGLINE`, `NEXT_PUBLIC_STORE_LOGO_URL`, `NEXT_PUBLIC_STORE_LOGO_MARK_URL`, `NEXT_PUBLIC_STORE_EXPORT_PREFIX`)
- Produces:
  - `export interface BrandConfig { name: string; tagline: string; logoUrl: string; logoMarkUrl: string; exportPrefix: string; }`
  - `export function slugifyExportPrefix(value: string): string`
  - `export function getBrandConfig(env?: Record<string, string | undefined>): BrandConfig`
  - `export const BRAND: BrandConfig`

- [ ] **Step 1: Write the failing test**

Create `tests/unit/brand-config.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { getBrandConfig, slugifyExportPrefix } from "@/lib/brand";

describe("brand config", () => {
  it("falls back to CourtLab PH defaults when env vars are unset or whitespace", () => {
    expect(getBrandConfig({})).toEqual({
      name: "CourtLab PH",
      tagline: "Pickleball Paddles & Court Gear",
      logoUrl: "/logo.svg",
      logoMarkUrl: "/logo-mark.svg",
      exportPrefix: "courtlab-ph",
    });

    expect(
      getBrandConfig({
        NEXT_PUBLIC_STORE_NAME: "   ",
        NEXT_PUBLIC_STORE_TAGLINE: "",
        NEXT_PUBLIC_STORE_LOGO_URL: "  ",
        NEXT_PUBLIC_STORE_LOGO_MARK_URL: "",
        NEXT_PUBLIC_STORE_EXPORT_PREFIX: "   ",
      })
    ).toEqual({
      name: "CourtLab PH",
      tagline: "Pickleball Paddles & Court Gear",
      logoUrl: "/logo.svg",
      logoMarkUrl: "/logo-mark.svg",
      exportPrefix: "courtlab-ph",
    });
  });

  it("applies custom store branding and derives safe CSV export prefixes", () => {
    expect(
      getBrandConfig({
        NEXT_PUBLIC_STORE_NAME: "Dink & Smash! PH",
        NEXT_PUBLIC_STORE_TAGLINE: "Pro Carbon Paddles",
        NEXT_PUBLIC_STORE_LOGO_URL: "https://cdn.example.ph/logo.png",
        NEXT_PUBLIC_STORE_LOGO_MARK_URL: "/custom-mark.svg",
      })
    ).toEqual({
      name: "Dink & Smash! PH",
      tagline: "Pro Carbon Paddles",
      logoUrl: "https://cdn.example.ph/logo.png",
      logoMarkUrl: "/custom-mark.svg",
      exportPrefix: "dink-smash-ph",
    });

    expect(slugifyExportPrefix("!!!")).toBe("store");
  });

  it("rejects unsafe logo URL schemes and falls back to default assets", () => {
    const cfg = getBrandConfig({
      NEXT_PUBLIC_STORE_LOGO_URL: "javascript:alert(1)",
      NEXT_PUBLIC_STORE_LOGO_MARK_URL: "data:text/html,<script>",
    });
    expect(cfg.logoUrl).toBe("/logo.svg");
    expect(cfg.logoMarkUrl).toBe("/logo-mark.svg");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/brand-config.test.ts`
Expected: FAIL — cannot resolve `@/lib/brand`.

- [ ] **Step 3: Implement `src/lib/brand.ts` and update `.env.example`**

Create `src/lib/brand.ts` implementing `BrandConfig`, `slugifyExportPrefix(value)`, `getBrandConfig(env = process.env)`, and `BRAND = getBrandConfig()`.
- `slugifyExportPrefix`: lowercase, replace non-`[a-z0-9]` runs with `-`, trim leading/trailing `-`, return `"store"` if empty.
- Logo URL sanitizer: accept trimmed strings starting with `/` (but not `//`) or `https://`; otherwise return the default (`"/logo.svg"` or `"/logo-mark.svg"`).
- Default `exportPrefix`: `slugifyExportPrefix(explicitPrefix || name)`.

Update `.env.example` to document:
- `NEXT_PUBLIC_STORE_NAME="CourtLab PH"`
- `NEXT_PUBLIC_STORE_TAGLINE="Pickleball Paddles & Court Gear"`
- `NEXT_PUBLIC_STORE_LOGO_URL=/logo.svg`
- `NEXT_PUBLIC_STORE_LOGO_MARK_URL=/logo-mark.svg`
- `NEXT_PUBLIC_STORE_EXPORT_PREFIX=courtlab-ph`
- Replace remaining `Dink & Smash PH` examples with `CourtLab PH` / `orders@yourstore.ph`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/brand-config.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/brand.ts tests/unit/brand-config.test.ts .env.example
git commit -m "feat: add centralized env-driven brand config"
```

---

### Task 2: Replace Hardcoded Branding Across Storefront, Auth, Admin, and Settings Service

**Files:**
- Modify: `src/app/layout.tsx`
- Modify: `src/app/(auth)/forgot-password/page.tsx`, `src/app/(auth)/reset-password/page.tsx`
- Modify: `src/app/(storefront)/checkout/gcash/[orderId]/page.tsx`, `src/app/(storefront)/checkout/success/page.tsx`, `src/app/(storefront)/contact/page.tsx`, `src/app/(storefront)/orders/track/page.tsx`, `src/app/(storefront)/privacy/page.tsx`, `src/app/(storefront)/shipping/page.tsx`, `src/app/(storefront)/terms/page.tsx`, `src/app/(storefront)/warranty/page.tsx`
- Modify: `src/app/admin/layout.tsx`
- Modify: `src/components/admin/OrdersTable.tsx`
- Modify: `src/components/admin/StoreSettingsForm.tsx`
- Modify: `src/components/auth/ForgotPasswordForm.tsx`, `src/components/auth/LoginForm.tsx`, `src/components/auth/RegisterForm.tsx`, `src/components/auth/ResetPasswordForm.tsx`
- Modify: `src/components/layout/Navbar.tsx`, `src/components/layout/Footer.tsx`
- Modify: `src/components/storefront/VariantSelector.tsx`
- Modify: `src/lib/services/settings.service.ts`
- Test: `tests/unit/brand-config.test.ts` (add static guard asserting no stray hardcoded `CourtLab PH` or `dink-smash-orders.csv` literals in UI/layout/service files), plus existing `tests/unit/storefront-metadata.test.ts`

**Interfaces:**
- Consumes: `BRAND` from `@/lib/brand` (Task 1)
- Produces: All UI, metadata, settings defaults, and CSV export filenames driven by `BRAND`.

- [ ] **Step 1: Add the failing hardcoded-branding guard test**

Add a test in `tests/unit/brand-config.test.ts` that scans `src/` (excluding `src/lib/brand.ts` and `src/lib/email/`) for literal `"CourtLab PH"`, `"Court<span"`, or `"dink-smash-orders.csv"` and asserts zero matches.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/brand-config.test.ts`
Expected: FAIL listing the current hardcoded occurrences in `src/`.

- [ ] **Step 3: Replace hardcoded brand strings and logo paths with `BRAND`**

- In `src/app/layout.tsx`: use `${BRAND.name} | ${BRAND.tagline}`, `%s | ${BRAND.name}`, and `siteName: BRAND.name`.
- In `src/app/admin/layout.tsx`: use `src={BRAND.logoMarkUrl}` and `{BRAND.name} Admin` (plain text, removing the hardcoded `Court`/`Lab` split).
- In `src/components/layout/Navbar.tsx` and `Footer.tsx`: use `src={BRAND.logoUrl}`, `alt={BRAND.name}`, and `aria-label={`${BRAND.name} Home`}`.
- In `src/components/admin/OrdersTable.tsx`: replace `"dink-smash-orders.csv"` with `` `${BRAND.exportPrefix}-orders.csv` ``.
- In `src/components/admin/StoreSettingsForm.tsx`: replace `placeholder="e.g. CourtLab PH"` with `` placeholder={`e.g. ${BRAND.name}`} ``.
- In `src/lib/services/settings.service.ts`: set `gcash_account_name: BRAND.name`.
- In all remaining listed auth, storefront, and component files: replace literal `CourtLab PH` with `BRAND.name`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/unit/brand-config.test.ts tests/unit/storefront-metadata.test.ts tests/unit/store-settings.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app src/components src/lib/services/settings.service.ts tests/unit/brand-config.test.ts
git commit -m "refactor: route storefront, auth, and admin branding through brand config"
```

---

### Task 3: Brand-Aware Emails, Resend Config Helper, and `/admin/settings` Status Card

**Files:**
- Modify: `src/lib/email/resend.ts`
- Modify: `src/lib/email/templates.ts`
- Modify: `src/app/admin/settings/page.tsx`
- Modify: `src/components/admin/StoreSettingsForm.tsx`
- Test: `tests/unit/email-notifications.test.ts`

**Interfaces:**
- Consumes: `getBrandConfig` from `@/lib/brand` (Task 1)
- Produces:
  - `export interface EmailConfigStatus { configured: boolean; fromEmail: string; missingEnvVars: string[]; }` in `src/lib/email/resend.ts`
  - `export function getEmailConfigStatus(env?: Record<string, string | undefined>): EmailConfigStatus` in `src/lib/email/resend.ts`
  - `StoreSettingsForm` prop: `emailStatus: EmailConfigStatus` (optional default if needed for any callers)

- [ ] **Step 1: Write failing tests in `tests/unit/email-notifications.test.ts`**

Add tests asserting:
1. `getEmailConfigStatus({})` returns `{ configured: false, fromEmail: "CourtLab PH <orders@courtlab.ph>", missingEnvVars: ["RESEND_API_KEY", "RESEND_FROM_EMAIL"] }`.
2. `getEmailConfigStatus({ RESEND_API_KEY: "re_secret_abc", RESEND_FROM_EMAIL: "Ace Shop <orders@aceshop.ph>" })` returns `{ configured: true, fromEmail: "Ace Shop <orders@aceshop.ph>", missingEnvVars: [] }` and `JSON.stringify(status)` does NOT contain `"re_secret_abc"`.
3. `buildGcashVerifiedEmail` and `buildOrderShippedEmail` use `NEXT_PUBLIC_STORE_NAME` when set (including HTML-escaping `"Dink & Smash <PH>"` to `"Dink &amp; Smash &lt;PH&gt;"` in HTML output while keeping plain text readable).

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/email-notifications.test.ts`
Expected: FAIL — `getEmailConfigStatus` not exported and `CourtLab PH` hardcoded in templates.

- [ ] **Step 3: Implement `getEmailConfigStatus`, dynamic brand in email templates, and status card in `/admin/settings`**

- In `src/lib/email/resend.ts`: implement `getEmailConfigStatus(env = process.env)` using `getBrandConfig(env).name` for the fallback sender (`${brand.name} <orders@courtlab.ph>`), and reuse it inside `sendTransactionalEmail`.
- In `src/lib/email/templates.ts`: read `const storeName = getBrandConfig().name;` in `buildGcashVerifiedEmail` and `buildOrderShippedEmail`, escaping `escapeHtml(storeName)` in HTML slots and using `storeName` in subject/text slots.
- In `src/app/admin/settings/page.tsx`: compute `const emailStatus = getEmailConfigStatus();` on the server and pass it to `<StoreSettingsForm settings={settings} emailStatus={emailStatus} />`.
- In `src/components/admin/StoreSettingsForm.tsx`: render a read-only `Card` ("Transactional Email (Resend)") showing a `Badge` (`Configured` or `Not Configured`), the active `From` address, which env vars are missing if unconfigured (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`), and a one-line note that sign-up/password-reset volume also requires Resend Custom SMTP in Supabase Auth settings.
- Extend the hardcoded-branding guard in `tests/unit/brand-config.test.ts` so `src/lib/email/` is no longer excluded.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/unit/email-notifications.test.ts tests/unit/brand-config.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/lib/email/resend.ts src/lib/email/templates.ts src/app/admin/settings/page.tsx src/components/admin/StoreSettingsForm.tsx tests/unit/email-notifications.test.ts tests/unit/brand-config.test.ts
git commit -m "feat: use brand config in emails and display Resend status in admin settings"
```

---

### Task 4: Fix `store-assets` `next/image` Pattern & Document Per-Buyer Deployment + Resend SMTP Setup

**Files:**
- Modify: `next.config.ts`
- Modify: `docs/PROJECT_DOCS.md`
- Test: `tests/unit/next-config.test.ts`

**Interfaces:**
- Consumes: `process.env.NEXT_PUBLIC_SUPABASE_URL`
- Produces: `nextConfig.images.remotePatterns` allowing both `/storage/v1/object/public/product-images/**` and `/storage/v1/object/public/store-assets/**`.

- [ ] **Step 1: Write the failing test**

Create `tests/unit/next-config.test.ts` dynamically importing `../../next.config` (with `vi.resetModules()`) under:
1. `NEXT_PUBLIC_SUPABASE_URL = "https://abcxyz.supabase.co"` → `images.remotePatterns` includes both `/storage/v1/object/public/product-images/**` and `/storage/v1/object/public/store-assets/**` with hostname `"abcxyz.supabase.co"`.
2. Unset / malformed `NEXT_PUBLIC_SUPABASE_URL = "not-a-url"` → falls back to hostname `"*.supabase.co"` for both patterns without throwing.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/next-config.test.ts`
Expected: FAIL — `store-assets/**` pattern is missing.

- [ ] **Step 3: Update `next.config.ts` and `docs/PROJECT_DOCS.md`**

- In `next.config.ts`: add the `store-assets/**` remotePattern entry sharing `getSupabaseHostname()`.
- In `docs/PROJECT_DOCS.md`: add a concise **Per-Buyer White-Label & Resend Email Setup** section covering:
  1. Setting `NEXT_PUBLIC_STORE_*` env vars and replacing `public/logo.svg` + `public/logo-mark.svg`.
  2. Configuring app order emails (`RESEND_API_KEY` + `RESEND_FROM_EMAIL`).
  3. Configuring Supabase Dashboard → Authentication → Custom SMTP (`smtp.resend.com`, port `465`, user `resend`, password = Resend API key) so high sign-up / password-reset traffic does not hit Supabase's default hourly rate limit.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/unit/next-config.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add next.config.ts docs/PROJECT_DOCS.md tests/unit/next-config.test.ts
git commit -m "fix: allow store-assets bucket in next/image and document Resend setup"
```

---

### Task 5: Commit Auth Redirect Fix & Run Full Build + Live Smoke Verification

**Files:**
- Verify & commit existing edits: `src/app/actions/auth.actions.ts`, `tests/unit/auth-register-action.test.ts`
- Verify: `docs/superpowers/specs/2026-12-12-white-label-launch-readiness-design.md`, `docs/superpowers/plans/2026-12-12-white-label-launch-readiness.md`

- [ ] **Step 1: Verify and commit the auth signup redirect fix**

Run: `npx vitest run tests/unit/auth-register-action.test.ts`
Expected: PASS (5 tests).

```bash
git add src/app/actions/auth.actions.ts tests/unit/auth-register-action.test.ts
git commit -m "fix: pass explicit emailRedirectTo during account registration"
```

- [ ] **Step 2: Run full static and unit test verification**

Run:
- `npm run typecheck` (Expected: exit 0)
- `npm run lint` (Expected: exit 0, 0 errors)
- `npm test` (Expected: all test files pass)
- `npm run build` (Expected: exit 0, all routes generated cleanly)

- [ ] **Step 3: Live dev-server smoke check**

Start dev server and verify:
1. `/` and `/products` render cleanly with configured brand name and logo.
2. `/admin/settings` renders the new **Transactional Email (Resend)** status card (showing either `Configured` if user added `RESEND_API_KEY` to `.env.local`, or `Not Configured` with missing env hints) and zero console/runtime errors.
3. Live checkout flow smoke test (adding an in-stock item, verifying GCash QR checkout route renders QR cleanly and Stripe checkout session endpoint/action responds without server errors), cleaning up any test data created.
