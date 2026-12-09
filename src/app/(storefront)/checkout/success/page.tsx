import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";
import { getCustomerOrderById } from "@/lib/services/order.service";
import { formatPhp } from "@/lib/utils/currency";
import { ClearCartOnSuccess } from "@/components/checkout/ClearCartOnSuccess";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function SuccessContent({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  await io();
  const current = await getCurrentUserWithProfile();
  if (!current) {
    redirect("/login?next=/account/orders");
  }

  const { orderId } = await searchParams;
  if (!orderId) {
    return (
      <Card className="p-8 text-center">
        <CardTitle>Payment Submitted</CardTitle>
        <p className="mt-2 text-sm text-neutral-600">
          View your recent orders in your account.
        </p>
        <Link href="/account/orders" className="mt-5 inline-block">
          <Button>Go to My Orders</Button>
        </Link>
      </Card>
    );
  }

  const order = await getCustomerOrderById(current.userId, orderId).catch(
    () => null
  );

  if (!order) {
    return (
      <Card className="p-8 text-center">
        <CardTitle>Order Not Found</CardTitle>
        <Link href="/account/orders" className="mt-5 inline-block">
          <Button>View My Orders</Button>
        </Link>
      </Card>
    );
  }

  const isPaid = order.payment_status === "paid";

  return (
    <>
      <ClearCartOnSuccess />
      <Card>
      <CardHeader>
        <CardTitle>
          {isPaid
            ? `Payment Confirmed — ${order.order_number}`
            : `Confirming Payment — ${order.order_number}`}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-neutral-700">
        {isPaid ? (
          <p className="rounded-md bg-emerald-50 p-3 text-emerald-900">
            Thank you! Stripe webhook confirmation was received and your order is now{" "}
            <strong className="capitalize">{order.order_status}</strong>.
          </p>
        ) : (
          <p className="rounded-md bg-amber-50 p-3 text-amber-900">
            Your payment is being verified securely by Stripe webhook. Refresh this page or check your order history in a moment.
          </p>
        )}

        <p>
          <span className="font-medium text-neutral-900">Total:</span>{" "}
          {formatPhp(order.total_centavos)}
        </p>

        <div className="flex flex-wrap gap-3 pt-2">
          <Link href={`/account/orders/${order.id}`}>
            <Button>View Order Details</Button>
          </Link>
          <Link href="/products">
            <Button variant="outline">Continue Shopping</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
    </>
  );
}

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Suspense
        fallback={<div className="h-48 animate-pulse rounded-xl bg-neutral-200" />}
      >
        <SuccessContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
