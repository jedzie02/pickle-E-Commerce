import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";
import { listSavedAddresses } from "@/lib/services/shipping.service";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";

async function CheckoutContent() {
  await io();
  const current = await getCurrentUserWithProfile();
  if (!current) {
    redirect("/login?next=/checkout");
  }

  const savedAddresses = await listSavedAddresses(current.userId);
  return (
    <CheckoutForm
      savedAddresses={savedAddresses}
      customerEmail={current.email}
    />
  );
}

export default function CheckoutPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Confirm your Philippine shipping address. Submitting reserves stock for 30 minutes while payment completes.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-neutral-200" />
        }
      >
        <CheckoutContent />
      </Suspense>
    </main>
  );
}
