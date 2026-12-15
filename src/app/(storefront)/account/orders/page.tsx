import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";
import { listCustomerOrders } from "@/lib/services/order.service";
import { formatPhp } from "@/lib/utils/currency";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function OrdersListContent() {
  await io();
  const current = await getCurrentUserWithProfile();
  if (!current) {
    redirect("/login?next=/account/orders");
  }

  const orders = await listCustomerOrders(current.userId);

  if (orders.length === 0) {
    return (
      <Card className="p-10 text-center">
        <h2 className="text-lg font-semibold text-neutral-900">
          No orders yet
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          When you place an order, you can track its payment and shipping status here.
        </p>
        <Link
          href="/products"
          className={buttonVariants({ className: "mt-5" })}
        >
          Shop Pickleball Gear
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {orders.map((order) => (
        <Card key={order.id}>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 pb-3">
            <div>
              <CardTitle className="text-base">{order.order_number}</CardTitle>
              <p className="text-xs text-neutral-500">
                Placed on {new Date(order.created_at).toLocaleString("en-PH")}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs font-medium capitalize">
              <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-neutral-800">
                Order: {order.order_status}
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800">
                Payment: {order.payment_status}
              </span>
            </div>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 text-sm">
            <div>
              <p className="font-semibold text-neutral-900">
                Total: {formatPhp(order.total_centavos)}
              </p>
              {order.tracking_number ? (
                <p className="text-xs text-neutral-600">
                  {order.shipping_courier ?? "Courier"}: {order.tracking_number}
                </p>
              ) : null}
            </div>
            <Link
              href={`/account/orders/${order.id}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              View Details
            </Link>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export default function CustomerOrdersPage() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-neutral-900">My Orders</h1>
        <Link
          href="/account"
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          Back to Account
        </Link>
      </div>

      <Suspense
        fallback={<div className="h-48 animate-pulse rounded-xl bg-neutral-200" />}
      >
        <OrdersListContent />
      </Suspense>
    </main>
  );
}
