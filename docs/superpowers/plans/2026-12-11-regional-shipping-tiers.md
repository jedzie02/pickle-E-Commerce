# Regional Shipping Tiers Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expand flat 2-tier shipping (Metro Manila vs. Provincial) into four configurable Philippine regional tiers (Metro Manila, Luzon, Visayas, Mindanao & Remote Islands) with Metro Manila–only free shipping and a structured province selector at checkout.

**Architecture:** Introduce a shared Philippine province-to-zone mapping module used by both server-side `calculateShippingFeeCentavos` and the client `CheckoutForm` so estimates and authoritative order totals never diverge. Extend `store_settings` with three new centavo columns via a Supabase migration, thread them through `settings.validator.ts`, `settings.service.ts`, `settings.actions.ts`, and `StoreSettingsForm.tsx`, and update `/shipping` plus storefront shipping copy.

**Tech Stack:** Next.js 16 (App Router, Server Actions), TypeScript, Supabase (Postgres migrations + `store_settings`), Zod, Vitest.

**Spec:** [2026-12-11-regional-shipping-tiers-design.md](file:///c:/dev/pickleball-store/docs/superpowers/specs/2026-12-11-regional-shipping-tiers-design.md)

## Global Constraints

- Store all shipping fees in integer centavos in `store_settings` (`>= 0`) and edit them in PHP pesos in Admin Settings.
- Default zone fees: Metro Manila `15000` (₱150), Luzon `20000` (₱200), Visayas `30000` (₱300), Mindanao & Remote Islands `35000` (₱350).
- Free shipping (`0` centavos) when `subtotalCentavos >= freeThreshold` (or `freeThreshold === 0`) applies **only** when the resolved zone is `metro_manila`; all other zones still pay their zone fee.
- Server-side `calculateShippingFeeCentavos` in `src/lib/services/shipping.service.ts` remains authoritative; never trust browser-submitted shipping fees.
- Keep `provincial_shipping_centavos` on `store_settings` for backward compatibility with existing rows.

## Review Focus

- Legacy free-text `province` strings on existing saved addresses (e.g., `"NCR"`, `"Metro Manila - Makati"`, `"Cebu Province"`, or unrecognized text) must resolve to the expected zone or fall back safely to `mindanao_remote` without crashing or undercharging.
- High-subtotal orders (`subtotalCentavos >= freeThreshold`) for Luzon, Visayas, or Mindanao/Remote Islands must still charge the zone's shipping fee instead of `0`.
- Remote island provinces geographically in Luzon (e.g., `"Palawan"`, `"Batanes"`, `"Marinduque"`, `"Romblon"`, `"Catanduanes"`, `"Masbate"`) must resolve to `mindanao_remote`, not `luzon`.
- Case, extra whitespace, and `"Province"` / `"City"` suffixes in legacy `province` strings must normalize cleanly.
- Admin Settings inputs with decimal pesos (`225.5`) or `0` must convert to exact integer centavos (`22550`, `0`), while negative or non-finite inputs must be rejected by Zod validation.

---

### Task 1: Philippine Province-to-Zone Mapping & Shipping Calculation

**Files:**
- Create: `src/lib/utils/philippine-provinces.ts`
- Modify: `src/lib/services/shipping.service.ts:7-45`
- Test: `tests/unit/shipping-and-order.test.ts`

**Interfaces:**
- Produces in `src/lib/utils/philippine-provinces.ts`:
  - `export type ShippingZone = "metro_manila" | "luzon" | "visayas" | "mindanao_remote";`
  - `export interface PhilippineProvinceOption { name: string; zone: ShippingZone; }`
  - `export const SHIPPING_ZONE_LABELS: Record<ShippingZone, string>`
  - `export const PHILIPPINE_PROVINCES: readonly PhilippineProvinceOption[]`
  - `export function resolveShippingZone(province: string): ShippingZone`
- Produces in `src/lib/services/shipping.service.ts`:
  - `export interface ShippingRateConfig { metroManilaCentavos?: number; luzonCentavos?: number; visayasCentavos?: number; mindanaoRemoteCentavos?: number; freeThresholdCentavos?: number; }`
  - `export function calculateShippingFeeCentavos(province: string, subtotalCentavos: number, rates?: ShippingRateConfig): number`

- [ ] **Step 1: Write failing tests in `tests/unit/shipping-and-order.test.ts`**

Update the `calculateShippingFeeCentavos` describe block in `tests/unit/shipping-and-order.test.ts` to test all four zones, remote island provinces, Metro Manila–only free shipping, and legacy/unknown province strings:

```ts
describe("calculateShippingFeeCentavos", () => {
  it("charges ₱150 for Metro Manila / NCR under threshold", () => {
    expect(calculateShippingFeeCentavos("Metro Manila", 150000)).toBe(15000);
    expect(calculateShippingFeeCentavos("ncr", 299900)).toBe(15000);
    expect(calculateShippingFeeCentavos("Metro Manila - Makati", 100000)).toBe(15000);
  });

  it("charges ₱200 for Luzon (outside NCR) and ₱300 for Visayas", () => {
    expect(calculateShippingFeeCentavos("Laguna", 150000)).toBe(20000);
    expect(calculateShippingFeeCentavos("Benguet", 150000)).toBe(20000);
    expect(calculateShippingFeeCentavos("Cebu", 150000)).toBe(30000);
    expect(calculateShippingFeeCentavos("Cebu Province", 150000)).toBe(30000);
  });

  it("charges ₱350 for Mindanao and remote island provinces", () => {
    expect(calculateShippingFeeCentavos("Davao del Sur", 250000)).toBe(35000);
    expect(calculateShippingFeeCentavos("Palawan", 250000)).toBe(35000);
    expect(calculateShippingFeeCentavos("Batanes", 250000)).toBe(35000);
    expect(calculateShippingFeeCentavos("Unknown Area", 250000)).toBe(35000);
  });

  it("grants free shipping at threshold ONLY for Metro Manila", () => {
    expect(calculateShippingFeeCentavos("Metro Manila", 300000)).toBe(0);
    expect(calculateShippingFeeCentavos("Laguna", 300000)).toBe(20000);
    expect(calculateShippingFeeCentavos("Cebu", 300000)).toBe(30000);
    expect(calculateShippingFeeCentavos("Davao del Sur", 450000)).toBe(35000);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/shipping-and-order.test.ts`
Expected: FAIL (currently returns `25000` for Laguna/Cebu/Davao and `0` for Cebu/Davao at `300000`).

- [ ] **Step 3: Create `src/lib/utils/philippine-provinces.ts`**

Implement `ShippingZone`, `SHIPPING_ZONE_LABELS`, `PHILIPPINE_PROVINCES` (covering Metro Manila, all Luzon provinces, all Visayas provinces, and all Mindanao + remote island provinces: Palawan, Batanes, Marinduque, Romblon, Catanduanes, Masbate, Camiguin, Dinagat Islands, Basilan, Sulu, Tawi-Tawi), and `resolveShippingZone(province: string): ShippingZone`:
- Normalize input (`trim().toLowerCase()`, strip `" province"` suffix).
- Check Metro Manila keywords (`"metro manila"`, `"ncr"`, `"national capital"`).
- Check exact or substring match against `PHILIPPINE_PROVINCES` (checking `mindanao_remote` / island provinces before `luzon` so `"Palawan"` or `"Batanes"` never falls into Luzon).
- Fall back to `"mindanao_remote"` for unrecognized non-empty strings so unknown destinations never undercharge.

- [ ] **Step 4: Update `calculateShippingFeeCentavos` in `src/lib/services/shipping.service.ts`**

Use `resolveShippingZone(province)` and `ShippingRateConfig` (`metroManilaCentavos` default `15000`, `luzonCentavos` default `20000`, `visayasCentavos` default `30000`, `mindanaoRemoteCentavos` default `35000`, `freeThresholdCentavos` default `300000`). Return `0` only when `zone === "metro_manila" && (freeThreshold === 0 || subtotalCentavos >= freeThreshold)`.

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run tests/unit/shipping-and-order.test.ts`
Expected: PASS (all 8 tests in `shipping-and-order.test.ts`).

- [ ] **Step 6: Commit**

```bash
git add src/lib/utils/philippine-provinces.ts src/lib/services/shipping.service.ts tests/unit/shipping-and-order.test.ts
git commit -m "feat(shipping): add 4-zone Philippine shipping calculation"
```

---

### Task 2: Database Migration, Types, Settings Service, Validators & Order Service

**Files:**
- Create: `supabase/migrations/0013_add_regional_shipping_tiers.sql`
- Modify: `src/types/database.types.ts:520-554`
- Modify: `src/types/domain.types.ts:196-210`
- Modify: `src/lib/services/settings.service.ts:9-48`
- Modify: `src/lib/validators/settings.validator.ts:1-60`
- Modify: `src/app/actions/settings.actions.ts:18-45`
- Modify: `src/lib/services/order.service.ts:202-211`
- Test: `tests/unit/store-settings.test.ts`

**Interfaces:**
- Consumes: `calculateShippingFeeCentavos` and `ShippingRateConfig` from Task 1.
- Produces:
  - `StoreSettings` fields: `luzon_shipping_centavos: number`, `visayas_shipping_centavos: number`, `mindanao_shipping_centavos: number`.
  - `storeSettingsInputSchema` fields: `luzonShippingPesos`, `visayasShippingPesos`, `mindanaoShippingPesos` (finite numbers `>= 0`).

- [ ] **Step 1: Update `tests/unit/store-settings.test.ts` with failing tests**

Update `storeSettingsInputSchema.parse` and `calculateShippingFeeCentavos` assertions in `tests/unit/store-settings.test.ts` to include `luzonShippingPesos: 225.5`, `visayasShippingPesos: 310`, `mindanaoShippingPesos: 365` (expecting `22550`, `31000`, `36500`), negative-value rejection for the new fields, and Metro Manila–only free shipping with dynamic `rates`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/unit/store-settings.test.ts`
Expected: FAIL (missing `luzon_shipping_centavos`, `visayas_shipping_centavos`, `mindanao_shipping_centavos` in payload).

- [ ] **Step 3: Create migration `supabase/migrations/0013_add_regional_shipping_tiers.sql`**

Add `luzon_shipping_centavos integer not null default 20000 check (luzon_shipping_centavos >= 0)`, `visayas_shipping_centavos integer not null default 30000 check (visayas_shipping_centavos >= 0)`, and `mindanao_shipping_centavos integer not null default 35000 check (mindanao_shipping_centavos >= 0)` to `public.store_settings`.

- [ ] **Step 4: Update types, settings service, validators, actions, and order service**

- Add the three columns to `store_settings` in `src/types/database.types.ts` and `StoreSettings` in `src/types/domain.types.ts`.
- Add defaults (`20000`, `30000`, `35000`) and column mappings in `src/lib/services/settings.service.ts`.
- Add `luzonShippingPesos`, `visayasShippingPesos`, `mindanaoShippingPesos` to `storeSettingsInputSchema` and `toStoreSettingsUpdatePayload` in `src/lib/validators/settings.validator.ts` (keep `provincialShippingPesos` optional/defaulted if needed or omit from payload if not submitted; keep `provincial_shipping_centavos` column in DB untouched).
- Parse the three new form fields in `src/app/actions/settings.actions.ts`.
- Pass `luzonCentavos: settings.luzon_shipping_centavos`, `visayasCentavos: settings.visayas_shipping_centavos`, `mindanaoRemoteCentavos: settings.mindanao_shipping_centavos` into `calculateShippingFeeCentavos` in `src/lib/services/order.service.ts`.

- [ ] **Step 5: Run tests and typecheck**

Run: `npx vitest run tests/unit/store-settings.test.ts` and `npm run typecheck`
Expected: PASS and 0 TypeScript errors.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/0013_add_regional_shipping_tiers.sql src/types/database.types.ts src/types/domain.types.ts src/lib/services/settings.service.ts src/lib/validators/settings.validator.ts src/app/actions/settings.actions.ts src/lib/services/order.service.ts tests/unit/store-settings.test.ts
git commit -m "feat(settings): persist and validate regional shipping tier rates"
```

---

### Task 3: Admin `StoreSettingsForm` UI

**Files:**
- Modify: `src/components/admin/StoreSettingsForm.tsx:100-170`

**Interfaces:**
- Consumes: `StoreSettings` fields from Task 2 and form field names (`metroManilaShippingPesos`, `luzonShippingPesos`, `visayasShippingPesos`, `mindanaoShippingPesos`, `freeShippingThresholdPesos`) from `updateStoreSettingsAction`.

- [ ] **Step 1: Update `src/components/admin/StoreSettingsForm.tsx`**

Replace the single `provincialShippingPesos` input with three labeled numeric peso inputs (`step="0.01"`, `min={0}`):
- `luzonShippingPesos` ("Luzon (outside NCR) (PHP)", default `settings.luzon_shipping_centavos / 100`)
- `visayasShippingPesos` ("Visayas (PHP)", default `settings.visayas_shipping_centavos / 100`)
- `mindanaoShippingPesos` ("Mindanao & Remote Islands (PHP)", default `settings.mindanao_shipping_centavos / 100`)
Update the Free Shipping Threshold helper text to clarify: `Applies to Metro Manila orders only. Set to 0 to disable.`

- [ ] **Step 2: Verify typecheck and tests**

Run: `npm run typecheck` and `npm test`
Expected: 0 TypeScript errors and all unit tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/components/admin/StoreSettingsForm.tsx
git commit -m "feat(admin): add regional shipping tier inputs to store settings"
```

---

### Task 4: Checkout Province Selector & Live Zone Fee Estimate

**Files:**
- Modify: `src/components/checkout/CheckoutForm.tsx:21-42,340-360,425-445`

**Interfaces:**
- Consumes: `PHILIPPINE_PROVINCES`, `SHIPPING_ZONE_LABELS`, `resolveShippingZone` from Task 1, `calculateShippingFeeCentavos` from Task 1, and `StoreSettings` fields from Task 2.

- [ ] **Step 1: Update `src/components/checkout/CheckoutForm.tsx`**

- Remove the local `estimateShippingCentavos` helper and instead call `calculateShippingFeeCentavos(province, subtotal, { metroManilaCentavos: storeSettings?.metro_manila_shipping_centavos, luzonCentavos: storeSettings?.luzon_shipping_centavos, visayasCentavos: storeSettings?.visayas_shipping_centavos, mindanaoRemoteCentavos: storeSettings?.mindanao_shipping_centavos, freeThresholdCentavos: storeSettings?.free_shipping_threshold_centavos })`.
- Replace `<Input id="ship-province" ... />` with a styled `<select id="ship-province">` containing `<optgroup>` sections for `Metro Manila (NCR)`, `Luzon (outside NCR)`, `Visayas`, and `Mindanao & Remote Islands` from `PHILIPPINE_PROVINCES`. If a saved address has a legacy `province` string not matching an exact option name, include a fallback `<option value={province}>{province}</option>` so selecting a saved address never loses its value.
- In the Order Summary shipping row, display the resolved zone label (e.g., `Shipping (Visayas)` via `SHIPPING_ZONE_LABELS[resolveShippingZone(province)]`) alongside the calculated fee.

- [ ] **Step 2: Verify typecheck and tests**

Run: `npm run typecheck` and `npm test`
Expected: 0 TypeScript errors and all unit tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/components/checkout/CheckoutForm.tsx
git commit -m "feat(checkout): replace free-text province with regional selector"
```

---

### Task 5: Storefront Shipping Page & Copy Alignment

**Files:**
- Modify: `src/app/(storefront)/shipping/page.tsx:18-69`
- Modify: `src/app/(storefront)/page.tsx:254-262`
- Modify: `src/components/storefront/VariantSelector.tsx:442-449`

**Interfaces:**
- Consumes: `StoreSettings` fields (`metro_manila_shipping_centavos`, `luzon_shipping_centavos`, `visayas_shipping_centavos`, `mindanao_shipping_centavos`, `free_shipping_threshold_centavos`) from Task 2.

- [ ] **Step 1: Update `src/app/(storefront)/shipping/page.tsx`**

Display cards for all four regional tiers (**Metro Manila**, **Luzon (outside NCR)**, **Visayas**, **Mindanao & Remote Islands**) using `getStoreSettings()`, plus the **Free Metro Manila Shipping** card explicitly stating it applies to Metro Manila orders at or above the threshold.

- [ ] **Step 2: Update storefront summary copy**

- In `src/app/(storefront)/page.tsx:258`, update the banner text to reflect regional PH rates (e.g., `₱150 Metro Manila · Regional PH Shipping ₱200–₱350`).
- In `src/components/storefront/VariantSelector.tsx:445`, update the delivery line to `Nationwide PH Delivery (Metro Manila ₱150 · Regional rates ₱200–₱350 · Free Metro Manila shipping over ₱5,000)`.

- [ ] **Step 3: Run full verification**

Run: `npm run typecheck`, `npm run lint`, and `npm test`
Expected: 0 TypeScript errors, 0 ESLint errors, and all Vitest tests pass.

- [ ] **Step 4: Commit**

```bash
git add src/app/(storefront)/shipping/page.tsx src/app/(storefront)/page.tsx src/components/storefront/VariantSelector.tsx
git commit -m "feat(storefront): display 4 regional shipping tiers on shipping page and copy"
```
