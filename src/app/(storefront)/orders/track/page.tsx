import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { getGuestOrderByToken } from "@/lib/services/order.service";
import { getStoreSettings } from "@/lib/services/settings.service";
import { formatPhp } from "@/lib/utils/currency";
import { GcashPaymentForm } from "@/components/checkout/GcashPaymentForm";
import { OrderStatusRail } from "@/components/checkout/OrderCelebrationMotion";
import { TrackOrderLookupForm } from "@/components/storefront/TrackOrderLookupForm";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Track Order",
  description: `Track your ${BRAND.name} guest order status, courier details, or resubmit GCash QR payment proof.`,
  robots: { index: false, follow: false },
};

function formatStatusLabel(value: string): string {
  return value.replace(/_/g, " ");
}

async function TrackOrderContent({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; token?: string }>;
}) {
  await io();
  const { orderId, token } = await searchParams;
  const cleanOrderId = orderId?.trim() || "";
  const cleanToken = token?.trim() || "";

  if (!cleanOrderId || !cleanToken) {
    return (
      <div className="space-y-6">
        <TrackOrderLookupForm />
        <p className="text-center text-sm text-[#5A6772]">
          Placed an order while signed in?{" "}
          <Link
            href="/account/orders"
            className="font-semibold text-[#1B5E3F] underline underline-offset-4"
          >
            View My Orders
          </Link>
        </p>
      </div>
    );
  }

  const [order, settings] = await Promise.all([
    getGuestOrderByToken(cleanOrderId, cleanToken),
    getStoreSettings(),
  ]);

  if (!order) {
    return (
      <div className="space-y-6">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          That order tracking link is invalid or expired. Enter your order number and checkout email below to look up your order.
        </div>
        <TrackOrderLookupForm />
      </div>
    );
  }

  const addr = order.shipping_address_snapshot;
  const canResubmitGcash =
    order.payment_method === "gcash_qr" &&
    order.order_status !== "cancelled" &&
    (order.payment_status === "unpaid" ||
      order.payment_status === "pending_verification" ||
      order.payment_status === "failed");

  const rawQrUrl =
    settings.gcash_qr_url ||
    process.env.NEXT_PUBLIC_GCASH_QR_URL?.trim() ||
    "/gcash-qr.jpg";
  const qrImageUrl =
    rawQrUrl.startsWith("/") || rawQrUrl.startsWith("http")
      ? rawQrUrl
      : `/${rawQrUrl}`;
  const accountName =
    settings.gcash_account_name?.trim() ||
    process.env.NEXT_PUBLIC_GCASH_ACCOUNT_NAME?.trim() ||
    BRAND.name;
  const accountNumber =
    settings.gcash_account_number?.trim() ||
    process.env.NEXT_PUBLIC_GCASH_ACCOUNT_NUMBER?.trim() ||
    null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1B5E3F]">
            Guest Order Status
          </p>
          <h2 className="font-mono text-2xl font-bold text-[#0E2439]">
            {order.order_number}
          </h2>
          <p className="mt-1 text-xs text-[#5A6772]">
            Placed on{" "}
            {new Date(order.created_at).toLocaleString("en-PH", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="capitalize border-[#DCE2DC] text-[#0E2439]">
            Order: {formatStatusLabel(order.order_status)}
          </Badge>
          <Badge className="capitalize bg-[#1B5E3F] text-white">
            Payment: {formatStatusLabel(order.payment_status)}
          </Badge>
        </div>
      </div>

      <OrderStatusRail
        orderStatus={order.order_status}
        paymentStatus={order.payment_status}
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base text-[#0E2439]">
              Shipping &amp; Tracking
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[#5A6772]">
            <p className="font-semibold text-[#0E2439]">{addr.recipientName}</p>
            <p>{addr.phone}</p>
            <p>
              {addr.streetLine1}
              {addr.streetLine2 ? `, ${addr.streetLine2}` : ""}
            </p>
            <p>
              Brgy. {addr.barangay}, {addr.city}, {addr.province}{" "}
              {addr.postalCode}
            </p>
            {order.shipping_courier || order.tracking_number ? (
              <div className="mt-3 rounded-md border border-[#DCE2DC] bg-[#F7F8F5] p-3 text-xs text-[#0E2439]">
                <p>
                  <span className="text-[#5A6772]">Courier:</span>{" "}
                  <strong>{order.shipping_courier ?? "Assigned"}</strong>
                </p>
                {order.tracking_number ? (
                  <p className="mt-1">
                    <span className="text-[#5A6772]">Tracking #:</span>{" "}
                    <span className="font-mono font-semibold">
                      {order.tracking_number}
                    </span>
                  </p>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-2">
            <CardTitle className="font-display text-base text-[#0E2439]">
              Payment Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-[#5A6772]">
            <div className="flex justify-between">
              <span>Method</span>
              <span className="font-medium text-[#0E2439]">
                {order.payment_method === "gcash_qr"
                  ? "GCash QR"
                  : "Card (Stripe)"}
              </span>
            </div>
            {order.gcash_reference_number ? (
              <div className="flex justify-between">
                <span>GCash Ref #</span>
                <span className="font-mono font-semibold text-[#0E2439]">
                  {order.gcash_reference_number}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums text-[#0E2439]">
                {formatPhp(order.subtotal_centavos)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Shipping</span>
              <span className="font-mono tabular-nums text-[#0E2439]">
                {order.shipping_fee_centavos === 0
                  ? "FREE"
                  : formatPhp(order.shipping_fee_centavos)}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#DCE2DC] pt-2 font-semibold text-[#0E2439]">
              <span>Total</span>
              <span className="font-mono tabular-nums text-[#1B5E3F]">
                {formatPhp(order.total_centavos)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="font-display text-base text-[#0E2439]">
            Items ({order.items.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-[#DCE2DC]">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 py-3 text-sm"
            >
              <div>
                <p className="font-semibold text-[#0E2439]">
                  {item.product_name}
                </p>
                <p className="text-xs text-[#5A6772]">
                  {item.variant_title} · SKU: {item.sku} · Qty {item.quantity}
                </p>
              </div>
              <p className="font-mono font-semibold tabular-nums text-[#0E2439]">
                {formatPhp(item.line_total_centavos)}
              </p>
            </div>
          ))}
        </CardContent>
      </Card>

      {canResubmitGcash ? (
        <div className="space-y-3">
          <h3 className="font-display text-lg font-bold text-[#0E2439]">
            {order.gcash_reference_number
              ? "Update GCash Payment Proof"
              : "Submit GCash Payment Proof"}
          </h3>
          <GcashPaymentForm
            orderId={order.id}
            guestToken={cleanToken}
            orderStatusHref={`/orders/track?orderId=${encodeURIComponent(order.id)}&token=${encodeURIComponent(cleanToken)}`}
            qrImageUrl={qrImageUrl}
            accountName={accountName}
            accountNumber={accountNumber}
            formattedTotal={formatPhp(order.total_centavos)}
            alreadySubmitted={false}
          />
        </div>
      ) : null}

      <div className="flex flex-wrap gap-3">
        <Link
          href="/orders/track"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Look Up Another Order
        </Link>
        <Link
          href="/products"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function TrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; token?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10 sm:px-8">
      <div className="space-y-2">
        <Badge variant="outline" className="border-[#DCE2DC] text-[#1B5E3F]">
          Order Tracking
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0E2439]">
          Track Your Order
        </h1>
        <p className="text-sm text-[#5A6772]">
          Check live fulfillment status, courier tracking numbers, or update GCash payment proof.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-[#DCE2DC]/60" />
        }
      >
        <TrackOrderContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
