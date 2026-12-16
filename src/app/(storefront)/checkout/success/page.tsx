import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";
import {
  getCustomerOrderById,
  getGuestOrderByToken,
} from "@/lib/services/order.service";
import { formatPhp } from "@/lib/utils/currency";
import { ClearCartOnSuccess } from "@/components/checkout/ClearCartOnSuccess";
import {
  OrderConfirmationBadge,
  OrderStatusRail,
  ReceiptRevealCard,
} from "@/components/checkout/OrderCelebrationMotion";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function SuccessContent({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; token?: string }>;
}) {
  await io();
  const [{ orderId, token }, current] = await Promise.all([
    searchParams,
    getCurrentUserWithProfile(),
  ]);

  const guestToken = token?.trim() || "";

  if (!current && !guestToken) {
    redirect("/orders/track");
  }

  if (!orderId) {
    return (
      <Card className="rounded-lg border-[#DCE2DC] bg-white p-8 text-center shadow-none">
        <CardTitle className="font-display text-xl text-[#0E2439]">
          Payment Submitted
        </CardTitle>
        <p className="mt-2 text-sm text-[#5A6772]">
          View your recent orders anytime from your account or order tracker.
        </p>
        <Link
          href={current ? "/account/orders" : "/orders/track"}
          className={buttonVariants({ className: "mt-5" })}
        >
          {current ? "Go to My Orders" : "Track Order"}
        </Link>
      </Card>
    );
  }

  const order = guestToken
    ? await getGuestOrderByToken(orderId, guestToken).catch(() => null)
    : current
      ? await getCustomerOrderById(current.userId, orderId).catch(() => null)
      : null;

  if (!order) {
    return (
      <Card className="rounded-lg border-[#DCE2DC] bg-white p-8 text-center shadow-none">
        <CardTitle className="font-display text-xl text-[#0E2439]">
          Order Not Found
        </CardTitle>
        <p className="mt-2 text-sm text-[#5A6772]">
          We couldn&apos;t load that order confirmation. You can look it up with your order number and email.
        </p>
        <Link
          href={current ? "/account/orders" : "/orders/track"}
          className={buttonVariants({ className: "mt-5" })}
        >
          {current ? "View My Orders" : "Track Order"}
        </Link>
      </Card>
    );
  }

  const isPaid = order.payment_status === "paid";
  const isGuestOrder = !order.user_id && Boolean(guestToken);
  const orderDetailsHref = isGuestOrder
    ? `/orders/track?orderId=${encodeURIComponent(order.id)}&token=${encodeURIComponent(guestToken)}`
    : `/account/orders/${order.id}`;
  const guestEmail = order.guest_email ?? "";

  return (
    <div className="space-y-6">
      <ClearCartOnSuccess />
      <ReceiptRevealCard>
        <Card className="rounded-xl border-[#E5E7EB] bg-white shadow-none">
          <CardHeader className="space-y-3">
            <div className="flex items-center gap-4">
              <OrderConfirmationBadge confirmed={isPaid} />
              <div className="space-y-1">
                <Badge
                  variant="outline"
                  className={
                    isPaid
                      ? "w-fit border-[#0E1014]/20 bg-[#F4F5F6] font-mono text-[11px] font-bold uppercase tracking-wider text-[#0E1014]"
                      : "w-fit border-amber-300 bg-amber-50 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-900"
                  }
                >
                  {isPaid ? "Payment Confirmed" : "Verifying Payment"}
                </Badge>
                <CardTitle className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#0E1014]">
                  {isPaid
                    ? `Thank you — ${order.order_number}`
                    : `Confirming Payment — ${order.order_number}`}
                </CardTitle>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[#4B5563]">
            <OrderStatusRail
              orderStatus={order.order_status}
              paymentStatus={order.payment_status}
            />

            {isPaid ? (
              <p className="rounded-lg border border-[#E5E7EB] bg-[#F4F5F6] p-3.5 text-[#0E1014]">
                Payment confirmation was received and your order is now{" "}
                <strong className="capitalize text-[#15803D]">
                  {order.order_status}
                </strong>
                .
              </p>
            ) : (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-amber-900">
                Your payment is being verified securely by Stripe webhook. Refresh this page or check your order status in a moment.
              </p>
            )}

            <div className="flex items-center justify-between rounded-lg border border-[#E5E7EB] bg-[#F4F5F6] px-4 py-3">
              <span className="font-medium text-[#4B5563]">Order Total</span>
              <span className="font-mono text-base font-bold tabular-nums text-[#0E1014]">
                {formatPhp(order.total_centavos)}
              </span>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href={orderDetailsHref}
                className={buttonVariants({ variant: "volt" })}
              >
                {isGuestOrder ? "Track Order Status" : "View Order Details"}
              </Link>
              <Link
                href="/products"
                className={buttonVariants({ variant: "outline" })}
              >
                Continue Shopping
              </Link>
            </div>
          </CardContent>
        </Card>
      </ReceiptRevealCard>

      {isGuestOrder && !current ? (
        <ReceiptRevealCard delay={0.1}>
          <Card className="rounded-xl border-[#E5E7EB] bg-[#F4F5F6] shadow-none">
            <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <p className="font-display text-sm font-bold uppercase tracking-wide text-[#0E1014]">
                  Save your details for next time?
                </p>
                <p className="text-xs text-[#4B5563]">
                  Create a free {BRAND.name} account to save Philippine shipping addresses and speed up future checkouts.
                </p>
              </div>
              <Link
                href={
                  guestEmail
                    ? `/register?email=${encodeURIComponent(guestEmail)}`
                    : "/register"
                }
                className={buttonVariants({
                  variant: "outline",
                  size: "sm",
                  className: "shrink-0",
                })}
              >
                Create Account
              </Link>
            </CardContent>
          </Card>
        </ReceiptRevealCard>
      ) : null}
    </div>
  );
}

export default function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ orderId?: string; token?: string }>;
}) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-[#DCE2DC]/60" />
        }
      >
        <SuccessContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
