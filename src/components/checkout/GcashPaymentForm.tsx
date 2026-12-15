"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";
import {
  submitGcashPaymentAction,
  type GcashSubmitState,
} from "@/app/actions/checkout.actions";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: GcashSubmitState = {};

export function GcashPaymentForm({
  orderId,
  guestToken,
  orderStatusHref,
  qrImageUrl,
  accountName,
  accountNumber,
  formattedTotal,
  alreadySubmitted,
}: {
  orderId: string;
  guestToken?: string;
  orderStatusHref?: string;
  qrImageUrl: string;
  accountName: string;
  accountNumber: string | null;
  formattedTotal: string;
  alreadySubmitted: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    submitGcashPaymentAction,
    initialState
  );
  const [qrLoadError, setQrLoadError] = useState(false);
  const refInputId = useId();
  const receiptInputId = useId();

  const isSubmitted = alreadySubmitted || Boolean(state.successMessage);
  const statusUrl = orderStatusHref ?? `/account/orders/${orderId}`;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Scan GCash QR</CardTitle>
            <Badge className="bg-[#1B5E3F] text-white">GCash QR</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg border border-[#DCE2DC] bg-[#F7F8F5] p-4 text-center">
            {!qrLoadError ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrImageUrl}
                alt="Store GCash QR Code"
                onError={() => setQrLoadError(true)}
                className="mx-auto max-h-64 w-auto rounded border border-[#DCE2DC] bg-white p-2"
              />
            ) : (
              <div className="space-y-2 py-6 text-xs text-[#5A6772]">
                <p className="font-semibold text-[#0E2439]">
                  GCash QR image not configured yet
                </p>
                <p>
                  Send your exact payment via GCash Express Send using the account details below.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-1.5 rounded-lg border border-[#DCE2DC] bg-white p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-[#5A6772]">Account Name</span>
              <span className="font-semibold text-[#0E2439]">{accountName}</span>
            </div>
            {accountNumber ? (
              <div className="flex justify-between">
                <span className="text-[#5A6772]">GCash Number</span>
                <span className="font-mono font-semibold tabular-nums text-[#0E2439]">
                  {accountNumber}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-[#DCE2DC] pt-2">
              <span className="font-semibold text-[#0E2439]">Exact Amount</span>
              <span className="font-mono text-base font-bold tabular-nums text-[#1B5E3F]">
                {formattedTotal}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Submit Payment Reference</CardTitle>
        </CardHeader>
        <CardContent>
          {isSubmitted ? (
            <div className="space-y-4 rounded-lg border border-[#1B5E3F]/30 bg-[#F7F8F5] p-4 text-sm">
              <p className="font-semibold text-[#1B5E3F]">
                {state.successMessage ??
                  "Your GCash payment details have been submitted for verification."}
              </p>
              <p className="text-xs text-[#5A6772]">
                Our team will verify your reference number and confirm your order shortly.
              </p>
              <Link
                href={statusUrl}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                View Order Status
              </Link>
            </div>
          ) : (
            <form action={formAction} className="space-y-4">
              <input type="hidden" name="orderId" value={orderId} />
              {guestToken ? (
                <input type="hidden" name="guestToken" value={guestToken} />
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor={refInputId}>13-Digit GCash Reference Number</Label>
                <Input
                  id={refInputId}
                  name="referenceNumber"
                  required
                  inputMode="numeric"
                  pattern="\d{13}"
                  maxLength={13}
                  placeholder="e.g. 0012345678901"
                  className="font-mono tabular-nums"
                />
                <p className="text-xs text-[#5A6772]">
                  Found on your GCash receipt or SMS confirmation (13 digits).
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={receiptInputId}>
                  Receipt Screenshot (Optional)
                </Label>
                <Input
                  id={receiptInputId}
                  name="receipt"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                />
                <p className="text-xs text-[#5A6772]">
                  JPEG, PNG, or WebP up to 5 MB.
                </p>
              </div>

              {state.error ? (
                <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">
                  {state.error}
                </p>
              ) : null}

              <Button type="submit" className="w-full" disabled={isPending}>
                {isPending ? "Submitting..." : "Submit GCash Payment"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
