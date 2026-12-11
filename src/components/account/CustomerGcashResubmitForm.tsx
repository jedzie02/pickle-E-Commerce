"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  submitGcashPaymentAction,
  type GcashSubmitState,
} from "@/app/actions/checkout.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: GcashSubmitState = {};

export function CustomerGcashResubmitForm({
  orderId,
  currentReferenceNumber,
}: {
  orderId: string;
  currentReferenceNumber?: string | null;
}) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    submitGcashPaymentAction,
    initialState
  );

  useEffect(() => {
    if (state.successMessage) {
      router.refresh();
    }
  }, [state.successMessage, router]);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="orderId" value={orderId} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="resubmit-gcash-ref">
            13-Digit GCash Reference Number
          </Label>
          <Input
            id="resubmit-gcash-ref"
            name="referenceNumber"
            required
            inputMode="numeric"
            pattern="\d{13}"
            maxLength={13}
            defaultValue={currentReferenceNumber ?? ""}
            placeholder="e.g. 0012345678901"
            className="font-mono tabular-nums"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="resubmit-gcash-receipt">
            Receipt Screenshot (Optional)
          </Label>
          <Input
            id="resubmit-gcash-receipt"
            name="receipt"
            type="file"
            accept="image/jpeg,image/png,image/webp"
          />
        </div>
      </div>

      {state.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
          {state.error}
        </p>
      ) : null}

      {state.successMessage ? (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {state.successMessage}
        </p>
      ) : null}

      <Button type="submit" size="sm" disabled={isPending}>
        {isPending ? "Submitting..." : "Update / Resubmit GCash Payment Proof"}
      </Button>
    </form>
  );
}
