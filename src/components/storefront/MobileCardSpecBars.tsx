"use client";

import { motion } from "motion/react";
import { TELEMETRY_EASE } from "@/components/motion/StorefrontMotion";

export interface MobileSpecBarRow {
  label: string;
  value: number;
}

/**
 * Mobile product card Power / Control / Spin telemetry bars (`sm:hidden`):
 * Sweep cleanly left-to-right via GPU `scaleX` as each card scrolls into the
 * phone's thumb zone. Respects `prefers-reduced-motion` via `<MotionConfig>`.
 */
export function MobileCardSpecBars({
  rows,
}: {
  rows: ReadonlyArray<MobileSpecBarRow>;
}) {
  return (
    <div className="mt-3 space-y-1.5 rounded-lg bg-[#F4F5F6] px-2.5 py-2 sm:hidden">
      {rows.map((row, idx) => (
        <div
          key={row.label}
          className="grid grid-cols-[48px_1fr_24px] items-center gap-2 text-xs"
        >
          <span className="font-mono text-[10px] uppercase text-[#4B5563]">
            {row.label}
          </span>
          <div className="h-1.5 overflow-hidden rounded-full bg-[#E5E7EB]">
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{
                duration: 0.44,
                delay: idx * 0.065,
                ease: TELEMETRY_EASE,
              }}
              style={{ width: `${row.value}%` }}
              className="h-full origin-left rounded-full bg-[#0E1014]"
            />
          </div>
          <span className="text-right font-mono text-[11px] font-bold tabular-nums text-[#0E1014]">
            {row.value}
          </span>
        </div>
      ))}
    </div>
  );
}
