import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { cancelPendingOrderAction } from "@/app/actions/checkout.actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function CancelContent({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; token?: string; error?: string }>;
}) {
  await io();
  const { orderId, token, error } = await searchParams;
  const cleanToken = token?.trim() || "";

  return (
    <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
      <CardHeader>
        <CardTitle className="font-display text-xl text-[#0E2439]">
          Payment Cancelled
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-sm text-[#5A6772]">
        {error ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-900">
            {error}
          </p>
        ) : null}
        <p>
          No payment was charged, and your cart items have been preserved. Your pending reservation will automatically expire after 30 minutes, or you can release it immediately below.
        </p>
        <div className="flex flex-wrap gap-3">
          {orderId ? (
            <form action={cancelPendingOrderAction}>
              <input type="hidden" name="orderId" value={orderId} />
              {cleanToken ? (
                <input type="hidden" name="token" value={cleanToken} />
              ) : null}
              <Button type="submit">Release Reservation &amp; Return to Cart</Button>
            </form>
          ) : (
            <Link href="/cart" className={buttonVariants()}>
              Return to Cart
            </Link>
          )}
          <Link
            href={
              cleanToken && orderId
                ? `/orders/track?orderId=${encodeURIComponent(orderId)}&token=${encodeURIComponent(cleanToken)}`
                : "/account/orders"
            }
            className={buttonVariants({ variant: "outline" })}
          >
            {cleanToken ? "Track Order" : "View My Orders"}
          </Link>
          <Link
            href="/products"
            className={buttonVariants({ variant: "ghost" })}
          >
            Back to Catalog
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export default function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; token?: string; error?: string }>;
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
