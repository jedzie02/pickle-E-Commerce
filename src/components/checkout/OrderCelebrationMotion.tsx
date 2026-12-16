"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";
import { TELEMETRY_EASE } from "@/components/motion/StorefrontMotion";

const ORDER_MILESTONES = [
  { key: "paid", label: "Paid" },
  { key: "processing", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

function resolveMilestoneIndex(
  orderStatus: string,
  paymentStatus: string
): number {
  const s = orderStatus.toLowerCase();
  if (s === "delivered") return 3;
  if (s === "shipped") return 2;
  if (s === "processing") return 1;
  if (paymentStatus.toLowerCase() === "paid") return 0;
  return -1;
}

/**
 * Animated SVG ring + checkmark path draw for Checkout Success & GCash confirmation.
 */
export function OrderConfirmationBadge({
  confirmed,
}: {
  confirmed: boolean;
}) {
  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg viewBox="0 0 56 56" className="h-14 w-14" aria-hidden="true">
        <circle cx="28" cy="28" r="24" fill="#0E1014" />
        <motion.circle
          cx="28"
          cy="28"
          r="24"
          fill="none"
          stroke={confirmed ? "#D4F82A" : "#F59E0B"}
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.48, ease: TELEMETRY_EASE }}
        />
        {confirmed ? (
          <motion.path
            d="M18 28.5l7 7 14-15"
            fill="none"
            stroke="#D4F82A"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.36, delay: 0.18, ease: TELEMETRY_EASE }}
          />
        ) : (
          <motion.path
            d="M28 18v11l6 4"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.4, delay: 0.16, ease: TELEMETRY_EASE }}
          />
        )}
      </svg>
    </div>
  );
}

/**
 * Animated Obsidian/Volt order fulfillment progress rail for Checkout Success
 * and Guest Order Tracking pages.
 */
export function OrderStatusRail({
  orderStatus,
  paymentStatus,
}: {
  orderStatus: string;
  paymentStatus: string;
}) {
  const isCancelled = orderStatus.toLowerCase() === "cancelled";

  if (isCancelled) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
        This order was cancelled. If you believe this is a mistake, contact store support with your order number.
      </div>
    );
  }

  const activeIdx = resolveMilestoneIndex(orderStatus, paymentStatus);
  const fillFraction =
    activeIdx < 0 ? 0.08 : (activeIdx + 1) / ORDER_MILESTONES.length;

  return (
    <div className="rounded-xl border border-white/10 bg-[#0E1014] p-4 text-white">
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#A1A9B8]">
          Order Progress
        </span>
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#D4F82A]">
          {activeIdx < 0
            ? "Awaiting Payment"
            : ORDER_MILESTONES[activeIdx].label}
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: fillFraction }}
          transition={{ duration: 0.56, delay: 0.12, ease: TELEMETRY_EASE }}
          className="h-full w-full origin-left rounded-full bg-[#D4F82A]"
        />
      </div>

      <div className="mt-3 grid grid-cols-4 gap-1 font-mono text-[10px] uppercase tracking-wider">
        {ORDER_MILESTONES.map((step, idx) => {
          const isComplete = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <div
              key={step.key}
              className={`flex items-center gap-1.5 ${
                idx === ORDER_MILESTONES.length - 1
                  ? "justify-end"
                  : idx > 0
                    ? "justify-center"
                    : "justify-start"
              }`}
            >
              {isCurrent ? (
                <span className="relative flex h-2 w-2 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D4F82A] opacity-75 motion-reduce:hidden" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#D4F82A]" />
                </span>
              ) : null}
              <span
                className={
                  isComplete
                    ? "font-bold text-[#D4F82A]"
                    : isCurrent
                      ? "font-bold text-white"
                      : "text-[#A1A9B8]/70"
                }
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Clean staggered entrance wrapper for checkout receipts & tracking cards.
 */
export function ReceiptRevealCard({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, delay, ease: TELEMETRY_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
