import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${BRAND.name} collects, uses, and protects your personal information under the Philippine Data Privacy Act of 2012 (RA 10173).`,
};

export default function PrivacyPolicyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10 sm:px-8">
      <div className="space-y-2">
        <Badge variant="outline" className="border-[#DCE2DC] text-[#1B5E3F]">
          Data Privacy Act (RA 10173)
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0E2439]">
          Privacy Policy
        </h1>
        <p className="text-sm text-[#5A6772] sm:text-base">
          Effective December 2026 · Applies to all orders, accounts, and support inquiries on {BRAND.name}.
        </p>
      </div>

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg font-bold text-[#0E2439]">
            1. Information We Collect
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-[#5A6772]">
          <p>
            When you create an account or check out as a guest, we collect only the information needed to process and deliver your order:
          </p>
          <ul className="list-disc space-y-1 pl-5">
            <li>Contact details: full name, email address, and Philippine mobile or landline number.</li>
            <li>Delivery details: street address, barangay, city/municipality, province/region, postal code, and optional delivery notes.</li>
            <li>Payment records: Stripe transaction metadata (we never store full credit or debit card numbers) or GCash QR reference numbers and optional payment screenshots you upload for manual verification.</li>
          </ul>
        </CardContent>
      </Card>

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg font-bold text-[#0E2439]">
            2. How We Use &amp; Share Your Data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-[#5A6772]">
          <p>
            We use your information strictly to reserve inventory, verify payments, dispatch parcels via Philippine couriers, send transactional order emails, and handle 30-day warranty claims.
          </p>
          <p>
            We do not sell or rent customer data. Information is shared only with trusted infrastructure and fulfillment partners required to complete your order: Supabase (database, authentication, and receipt storage), Stripe (card payment processing), Resend (transactional order emails), and our designated Philippine shipping couriers.
          </p>
        </CardContent>
      </Card>

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-lg font-bold text-[#0E2439]">
            3. Your Rights Under RA 10173
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm leading-relaxed text-[#5A6772]">
          <p>
            Under the Philippine Data Privacy Act of 2012, you have the right to access, correct, or request deletion of your personal data, subject to statutory record-keeping requirements for completed commercial transactions.
          </p>
          <p>
            To submit a privacy request or ask questions about your order data, visit our{" "}
            <Link
              href="/contact"
              className="font-semibold text-[#1B5E3F] underline underline-offset-4"
            >
              Contact &amp; Support
            </Link>{" "}
            page.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
