"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { TELEMETRY_EASE } from "@/components/motion/StorefrontMotion";

interface PerformanceRatingsPanelProps {
  power: number;
  control: number;
  spin: number;
}

const BAR_DURATION_MS = 500;
const ROW_STAGGER_MS = 85;

/**
 * PDP Performance Ratings panel (Lab Calibration + Baseline Snap mix):
 * - GPU-composited scaleX bar sweeps with leading white-volt spark cap
 * - Synchronized tabular-nums score roll (0 -> target) on enter
 * - Subtle top-edge Volt lock pulse as all 3 metrics calibrate
 * - SSR-safe initial values and full prefers-reduced-motion fallback
 */
export function PerformanceRatingsPanel({
  power,
  control,
  spin,
}: PerformanceRatingsPanelProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(panelRef, { once: true, amount: 0.35 });
  const prefersReducedMotion = useReducedMotion();

  const [counts, setCounts] = useState<[number, number, number]>([
    power,
    control,
    spin,
  ]);
  const [lockPulsed, setLockPulsed] = useState(false);

  useEffect(() => {
    if (!isInView || prefersReducedMotion) return;

    const targets: [number, number, number] = [power, control, spin];
    const rafIds: number[] = [];
    const timers: ReturnType<typeof setTimeout>[] = [];

    const startTimer = setTimeout(() => {
      setCounts([0, 0, 0]);

      targets.forEach((target, idx) => {
        const t = setTimeout(() => {
          const start = performance.now();
          const tick = (now: number) => {
            const p = Math.min(1, (now - start) / BAR_DURATION_MS);
            const eased = 1 - Math.pow(1 - p, 3);
            const nextVal = Math.round(target * eased);
            setCounts((prev) => {
              if (prev[idx] === nextVal) return prev;
              const copy: [number, number, number] = [...prev];
              copy[idx] = nextVal;
              return copy;
            });
            if (p < 1) {
              rafIds.push(requestAnimationFrame(tick));
            }
          };
          rafIds.push(requestAnimationFrame(tick));
        }, idx * ROW_STAGGER_MS);
        timers.push(t);
      });

      const pulseTimer = setTimeout(() => {
        setLockPulsed(true);
      }, 380);
      timers.push(pulseTimer);
    }, 0);
    timers.push(startTimer);

    return () => {
      timers.forEach((t) => clearTimeout(t));
      rafIds.forEach((id) => cancelAnimationFrame(id));
    };
  }, [isInView, prefersReducedMotion, power, control, spin]);

  const metrics = [
    { label: "Power", value: power, displayed: prefersReducedMotion ? power : counts[0] },
    { label: "Control", value: control, displayed: prefersReducedMotion ? control : counts[1] },
    { label: "Spin", value: spin, displayed: prefersReducedMotion ? spin : counts[2] },
  ];

  return (
    <div
      ref={panelRef}
      className="relative overflow-hidden rounded-xl bg-[#0E1014] p-4 text-white"
    >
      {/* Top-edge Volt calibration lock pulse */}
      {lockPulsed && !prefersReducedMotion ? (
        <span
          aria-hidden="true"
          className="animate-telemetry-top-lock pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left bg-[#D4F82A]"
        />
      ) : null}

      <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#A1A9B8]">
        Performance Ratings
      </p>

      <div className="mt-3 space-y-2.5">
        {metrics.map((metric, idx) => {
          const delaySec = (idx * ROW_STAGGER_MS) / 1000;
          return (
            <div
              key={metric.label}
              className="grid grid-cols-[62px_1fr_30px] items-center gap-3 text-xs"
            >
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
                {metric.label}
              </span>

              <div className="relative h-2 overflow-hidden rounded-full bg-white/15">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={isInView ? { scaleX: 1 } : { scaleX: 0 }}
                  transition={{
                    duration: BAR_DURATION_MS / 1000,
                    delay: delaySec,
                    ease: TELEMETRY_EASE,
                  }}
                  style={{ width: `${metric.value}%` }}
                  className="relative h-full origin-left rounded-full bg-[#D4F82A]"
                >
                  {/* Leading white-volt spark cap riding the extending tip */}
                  <motion.span
                    aria-hidden="true"
                    initial={{ opacity: 0 }}
                    animate={
                      isInView && !prefersReducedMotion
                        ? { opacity: [0, 1, 1, 0] }
                        : { opacity: 0 }
                    }
                    transition={{
                      duration: (BAR_DURATION_MS + 40) / 1000,
                      delay: delaySec,
                      times: [0, 0.14, 0.84, 1],
                    }}
                    className="pointer-events-none absolute inset-y-0 right-0 w-3 rounded-full bg-white shadow-[0_0_8px_#FFFFFF]"
                  />
                </motion.div>
              </div>

              <span className="text-right font-mono text-xs font-bold tabular-nums text-[#D4F82A]">
                {metric.displayed}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
