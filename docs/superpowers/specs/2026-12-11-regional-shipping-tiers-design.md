# Regional Shipping Tiers Design

**Date:** 2026-12-11
**Size:** Small change

## Intent & Why

Currently, shipping in the store is split into only two flat tiers: **Metro Manila** (₱150 default) and **Provincial** (₱250 default), with free shipping applied nationwide once an order reaches the free-shipping threshold. Shipping to farther regions like Visayas, Mindanao, and remote island provinces costs more in practice than nearby Luzon provinces, and waiving shipping nationwide for high-subtotal orders eats into margins on distant deliveries.

Expanding to four regional/island-group tiers lets the store charge fair, predictable shipping fees for farther destinations while keeping free shipping focused on Metro Manila.

## Goals, Non-Goals & Anti-Goals

- **Goals:**
  - Support four configurable Philippine shipping zones: **Metro Manila**, **Luzon (outside NCR)**, **Visayas**, and **Mindanao & Remote Island Provinces**.
  - Apply the free-shipping threshold **only to Metro Manila** orders; Luzon, Visayas, and Mindanao/Remote Island orders still pay their zone fee.
  - Replace free-text province entry at checkout with a structured Philippine province selector so every address maps reliably to a zone.
  - Keep Admin Settings, checkout estimates, server-side fee calculation, and storefront shipping info consistent.
- **Non-Goals:**
  - Exact kilometer/distance calculation from a warehouse.
  - Live third-party courier API rate quoting or weight/dimension-based shipping.
- **Anti-Goals:**
  - Never trust shipping fees submitted from the browser; `calculateShippingFeeCentavos` remains authoritative on the server.
  - Do not silently fall back to a wrong low rate if a legacy saved address has an unrecognized province string—treat unknown/legacy provincial strings safely (e.g., map via keyword normalization or default to the highest/safe fallback) and let users update saved addresses via the same province list.

## Constraints

- Rates are stored in integer centavos in Supabase `store_settings` and edited in pesos in Admin Settings.
- Existing `store_settings` rows and saved `shipping_addresses` in production must migrate cleanly without breaking existing orders.

## Approaches Considered

1. **Regional / Island-Group Tiers (Chosen):** Expand `store_settings` and `shipping.service.ts` from 2 tiers to 4 Philippine zones (Metro Manila, Luzon, Visayas, Mindanao & Remote Islands) paired with a structured province dropdown at checkout.
   - *Tradeoffs:* Mirrors standard Philippine courier pricing, requires no external APIs or ongoing fees, and builds directly on existing settings/checkout architecture; does not vary by exact kilometer distance within a region.
2. **Base Rate + Remote/Far-Area Surcharge:** Keep 2 base tiers and add a flat surcharge for a list of far provinces/postal codes.
   - *Tradeoffs:* Smaller schema change, but less flexible when Luzon, Visayas, and Mindanao each have distinct courier costs.
3. **Distance-Based or Live Courier API Calculation:** Geocode addresses or call courier APIs (Lalamove, J&T, etc.) at checkout.
   - *Tradeoffs:* Exact per-km or live parcel pricing, but introduces API keys, billing, latency, and failure modes.

**Why Approach 1:** It matches how Philippine couriers price nationwide delivery, keeps checkout instant and predictable, and extends the existing `store_settings` + `calculateShippingFeeCentavos` design cleanly.

## Decided Design

- **Four Zones & Proposed Default Rates:**
  - **Metro Manila (NCR):** ₱150 (`15000` centavos)
  - **Luzon (outside NCR, excluding remote island provinces):** ₱200 (`20000` centavos)
  - **Visayas:** ₱300 (`30000` centavos)
  - **Mindanao & Remote Island Provinces** (e.g., Palawan, Batanes, Sulu, Tawi-Tawi, Basilan, Dinagat Islands, Camiguin, Romblon, Marinduque, Catanduanes, Masbate): ₱350 (`35000` centavos)
- **Free Shipping Rule:** When `subtotalCentavos >= freeThreshold` (and `freeThreshold > 0`), shipping is `0` **only if the resolved zone is Metro Manila**. All other zones pay their configured zone rate.
- **Database & Settings (`store_settings`):**
  - Add a new migration after `0012_add_guest_checkout.sql` adding `luzon_shipping_centavos`, `visayas_shipping_centavos`, and `mindanao_shipping_centavos` (with defaults `20000`, `30000`, `35000`), while keeping `metro_manila_shipping_centavos` (default `15000`) and `provincial_shipping_centavos` (optional/legacy fallback or migrated cleanly).
  - Update `StoreSettings` types, `settings.service.ts`, `settings.validator.ts`, `settings.actions.ts`, and `StoreSettingsForm.tsx` so admins can configure all four zone rates.
- **Province Mapping & Checkout (`shipping.service.ts`, `CheckoutForm.tsx`):**
  - Introduce a shared, typed Philippine province-to-zone list/helper used by both client UI and server calculation.
  - Replace the free-text `Province / Region` input in `CheckoutForm.tsx` (and any saved-address editor) with a province selector populated from that list, showing the customer their resolved zone and fee before order placement.
  - `order.service.ts` passes all four zone rates from `getStoreSettings()` into `calculateShippingFeeCentavos`.
- **Storefront Display:**
  - Update `/shipping` (`src/app/(storefront)/shipping/page.tsx`) to display all four zone rates and clearly state that free shipping above the threshold applies to Metro Manila only.
  - Align any storefront/cart/product copy (e.g., `src/app/(storefront)/page.tsx`, `VariantSelector.tsx`, `shipping-progress.ts`) so it reflects the 4-zone structure and Metro Manila–only free shipping.

## Left to the Builder

- Exact list and grouping of all Philippine provinces into Luzon, Visayas, and Mindanao/Remote Island Provinces, plus graceful handling of any legacy free-text `province` values on existing saved addresses.
- Updating unit/integration tests for `calculateShippingFeeCentavos` and settings validation.
