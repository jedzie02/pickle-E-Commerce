import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms governing orders, PHP pricing, stock reservations, Stripe and GCash QR payments, shipping, and warranty on ${BRAND.name}.`,
};

export default function TermsOfServicePage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10 sm:px-8">
      <div className="space-y-2">
        <Badge variant="outline" className="border-[#DCE2DC] text-[#1B5E3F]">
          Store Terms
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0E2439]">
          Terms of Service
        </h1>
        <p className="text-sm text-[#5A6772] sm:text-base">
          Effective December 2026 · By placing an order on {BRAND.name}, you agree to the terms below.
        </p>
      </div>

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg font-bold text-[#0E2439]">
            1. Pricing, Stock &amp; Reservations
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-[#5A6772]">
          <p>
            All prices are displayed and charged in Philippine Pesos (PHP / ₱). Final item prices, shipping fees, and stock availability are verified on our server at checkout.
          </p>
          <p>
            Submitting an order temporarily reserves inventory so another buyer cannot purchase the same unit while you complete payment. Unpaid Stripe reservations automatically expire after 30 minutes, and unverified GCash QR reservations may be released if valid payment proof is not confirmed.
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg font-bold text-[#0E2439]">
            2. Payments (Stripe Card &amp; GCash QR)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-[#5A6772]">
          <p>
            <strong>Card Payments:</strong> Processed securely through Stripe Checkout. Orders move to processing once Stripe confirms payment.
          </p>
          <p>
            <strong>GCash QR Payments:</strong> Buyers must transfer the exact PHP order total and submit a valid 13-digit GCash reference number (with an optional receipt screenshot). Orders are confirmed once our store team verifies receipt of funds.
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg font-bold text-[#0E2439]">
            3. Shipping, Cancellations &amp; 30-Day Warranty
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-[#5A6772]">
          <p>
            We ship nationwide across the Philippines with Metro Manila and Provincial shipping rates (and free shipping above our current store threshold). See our{" "}
            <Link
              href="/shipping"
              className="font-semibold text-[#1B5E3F] underline underline-offset-4"
            >
              Shipping &amp; Delivery
            </Link>{" "}
            page for current rates.
          </p>
          <p>
            All authentic {BRAND.name} gear carries a 30-day manufacturing defect warranty from delivery. Review eligibility and claim steps on our{" "}
            <Link
              href="/warranty"
              className="font-semibold text-[#1B5E3F] underline underline-offset-4"
            >
              30-Day Warranty
            </Link>{" "}
            page.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
