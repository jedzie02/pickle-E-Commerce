import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAdminOrderById } from "@/lib/services/order.service";
import { formatOrderWaybill } from "@/lib/admin-order-utils";
import { formatPhp } from "@/lib/utils/currency";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { CopyWaybillButton } from "@/components/admin/CopyWaybillButton";
import { GcashVerificationActions } from "@/components/admin/GcashVerificationActions";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function AdminOrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await io();
  const { id } = await params;
  const order = await getAdminOrderById(id);

  if (!order) {
    notFound();
  }

  const addr = order.shipping_address_snapshot;
  const isGcashOrder =
    order.payment_method === "gcash_qr" ||
    order.payment_status === "pending_verification" ||
    Boolean(order.gcash_reference_number) ||
    Boolean(order.gcash_receipt_url);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            Order {order.order_number}
          </h1>
          <p className="text-sm text-neutral-500">
            Placed on {new Date(order.created_at).toLocaleString("en-PH")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CopyWaybillButton waybillText={formatOrderWaybill(order)} />
          <Link
            href="/admin/orders"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Back to Orders
          </Link>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle>Payment Details</CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline">
                {isGcashOrder ? "GCash QR" : "Card (Stripe)"}
              </Badge>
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
                      : undefined
                }
              >
                {order.payment_status === "pending_verification"
                  ? "Pending Verification"
                  : order.payment_status === "paid"
                    ? "Paid"
                    : order.payment_status === "failed"
                      ? "Failed / Rejected"
                      : order.payment_status}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          {isGcashOrder ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-neutral-500">GCash Reference Number</p>
                <p className="font-mono font-semibold text-neutral-900">
                  {order.gcash_reference_number ?? "Not submitted yet"}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Receipt Screenshot</p>
                {order.gcash_receipt_url ? (
                  <div className="mt-1 space-y-2">
                    <a
                      href={order.gcash_receipt_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block text-xs font-semibold text-[#1B5E3F] underline"
                    >
                      Open full receipt image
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
                        alt="Customer GCash receipt"
                        className="max-h-36 rounded border border-neutral-200 object-contain transition hover:opacity-90"
                      />
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-neutral-500">No receipt uploaded</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-neutral-600">
              Processed via Stripe Checkout in PHP.
            </p>
          )}

          {order.payment_status === "pending_verification" ? (
            <div className="border-t border-neutral-200 pt-3">
              <GcashVerificationActions orderId={order.id} />
            </div>
          ) : null}
        </CardContent>
      </Card>

      <OrderStatusForm
        key={`${order.order_status}-${order.payment_status}`}
        orderId={order.id}
        currentOrderStatus={order.order_status}
        currentPaymentStatus={order.payment_status}
        shippingCourier={order.shipping_courier}
        trackingNumber={order.tracking_number}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-neutral-500">Customer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p className="font-medium text-neutral-900">
              {order.customer_name ?? "Customer"}
            </p>
            <p className="text-neutral-600">{order.customer_email}</p>
            <p className="capitalize">
              <span className="font-medium">Payment Status:</span>{" "}
              {order.payment_status}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-neutral-500">
              Shipping Snapshot
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-0.5 text-sm text-neutral-700">
            <p className="font-medium text-neutral-900">{addr.recipientName}</p>
            <p>{addr.phone}</p>
            <p>
              {addr.streetLine1}
              {addr.streetLine2 ? `, ${addr.streetLine2}` : ""}
            </p>
            <p>
              Brgy. {addr.barangay}, {addr.city}, {addr.province}{" "}
              {addr.postalCode}
            </p>
            {order.customer_notes ? (
              <p className="pt-1 text-xs text-neutral-500">
                Note: {order.customer_notes}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order Line Items</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-neutral-100">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-neutral-900">
                    {item.product_name}
                  </p>
                  <p className="text-xs text-neutral-500">
                    {item.variant_title} · SKU: {item.sku} · Qty: {item.quantity} ×{" "}
                    {formatPhp(item.unit_price_centavos)}
                  </p>
                </div>
                <span className="font-semibold">
                  {formatPhp(item.line_total_centavos)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 border-t border-neutral-200 pt-3 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-600">Subtotal</span>
              <span>{formatPhp(order.subtotal_centavos)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-neutral-600">Shipping Fee</span>
              <span>{formatPhp(order.shipping_fee_centavos)}</span>
            </div>
            <div className="flex justify-between pt-1 text-base font-bold text-neutral-900">
              <span>Total</span>
              <span>{formatPhp(order.total_centavos)}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminOrderDetailContent params={params} />
    </Suspense>
  );
}
