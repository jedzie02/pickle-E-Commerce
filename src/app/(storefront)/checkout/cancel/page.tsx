import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { cancelPendingOrderAction } from "@/app/actions/checkout.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function CancelContent({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  await io();
  const { orderId } = await searchParams;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Cancelled</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-neutral-600">
        <p>
          No payment was charged, and your cart items have been preserved. Your pending reservation will automatically expire after 30 minutes, or you can release it immediately below.
        </p>
        <div className="flex flex-wrap gap-3">
          {orderId ? (
            <form action={cancelPendingOrderAction}>
              <input type="hidden" name="orderId" value={orderId} />
              <Button type="submit">Release Reservation &amp; Return to Cart</Button>
            </form>
          ) : (
            <Link href="/cart">
              <Button>Return to Cart</Button>
            </Link>
          )}
          <Link href="/account/orders">
            <Button variant="outline">View My Orders</Button>
          </Link>
          <Link href="/products">
            <Button variant="ghost">Back to Catalog</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string }>;
}) {
  return (
    <main className="mx-auto max-w-xl px-4 py-12 sm:px-6">
      <Suspense
        fallback={<div className="h-48 animate-pulse rounded-xl bg-neutral-200" />}
      >
        <CancelContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
