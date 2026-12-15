import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ForbiddenError,
  getCurrentUserWithProfile,
} from "@/lib/services/auth.service";
import { Truck } from "lucide-react";
import { getCustomerOrderById } from "@/lib/services/order.service";
import { formatPhp } from "@/lib/utils/currency";
import { CopyTrackingButton } from "@/components/account/CopyTrackingButton";
import { CustomerGcashResubmitForm } from "@/components/account/CustomerGcashResubmitForm";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

async function CustomerOrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await io();
  const current = await getCurrentUserWithProfile();
  if (!current) {
    redirect("/login?next=/account/orders");
  }

  const { id } = await params;
  let order = null;
  try {
    order = await getCustomerOrderById(current.userId, id);
  } catch (err) {
    if (err instanceof ForbiddenError) {
      notFound();
    }
    throw err;
  }

  if (!order) {
    notFound();
  }

  const addr = order.shipping_address_snapshot;
  const isGcashOrder =
    order.payment_method === "gcash_qr" ||
    order.payment_status === "pending_verification" ||
    Boolean(order.gcash_reference_number) ||
    Boolean(order.gcash_receipt_url);

  const canResubmitGcash =
    isGcashOrder &&
    order.order_status !== "cancelled" &&
    (order.payment_status === "pending_verification" ||
      order.payment_status === "failed");

  const orderStatusLabel =
    order.order_status.charAt(0).toUpperCase() + order.order_status.slice(1);
  const paymentStatusLabel =
    order.payment_status === "pending_verification"
      ? "Pending Verification"
      : order.payment_status === "failed"
        ? "Failed / Rejected"
        : order.payment_status === "paid"
          ? "Paid"
          : order.payment_status.replaceAll("_", " ");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0E2439]">
            Order{" "}
            <span className="font-mono tabular-nums">{order.order_number}</span>
          </h1>
          <p className="text-sm text-[#5A6772]">
            Placed on {new Date(order.created_at).toLocaleString("en-PH")}
          </p>
        </div>
        <Link
          href="/account/orders"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          All Orders
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base font-bold text-[#0E2439]">
              Order Status &amp; Fulfillment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5A6772]">
                Order Status
              </span>
              <Badge
                variant={
                  order.order_status === "cancelled" ? "destructive" : "default"
                }
                className={
                  order.order_status === "delivered"
                    ? "bg-[#1B5E3F] text-white"
                    : order.order_status === "shipped"
                      ? "bg-[#0E2439] text-white"
                      : order.order_status === "processing"
                        ? "bg-[#C8E636] font-bold text-[#0E2439]"
                        : order.order_status === "pending"
                          ? "border-[#DCE2DC] bg-[#F7F8F5] text-[#0E2439]"
                          : undefined
                }
              >
                {orderStatusLabel}
              </Badge>
            </div>

            <Separator className="bg-[#DCE2DC]" />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#5A6772]">
                Payment Status
              </span>
              <Badge
                variant={
                  order.payment_status === "failed" ||
                  order.payment_status === "expired"
                    ? "destructive"
                    : "default"
                }
                className={
                  order.payment_status === "paid"
                    ? "bg-[#1B5E3F] text-white"
                    : order.payment_status === "pending_verification"
                      ? "bg-[#C8E636] font-bold text-[#0E2439]"
                      : order.payment_status === "unpaid"
                        ? "border-[#DCE2DC] bg-[#F7F8F5] text-[#0E2439]"
                        : undefined
                }
              >
                {paymentStatusLabel}
              </Badge>
            </div>

            {order.shipping_courier || order.tracking_number ? (
              <div className="rounded-lg border border-[#1B5E3F]/25 bg-[#F7F8F5] p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1B5E3F]">
                  <Truck className="h-4 w-4" />
                  <span>Delivery &amp; Tracking</span>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    {order.shipping_courier ? (
                      <p className="text-xs font-semibold text-[#0E2439]">
                        Courier: {order.shipping_courier}
                      </p>
                    ) : null}
                    {order.tracking_number ? (
                      <p className="font-mono text-sm font-bold tabular-nums text-[#0E2439]">
                        {order.tracking_number}
                      </p>
                    ) : null}
                  </div>
                  {order.tracking_number ? (
                    <CopyTrackingButton trackingNumber={order.tracking_number} />
                  ) : null}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="font-display text-base font-bold text-[#0E2439]">
              Shipping Address
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-0.5 text-sm text-[#5A6772]">
            <p className="font-semibold text-[#0E2439]">{addr.recipientName}</p>
            <p className="font-mono text-xs tabular-nums">{addr.phone}</p>
            <p>
              {addr.streetLine1}
              {addr.streetLine2 ? `, ${addr.streetLine2}` : ""}
            </p>
            <p>
              Brgy. {addr.barangay}, {addr.city}, {addr.province}{" "}
              <span className="font-mono tabular-nums">{addr.postalCode}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      {isGcashOrder ? (
        <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="font-display text-base font-bold text-[#0E2439]">
                GCash QR Payment
              </CardTitle>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="border-[#DCE2DC] text-[#0E2439]">
                  GCash QR
                </Badge>
                <Badge
                  variant={
                    order.payment_status === "failed" ? "destructive" : "default"
                  }
                  className={
                    order.payment_status === "paid"
                      ? "bg-[#1B5E3F] text-white"
                      : order.payment_status === "pending_verification"
                        ? "bg-[#C8E636] font-bold text-[#0E2439]"
                        : undefined
                  }
                >
                  {paymentStatusLabel}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-[#5A6772]">GCash Reference Number</p>
                <p className="mt-0.5 font-mono font-semibold tabular-nums text-[#0E2439]">
                  {order.gcash_reference_number ?? "Not submitted yet"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5A6772]">Receipt Screenshot</p>
                {order.gcash_receipt_url ? (
                  <div className="mt-1 space-y-2">
                    <a
                      href={order.gcash_receipt_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs font-semibold text-[#1B5E3F] underline"
                    >
                      Open receipt image
                    </a>
                    <a
                      href={order.gcash_receipt_url}
                      target="_blank"
                      rel="noreferrer"
                      className="block w-fit"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={order.gcash_receipt_url}
                        alt="Uploaded GCash receipt"
                        className="max-h-32 rounded border border-[#DCE2DC] object-contain"
                      />
                    </a>
                  </div>
                ) : (
                  <p className="mt-0.5 text-xs text-[#5A6772]">
                    No receipt uploaded
                  </p>
                )}
              </div>
            </div>

            {canResubmitGcash ? (
              <>
                <Separator className="bg-[#DCE2DC]" />
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#0E2439]">
                    Update or Resubmit GCash Payment Proof
                  </p>
                  <CustomerGcashResubmitForm
                    orderId={order.id}
                    currentReferenceNumber={order.gcash_reference_number}
                  />
                </div>
              </>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader>
          <CardTitle className="font-display text-base font-bold text-[#0E2439]">
            Items Purchased
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-[#DCE2DC]">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <p className="font-semibold text-[#0E2439]">
                    {item.product_name}
                  </p>
                  <p className="text-xs text-[#5A6772]">
                    {item.variant_title} ·{" "}
                    <span className="font-mono">SKU: {item.sku}</span> · Qty:{" "}
                    <span className="font-mono tabular-nums">{item.quantity}</span>{" "}
                    ×{" "}
                    <span className="font-mono tabular-nums">
                      {formatPhp(item.unit_price_centavos)}
                    </span>
                  </p>
                </div>
                <span className="font-mono font-semibold tabular-nums text-[#0E2439]">
                  {formatPhp(item.line_total_centavos)}
                </span>
              </div>
            ))}
          </div>

          <Separator className="bg-[#DCE2DC]" />

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5A6772]">Subtotal</span>
              <span className="font-mono tabular-nums text-[#0E2439]">
                {formatPhp(order.subtotal_centavos)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#5A6772]">Shipping Fee</span>
              <span className="font-mono tabular-nums text-[#0E2439]">
                {formatPhp(order.shipping_fee_centavos)}
              </span>
            </div>
            <div className="flex justify-between pt-1 text-base font-bold text-[#0E2439]">
              <span>Total Paid / Due</span>
              <span className="font-mono tabular-nums">
                {formatPhp(order.total_centavos)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={<div className="h-64 animate-pulse rounded-xl bg-neutral-200" />}
      >
        <CustomerOrderDetailContent params={params} />
      </Suspense>
    </main>
  );
}
