import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";
import {
  getCustomerOrderById,
  getGuestOrderByToken,
} from "@/lib/services/order.service";
import { getStoreSettings } from "@/lib/services/settings.service";
import { formatPhp } from "@/lib/utils/currency";
import { GcashPaymentForm } from "@/components/checkout/GcashPaymentForm";
import { buttonVariants } from "@/components/ui/button";

async function GcashCheckoutContent({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  await io();
  const [{ orderId }, { token }, current] = await Promise.all([
    params,
    searchParams,
    getCurrentUserWithProfile(),
  ]);

  const guestToken = token?.trim() || "";

  if (!current && !guestToken) {
    redirect(`/login?next=${encodeURIComponent(`/checkout/gcash/${orderId}`)}`);
  }

  const [order, settings] = await Promise.all([
    guestToken
      ? getGuestOrderByToken(orderId, guestToken)
      : current
        ? getCustomerOrderById(current.userId, orderId)
        : Promise.resolve(null),
    getStoreSettings(),
  ]);

  if (!order) {
    notFound();
  }

  const isGuestOrder = !order.user_id && Boolean(guestToken);
  const orderStatusHref = isGuestOrder
    ? `/orders/track?orderId=${encodeURIComponent(order.id)}&token=${encodeURIComponent(guestToken)}`
    : `/account/orders/${order.id}`;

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
          <h1 className="font-display text-2xl font-bold text-[#0E2439] sm:text-3xl">
            GCash QR Payment
          </h1>
          <p className="mt-1 text-sm text-[#5A6772]">
            Order{" "}
            <span className="font-mono font-semibold text-[#0E2439]">
              {order.order_number}
            </span>{" "}
            — Pay{" "}
            <span className="font-mono font-bold tabular-nums text-[#1B5E3F]">
              {formatPhp(order.total_centavos)}
            </span>{" "}
            and submit your 13-digit reference number.
          </p>
        </div>
        <Link
          href={orderStatusHref}
          className={buttonVariants({ variant: "outline", size: "sm" })}
        >
          View Order
        </Link>
      </div>

      <GcashPaymentForm
        orderId={order.id}
        guestToken={isGuestOrder ? guestToken : undefined}
        orderStatusHref={orderStatusHref}
        qrImageUrl={qrImageUrl}
        accountName={accountName}
        accountNumber={accountNumber}
        formattedTotal={formatPhp(order.total_centavos)}
        alreadySubmitted={
          Boolean(order.gcash_reference_number) || order.payment_status === "paid"
        }
      />
    </div>
  );
}

export default function GcashCheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ orderId: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="h-80 animate-pulse rounded-xl bg-[#DCE2DC]/60" />
        }
      >
        <GcashCheckoutContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
