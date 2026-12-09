import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ForbiddenError,
  getCurrentUserWithProfile,
} from "@/lib/services/auth.service";
import { getCustomerOrderById } from "@/lib/services/order.service";
import { formatPhp } from "@/lib/utils/currency";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            Order {order.order_number}
          </h1>
          <p className="text-sm text-neutral-500">
            Placed on {new Date(order.created_at).toLocaleString("en-PH")}
          </p>
        </div>
        <Link href="/account/orders">
          <Button variant="outline" size="sm">
            All Orders
          </Button>
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-neutral-500">Status</CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 text-sm">
            <p>
              <span className="font-medium">Order Status:</span>{" "}
              <span className="capitalize">{order.order_status}</span>
            </p>
            <p>
              <span className="font-medium">Payment Status:</span>{" "}
              <span className="capitalize">{order.payment_status}</span>
            </p>
            {order.tracking_number ? (
              <p>
                <span className="font-medium">Tracking:</span>{" "}
                {order.shipping_courier ? `${order.shipping_courier} · ` : ""}
                {order.tracking_number}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-neutral-500">
              Shipping Address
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
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Items Purchased</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="divide-y divide-neutral-100">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-3 text-sm"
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
                <span className="font-semibold text-neutral-900">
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
              <span>Total Paid / Due</span>
              <span>{formatPhp(order.total_centavos)}</span>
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
