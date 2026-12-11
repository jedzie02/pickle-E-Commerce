"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle } from "lucide-react";
import {
  releaseExpiredGcashAction,
  type AdminOrderActionState,
} from "@/app/actions/admin-order.actions";
import { Button } from "@/components/ui/button";

const initialState: AdminOrderActionState = {};

export function ExpiredGcashBanner({ expiredCount }: { expiredCount: number }) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    releaseExpiredGcashAction,
    initialState
  );

  useEffect(() => {
    if (state.successMessage) {
      router.refresh();
    }
  }, [state.successMessage, router]);

  if (expiredCount <= 0 && !state.successMessage && !state.error) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
        <div>
          <p className="font-semibold">
            {expiredCount > 0
              ? `${expiredCount} unpaid GCash ${expiredCount === 1 ? "order is" : "orders are"} older than 24 hours`
              : "Expired GCash reservations processed"}
          </p>
          {state.error ? (
            <p className="mt-0.5 text-xs text-red-700">{state.error}</p>
          ) : state.successMessage ? (
            <p className="mt-0.5 text-xs text-emerald-800">
              {state.successMessage}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-amber-800">
              Release abandoned reservations to return reserved stock to sellable inventory.
            </p>
          )}
        </div>
      </div>

      {expiredCount > 0 ? (
        <form action={formAction}>
          <Button type="submit" size="sm" variant="outline" disabled={isPending}>
            {isPending ? "Releasing..." : "Release Expired Reservations"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
