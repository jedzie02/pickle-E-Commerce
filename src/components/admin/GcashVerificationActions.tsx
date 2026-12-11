"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  rejectGcashOrderAction,
  verifyGcashOrderAction,
} from "@/app/actions/admin-order.actions";
import { Button } from "@/components/ui/button";

export function GcashVerificationActions({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<"verify" | "reject" | null>(
    null
  );
  const [feedback, setFeedback] = useState<{
    error?: string;
    successMessage?: string;
  } | null>(null);

  async function handleVerify() {
    setPendingAction("verify");
    setFeedback(null);
    const res = await verifyGcashOrderAction(orderId);
    setFeedback(res);
    setPendingAction(null);
    if (!res.error) router.refresh();
  }

  async function handleReject() {
    setPendingAction("reject");
    setFeedback(null);
    const res = await rejectGcashOrderAction(orderId);
    setFeedback(res);
    setPendingAction(null);
    if (!res.error) router.refresh();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2.5">
        <Button
          type="button"
          onClick={handleVerify}
          disabled={pendingAction !== null}
        >
          {pendingAction === "verify" ? "Verifying..." : "Verify & Mark Paid"}
        </Button>
        <Button
          type="button"
          variant="destructive"
          onClick={handleReject}
          disabled={pendingAction !== null}
        >
          {pendingAction === "reject" ? "Rejecting..." : "Reject Payment"}
        </Button>
      </div>

      {feedback?.error ? (
        <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
          {feedback.error}
        </p>
      ) : null}

      {feedback?.successMessage ? (
        <p className="rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          {feedback.successMessage}
        </p>
      ) : null}
    </div>
  );
}
