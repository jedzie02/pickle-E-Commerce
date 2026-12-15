import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { getStoreSettings } from "@/lib/services/settings.service";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Contact & Support",
  description: `Order tracking, GCash QR payment verification help, and 30-day warranty support for ${BRAND.name}.`,
};

async function ContactStoreDetails() {
  await io();
  const settings = await getStoreSettings();
  const accountName =
    settings.gcash_account_name?.trim() ||
    process.env.NEXT_PUBLIC_GCASH_ACCOUNT_NAME?.trim() ||
    BRAND.name;
  const accountNumber =
    settings.gcash_account_number?.trim() ||
    process.env.NEXT_PUBLIC_GCASH_ACCOUNT_NUMBER?.trim() ||
    null;

  return (
    <Card className="rounded-lg border-[#DCE2DC] bg-[#F7F8F5] shadow-none">
      <CardHeader>
        <CardTitle className="font-display text-base font-bold text-[#0E2439]">
          Store Payment &amp; Verification Contact
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 text-sm text-[#0E2439]">
        <div className="flex justify-between gap-4">
          <span className="text-[#5A6772]">Store Name</span>
          <span className="font-semibold">{accountName}</span>
        </div>
        {accountNumber ? (
          <>
            <Separator className="bg-[#DCE2DC]" />
            <div className="flex justify-between gap-4">
              <span className="text-[#5A6772]">GCash / Mobile</span>
              <span className="font-mono font-semibold tabular-nums">
                {accountNumber}
              </span>
            </div>
          </>
        ) : null}
      </CardContent>
    </Card>
  );
}

export default function ContactPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10 sm:px-8">
      <div className="space-y-2">
        <Badge variant="outline" className="border-[#DCE2DC] text-[#1B5E3F]">
          Customer Support
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0E2439]">
          Contact &amp; Support
        </h1>
        <p className="text-sm text-[#5A6772] sm:text-base">
          Quick links for tracking orders, updating GCash payment proof, and filing warranty claims.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base font-bold text-[#0E2439]">
              Order Tracking
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs leading-relaxed text-[#5A6772]">
            <p>
              View live order status, courier name, and your tracking number in one place.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/orders/track"
                className="inline-block font-semibold text-[#1B5E3F] underline"
              >
                Track Guest Order
              </Link>
              <Link
                href="/account/orders"
                className="inline-block font-semibold text-[#1B5E3F] underline"
              >
                Go to My Orders
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base font-bold text-[#0E2439]">
              GCash Verification
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs leading-relaxed text-[#5A6772]">
            <p>
              Need to fix a 13-digit GCash reference number or upload a clearer receipt? Open your order to resubmit anytime.
            </p>
            <Link
              href="/account/orders"
              className="inline-block font-semibold text-[#1B5E3F] underline"
            >
              Update Payment Proof
            </Link>
          </CardContent>
        </Card>

        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base font-bold text-[#0E2439]">
              Warranty Claims
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs leading-relaxed text-[#5A6772]">
            <p>
              Have your order number and photos ready for our 30-day manufacturing defect review.
            </p>
            <Link
              href="/warranty"
              className="inline-block font-semibold text-[#1B5E3F] underline"
            >
              Read Warranty Policy
            </Link>
          </CardContent>
        </Card>
      </div>

      <Suspense
        fallback={
          <div className="h-28 animate-pulse rounded-lg bg-[#DCE2DC]/60" />
        }
      >
        <ContactStoreDetails />
      </Suspense>
    </main>
  );
}
