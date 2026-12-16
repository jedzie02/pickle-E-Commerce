"use client";

import { useActionState, useId, useState } from "react";
import Link from "next/link";
import { Check, Copy } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  submitGcashPaymentAction,
  type GcashSubmitState,
} from "@/app/actions/checkout.actions";
import { OrderConfirmationBadge } from "@/components/checkout/OrderCelebrationMotion";
import { TELEMETRY_EASE } from "@/components/motion/StorefrontMotion";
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
  const [copiedField, setCopiedField] = useState<"number" | "total" | null>(
    null
  );
  const refInputId = useId();
  const receiptInputId = useId();

  const isSubmitted = alreadySubmitted || Boolean(state.successMessage);
  const statusUrl = orderStatusHref ?? `/account/orders/${orderId}`;

  async function copyValue(field: "number" | "total", value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 1500);
    } catch {
      // Clipboard API unavailable; ignore gracefully
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: TELEMETRY_EASE }}
      >
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle>Scan GCash QR</CardTitle>
              <Badge className="bg-[#0E1014] font-mono text-[11px] uppercase tracking-wider text-[#D4F82A]">
                GCash QR
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative rounded-xl border border-[#E5E7EB] bg-[#0E1014] p-5 text-center">
              {/* Electric Court Volt corner framing brackets */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 rounded-tl border-l-2 border-t-2 border-[#D4F82A]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-3 h-4 w-4 rounded-tr border-r-2 border-t-2 border-[#D4F82A]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 rounded-bl border-b-2 border-l-2 border-[#D4F82A]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 right-3 h-4 w-4 rounded-br border-b-2 border-r-2 border-[#D4F82A]"
              />

              {!qrLoadError ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={qrImageUrl}
                  alt="Store GCash QR Code"
                  onError={() => setQrLoadError(true)}
                  className="mx-auto max-h-64 w-auto rounded-lg bg-white p-2.5 shadow-lg"
                />
              ) : (
                <div className="space-y-2 py-6 text-xs text-[#A1A9B8]">
                  <p className="font-semibold text-white">
                    GCash QR image not configured yet
                  </p>
                  <p>
                    Send your exact payment via GCash Express Send using the account details below.
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-white p-4 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#4B5563]">Account Name</span>
                <span className="font-semibold text-[#0E1014]">{accountName}</span>
              </div>
              {accountNumber ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#4B5563]">GCash Number</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono font-semibold tabular-nums text-[#0E1014]">
                      {accountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyValue("number", accountNumber)}
                      aria-label="Copy GCash number"
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F4F5F6] px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#0E1014] transition hover:border-[#0E1014]"
                    >
                      <AnimatePresence mode="popLayout" initial={false}>
                        {copiedField === "number" ? (
                          <motion.span
                            key="copied-num"
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.85 }}
                            transition={{ duration: 0.14 }}
                            className="inline-flex items-center gap-1 text-[#15803D]"
                          >
                            <Check className="h-3 w-3" />
                            Copied
                          </motion.span>
                        ) : (
                          <motion.span
                            key="copy-num"
                            initial={{ opacity: 0, scale: 0.85 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.85 }}
                            transition={{ duration: 0.14 }}
                            className="inline-flex items-center gap-1"
                          >
                            <Copy className="h-3 w-3" />
                            Copy
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </button>
                  </div>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-2 border-t border-[#E5E7EB] pt-2.5">
                <span className="font-semibold text-[#0E1014]">Exact Amount</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-base font-bold tabular-nums text-[#15803D]">
                    {formattedTotal}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      copyValue("total", formattedTotal.replace(/[^\d.]/g, ""))
                    }
                    aria-label="Copy exact payment amount"
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E7EB] bg-[#F4F5F6] px-2 py-1 font-mono text-[10px] font-bold uppercase text-[#0E1014] transition hover:border-[#0E1014]"
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      {copiedField === "total" ? (
                        <motion.span
                          key="copied-tot"
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={{ duration: 0.14 }}
                          className="inline-flex items-center gap-1 text-[#15803D]"
                        >
                          <Check className="h-3 w-3" />
                          Copied
                        </motion.span>
                      ) : (
                        <motion.span
                          key="copy-tot"
                          initial={{ opacity: 0, scale: 0.85 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.85 }}
                          transition={{ duration: 0.14 }}
                          className="inline-flex items-center gap-1"
                        >
                          <Copy className="h-3 w-3" />
                          Copy
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, delay: 0.06, ease: TELEMETRY_EASE }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Submit Payment Reference</CardTitle>
          </CardHeader>
          <CardContent>
            {isSubmitted ? (
              <div className="space-y-4 rounded-xl border border-[#E5E7EB] bg-[#F4F5F6] p-4 text-sm">
                <div className="flex items-center gap-3.5">
                  <OrderConfirmationBadge confirmed />
                  <div>
                    <p className="font-semibold text-[#0E1014]">
                      {state.successMessage ??
                        "Your GCash payment details have been submitted for verification."}
                    </p>
                    <p className="mt-0.5 text-xs text-[#4B5563]">
                      Our team will verify your reference number and confirm your order shortly.
                    </p>
                  </div>
                </div>
                <Link
                  href={statusUrl}
                  className={buttonVariants({ variant: "volt", size: "sm" })}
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
      </motion.div>
    </div>
  );
}
