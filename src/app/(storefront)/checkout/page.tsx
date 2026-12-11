import { Suspense } from "react";
import { io } from "next/cache";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";
import { getStoreSettings } from "@/lib/services/settings.service";
import { listSavedAddresses } from "@/lib/services/shipping.service";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";

async function CheckoutContent() {
  await io();
  const current = await getCurrentUserWithProfile();

  const [savedAddresses, storeSettings] = await Promise.all([
    current ? listSavedAddresses(current.userId) : Promise.resolve([]),
    getStoreSettings(),
  ]);

  return (
    <CheckoutForm
      savedAddresses={savedAddresses}
      customerEmail={current?.email ?? ""}
      isGuest={!current}
      storeSettings={storeSettings}
    />
  );
}

export default function CheckoutPage() {
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0E2439]">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-[#5A6772]">
          Confirm your Philippine shipping address. Submitting reserves stock for 30 minutes while payment completes.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-xl bg-[#DCE2DC]/60" />
        }
      >
        <CheckoutContent />
      </Suspense>
    </main>
  );
}
