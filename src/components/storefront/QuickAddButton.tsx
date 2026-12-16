"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Plus } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import { useCart } from "@/components/cart/CartProvider";
import {
  launchBallToBag,
  TELEMETRY_EASE,
} from "@/components/motion/StorefrontMotion";

export function QuickAddButton({
  variantId,
  productName,
  disabled = false,
  tone = "light",
  label = "Add to Bag",
  className = "",
}: {
  variantId: string;
  productName: string;
  disabled?: boolean;
  tone?: "light" | "dark";
  label?: string;
  className?: string;
}) {
  const { addItem, openDrawer } = useCart();
  const prefersReducedMotion = useReducedMotion();
  const [added, setAdded] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function handleClick(e: React.MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;

    addItem(variantId, 1);
    launchBallToBag(e.currentTarget);
    setAdded(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAdded(false), 1200);

    toast.success(`Added ${productName} to your bag.`, {
      action: {
        label: "View Bag",
        onClick: () => openDrawer(),
      },
    });
  }

  const baseDark = added
    ? "inline-flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#D4F82A] bg-[#D4F82A] px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0E1014] transition-colors duration-150 active:scale-[0.97] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45"
    : "inline-flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-white transition-colors duration-150 hover:border-[#D4F82A] hover:bg-[#D4F82A] hover:text-[#0E1014] active:scale-[0.97] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45";

  const baseLight = added
    ? "inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#0E1014] bg-[#0E1014] px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#D4F82A] transition-colors duration-150 active:scale-[0.97] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45"
    : "inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#0E1014] transition-colors duration-150 hover:border-[#0E1014] hover:bg-[#0E1014] hover:text-[#D4F82A] active:scale-[0.97] motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-45";

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={handleClick}
      className={`relative overflow-hidden ${tone === "dark" ? baseDark : baseLight} ${className}`}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {added ? (
          <motion.span
            key="added"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
            transition={{ duration: 0.12, ease: TELEMETRY_EASE }}
            className="inline-flex w-full items-center justify-between gap-1.5"
          >
            <span>Added</span>
            <Check className="h-3.5 w-3.5 shrink-0" />
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
            transition={{ duration: 0.12, ease: TELEMETRY_EASE }}
            className="inline-flex w-full items-center justify-between gap-1.5"
          >
            <span>{disabled ? "Sold Out" : label}</span>
            {tone === "dark" && !disabled ? (
              <Plus className="h-3.5 w-3.5 shrink-0" />
            ) : null}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}
