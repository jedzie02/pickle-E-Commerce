import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { Truck } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { getStoreSettings } from "@/lib/services/settings.service";
import { formatPhp } from "@/lib/utils/currency";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Shipping & Delivery",
  description: `Nationwide Philippine shipping rates, free Metro Manila shipping threshold, and courier partners for ${BRAND.name}.`,
};

async function ShippingRatesContent() {
  await io();
  const settings = await getStoreSettings();

  return (
    <div className="space-y-6">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-sm font-bold text-[#5A6772]">
              Metro Manila (NCR)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E2439]">
              {formatPhp(settings.metro_manila_shipping_centavos)}
            </p>
            <p className="text-xs text-[#5A6772]">Estimated 1–3 business days</p>
          </CardContent>
        </Card>

        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-sm font-bold text-[#5A6772]">
              Luzon (outside NCR)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E2439]">
              {formatPhp(settings.luzon_shipping_centavos)}
            </p>
            <p className="text-xs text-[#5A6772]">Estimated 2–5 business days</p>
          </CardContent>
        </Card>

        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-sm font-bold text-[#5A6772]">
              Visayas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E2439]">
              {formatPhp(settings.visayas_shipping_centavos)}
            </p>
            <p className="text-xs text-[#5A6772]">Estimated 4–7 business days</p>
          </CardContent>
        </Card>

        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-sm font-bold text-[#5A6772]">
              Mindanao &amp; Remote Islands
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#0E2439]">
              {formatPhp(settings.mindanao_shipping_centavos)}
            </p>
            <p className="text-xs text-[#5A6772]">Estimated 5–9 business days</p>
          </CardContent>
        </Card>

        <Card className="rounded-lg border-[#1B5E3F]/30 bg-[#F7F8F5] shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-sm font-bold text-[#1B5E3F]">
              Free Metro Manila Shipping
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1">
            <p className="font-mono text-2xl font-bold tabular-nums text-[#1B5E3F]">
              {formatPhp(settings.free_shipping_threshold_centavos)}+
            </p>
            <p className="text-xs text-[#5A6772]">
              Applies to Metro Manila orders only
            </p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-[#0E2439]">
            <Truck className="h-4 w-4 text-[#1B5E3F]" />
            Courier Partners &amp; Order Tracking
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[#0E2439]">
          <p>
            Orders are dispatched nationwide via trusted Philippine couriers including{" "}
            <span className="font-semibold">J&amp;T Express</span>,{" "}
            <span className="font-semibold">LBC</span>, and{" "}
            <span className="font-semibold">Lalamove</span>.
          </p>
          <Separator className="bg-[#DCE2DC]" />
          <p className="text-[#5A6772]">
            Once your order is packed and handed off, your courier name and tracking number appear directly in{" "}
            <Link
              href="/account/orders"
              className="font-semibold text-[#1B5E3F] underline"
            >
              My Orders
            </Link>
            .
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ShippingPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10 sm:px-8">
      <div className="space-y-2">
        <Badge className="bg-[#1B5E3F] text-white">Nationwide PH Delivery</Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0E2439]">
          Shipping &amp; Delivery
        </h1>
        <p className="text-sm text-[#5A6772] sm:text-base">
          Transparent PHP shipping rates across Metro Manila and provincial destinations.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-48 animate-pulse rounded-lg bg-[#DCE2DC]/60" />
        }
      >
        <ShippingRatesContent />
      </Suspense>
    </main>
  );
}
