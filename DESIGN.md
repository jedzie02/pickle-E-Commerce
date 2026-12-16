# Design System — CourtLab PH (`Baseline // PH`)

> Documented from the built Core Storefront implementation (`src/app/globals.css`, `src/app/layout.tsx`, and Core Storefront components).

## 1. Visual World & Aesthetic Thesis

**Baseline // PH** is a high-contrast athletic flagship system inspired by modern court-drop culture (NikeCourt / Selkirk Labs). It pairs full-bleed **Obsidian Court Asphalt** (`#0E1014`) poster sections and chrome with **Pure Studio White** (`#FFFFFF`) and **Studio Stage Grey** (`#F4F5F6`) product walls so photography and real PHP pricing lead immediately, punctuated by **Electric Court Volt** (`#D4F82A`) primary actions and **Hardcourt Blue** (`#1D4ED8`) performance telemetry.

## 2. Color Tokens (`src/app/globals.css`)

| Role | Token | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Studio Ground | `--background` | `#FFFFFF` | Storefront page canvas, card bodies, filter dock |
| Primary Ink | `--foreground` / `--obsidian` | `#0E1014` | Headlines, Navbar, Hero, Footer, active pills, primary buttons on white |
| Elevated Dark Surface | `--asphalt` | `#171A21` | Hero Featured Drop Card, Paddle Quiz option cards |
| Dark Hairline | `--asphalt-border` | `#262B36` | Subtle 1px dividers on dark obsidian surfaces |
| Studio Stage | `--stage` | `#F4F5F6` | Product photo stages (`mix-blend-multiply` seamless cutout), inputs, guarantee panels |
| Electric Court Volt | `--volt` | `#D4F82A` | Primary hero/PDP/checkout CTAs, Volt marquee band, Navbar `BAG` pill, telemetry bars (`#0E1014` text for AAA contrast) |
| Volt Hover | `--volt-hover` | `#C3E81A` | Hover state for Volt buttons |
| Hardcourt Blue | `--hardcourt-blue` | `#1D4ED8` | Corner spec pills (`PWR 94`), brand labels, active playstyle pills, links, focus rings |
| Light Hairline | `--court-line` | `#E5E7EB` | Card borders, section rules, table separators |
| Muted Ink (Light) | `--court-muted` | `#4B5563` | Secondary copy, metadata, labels on white (≥ 4.5:1) |
| Muted Ink (Dark) | `--asphalt-muted` | `#A1A9B8` | Secondary copy and nav links on obsidian (≥ 4.5:1) |
| Live Stock Signal | `--stock-green` | `#15803D` | In-stock status dot on light surfaces |

## 3. Typography (`next/font/google` in `src/app/layout.tsx`)

- **Display (`--font-display`):** `Oswald` (`500`, `600`, `700`) — Monumental uppercase headlines (`BUILT FOR PHILIPPINE COURTS.`), section headers, product titles, and modal/drawer titles (`tracking-tight`, tight leading `0.94–1.05`).
- **UI & Body (`--font-sans`):** `Manrope` (`400`, `500`, `600`, `700`) — Descriptions, form controls, navigation, guarantees.
- **Data & Pricing (`--font-mono`):** `JetBrains Mono` (`500`, `600`, `700`) — All PHP (`₱`) prices, SKUs, stock counts, performance ratings (`PWR / CTL / SPN`), and uppercase micro-pills (`tabular-nums`).

## 4. Browser Surfaces & Motion

- **Themed Browser Surfaces:** `::selection` uses `#D4F82A` background with `#0E1014` ink; `caret-color` uses `#1D4ED8`; custom subtle scrollbar thumb transitions to `#0E1014` on hover.
- **Motion Grammar ("Sweet Spot Telemetry"):** Natural exponential deceleration (`cubic-bezier(0.16, 1, 0.3, 1)` / `TELEMETRY_EASE`) with full `prefers-reduced-motion` support; clip-masked hero headline entrance; pointer-reactive 3D tilt + silhouette-masked specular sheen on `FloatingHeroPaddle` (auto-pauses offscreen and on hidden tabs); continuous Volt marquee pauses on hover; anchored `ProductCard` frames (zero hover-edge flicker) with `75ms` hover-intent GPU `scaleX` telemetry bars; `#D4F82A` Volt `launchBallToBag` flight synchronized with `courtlab:bag-catch` Navbar `BAG` pill recoil; shared-element `layoutId` PDP variation tiles, viewport-triggered `Power / Control / Spin` bars, and GPU `scaleX()` Free Metro Manila Shipping bar + `AnimatePresence` row removal in the Cart Drawer.

## 5. Core Component & Layout Architecture

- **Navbar (`src/components/layout/Navbar.tsx`)**: Sticky Obsidian `#0E1014/95` bar with adaptive `COURTLAB` + Volt `PH` wordmark, uppercase desktop links (`lg:flex`), Volt `BAG` pill with Obsidian count badge, and compact mobile controls (`Account` icon-only below `sm`) so `375px` mobile never clips.
- **Homepage (`src/app/(storefront)/page.tsx` & `FloatingHeroPaddle.tsx`)**: Full-bleed Obsidian Poster Hero with an automatic edge-flood-fill cutout floating paddle (`FloatingHeroPaddle`, tilted with silhouette drop-shadow and breaking cleanly across the Volt marquee seam on desktop) + live `Quick Add` Drop Spec Card -> Electric Volt Marquee Strip -> Pure-white 4-column Flagship Drop Wall -> Athletic Category Tile Grid -> Inline Obsidian 30-Second Paddle Quiz.
- **Catalog (`src/app/(storefront)/products/page.tsx`)**: Compact Obsidian header with Volt Quiz jump CTA -> Sticky Horizontal Filter Dock (scrollable category tabs + search/sort/stock row + compact Skill/Style pills) -> Immediate above-the-fold 4-column product wall -> High-contrast 30s Paddle Quiz.
- **Product Card (`src/components/storefront/ProductCard.tsx`)**: `#F4F5F6` stage with `mix-blend-multiply` studio cutouts, Hardcourt Blue corner stat pill (`PWR` / `CTRL` / `SPN`), hover telemetry drawer on desktop, inline PHP price + live stock dot + standalone 1-tap `QuickAddButton` (zero nested `<Link><Button>` elements).
- **Product Detail (`src/app/(storefront)/products/[slug]/page.tsx` & `VariantSelector.tsx`)**: 7/5 split studio stage (`#F4F5F6` + hover zoom) alongside price/stock header, Obsidian `Performance Ratings` telemetry card, Obsidian/Volt variation tiles (`aria-pressed`), chunky Volt `Add to Cart`, Store Guarantee, Specifications table, and Obsidian Sticky Bottom Buy Bar.
- **Drop Bag Drawer (`src/components/cart/CartBadgeLink.tsx`)**: Obsidian header, `#F4F5F6` Free Metro Manila Shipping progress meter, studio thumbnails, tabular PHP totals, and full-width Volt `Proceed to Checkout` CTA.
- **Loading System (`NetLineLoader.tsx` & `RouteProgressBar.tsx`)**: Proposal 2 ("Net-Line Full Curtain") — top `2.5px` `#D4F82A` Electric Court Volt route progress bar on client-side navigations + centered Obsidian `#0E1014` full-curtain court stage split by a hairline net, animated court-blueprint SVG emblem, adaptive `BRAND.name` wordmark, and Volt telemetry scanner across root, storefront, and admin loading boundaries (`prefers-reduced-motion` supported, zero artificial delay).
