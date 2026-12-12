import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "30-Day Warranty",
  description: `30-day manufacturing defect warranty coverage, exclusions, and claim steps for ${BRAND.name} pickleball paddles and gear.`,
};

export default function WarrantyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10 sm:px-8">
      <div className="space-y-2">
        <Badge className="bg-[#C8E636] font-bold text-[#0E2439]">
          Store Guarantee
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0E2439]">
          30-Day Manufacturing Defect Warranty
        </h1>
        <p className="text-sm text-[#5A6772] sm:text-base">
          Authentic house-brand pickleball gear backed by a 30-day manufacturing defect warranty from the date of delivery.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-display text-base font-bold text-[#1B5E3F]">
              <ShieldCheck className="h-4 w-4" />
              What Is Covered
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[#0E2439]">
            <p>• Core delamination or premature honeycomb collapse</p>
            <p>• Edge-guard separation not caused by court impact</p>
            <p>• Handle, throat, or butt-cap structural defects</p>
          </CardContent>
        </Card>

        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader>
            <CardTitle className="font-display text-base font-bold text-[#0E2439]">
              What Is Excluded
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[#5A6772]">
            <p>• Normal court scuffs, surface scratches, and edge rash</p>
            <p>• Overgrip wear, tape residue, and cosmetic fading</p>
            <p>• Accidental drops, paddle-to-paddle clashes, or heat damage</p>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-lg border-[#DCE2DC] bg-[#F7F8F5] shadow-none">
        <CardHeader>
          <CardTitle className="font-display text-base font-bold text-[#0E2439]">
            How to File a Warranty Claim
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-[#0E2439]">
          <p>
            1. Locate your order number (for example,{" "}
            <span className="font-mono font-semibold">PB-YYYYMMDD-XXXXXX</span>)
            in{" "}
            <Link
              href="/account/orders"
              className="font-semibold text-[#1B5E3F] underline"
            >
              My Orders
            </Link>
            .
          </p>
          <Separator className="bg-[#DCE2DC]" />
          <p>
            2. Capture clear photos or a short video showing the defect and the paddle face/edge.
          </p>
          <Separator className="bg-[#DCE2DC]" />
          <p>
            3. Reach out via our{" "}
            <Link
              href="/contact"
              className="font-semibold text-[#1B5E3F] underline"
            >
              Contact &amp; Support
            </Link>{" "}
            page with your order number and media for review.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
