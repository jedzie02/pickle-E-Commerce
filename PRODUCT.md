# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Storefront Customers:** Both casual/recreational court players and competitive club/tournament players across the Philippines looking for paddles, balls, bags, and court gear.
- **Store Owner / Admin:** Single-store operator managing categories, products, variants, live inventory, shipping tracking, and Stripe / GCash QR order verification via `/admin`.

## Product Purpose

**Dink & Smash PH** is a dedicated single-brand pickleball e-commerce web application for the Philippines, priced in Philippine Peso (`PHP / ₱`, stored as integer centavos) with real-time stock reservation, Stripe Card checkout, and GCash QR payment verification.

## Positioning

Unlike generic Shopee or Lazada marketplace listings, Dink & Smash PH is a dedicated single-brand pickleball store that helps players choose the right paddle by **Skill Level** (Beginner, Intermediate, Advanced / Pro) and **Playstyle** (Power, Control, All-Court), backed by clear specs, real-time stock tracking, and seamless Stripe + GCash QR checkout.

## Operating Context

- **Market & Currency:** Philippines (`PHP / ₱`), integer centavos across database and Stripe sessions.
- **Shipping:** Nationwide delivery with Metro Manila (`₱150`) and Provincial (`₱250`) shipping rates and free-shipping threshold.
- **Payments:** Card via Stripe Checkout (webhook-verified) and GCash QR (13-digit reference number + optional receipt upload, verified by admin in `/admin/orders/[id]`).
- **Inventory:** Temporary stock reservation during checkout, converted to permanent deduction upon payment confirmation (`confirm_order_payment`) or released on cancellation/expiry (`release_order_reservation`).

## Capabilities and Constraints

- All prices, shipping fees, and stock availability are authoritative on the server (Supabase PostgreSQL + RLS + `service_role` RPCs).
- Paddle discovery supports optional `skill_level` (`beginner`, `intermediate`, `advanced`) and `playstyle` (`power`, `control`, `all_court`) attributes; non-paddle items leave them null.
- **Strict Copy Guardrail:** Do NOT include unverified physical store addresses or same-day BGC/Makati dispatch cutoffs unless explicitly configured in store settings.

## Brand Commitments

- **Brand Name:** Dink & Smash PH.
- **Delivery:** Nationwide Philippine delivery (Metro Manila & Provincial shipping rates).
- **Warranty & Authenticity:** Authentic house-brand gear backed by a 30-day manufacturing defect warranty.

## Evidence on Hand

- `docs/PROJECT_DOCS.md` — Technical documentation, route map, services, and database schema.
- `supabase/migrations/` (`0001` through `0010`) — Production schema, RLS policies, inventory RPCs, and storage buckets (`product-images`, `payment-receipts`).
- `public/gcash-qr.jpg` — Store GCash QR code image.

## Product Principles

- **Guided Paddle Discovery:** Help players narrow paddles by Skill Level and Playstyle with live stock visibility before diving into SKUs.
- **Server-First Trust:** Keep pricing, stock locks, and payment state transitions strictly server-authoritative.
- **Transparent PHP Checkout:** Support both instant Card (Stripe) and local GCash QR flows with clear status visibility from cart to delivery.
- **Verified Claims Only:** Never display unverified store addresses or dispatch cutoffs.
