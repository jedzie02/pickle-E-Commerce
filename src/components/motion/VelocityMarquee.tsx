"use client";

import { useRef, useState } from "react";
import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";

/**
 * Scroll-velocity-reactive Electric Court Volt marquee strip:
 * - Cruises calmly at constant speed, subtly accelerating in the direction
 *   of page scroll via `useScroll` + `useVelocity` + `useSpring`.
 * - Pauses cleanly on hover and stops ticking whenever scrolled offscreen.
 * - Stays completely static under `prefers-reduced-motion: reduce`.
 */
export function VelocityMarquee({ items }: { items: readonly string[] }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(containerRef, { amount: 0.05 });
  const prefersReducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);

  const basePercent = useMotionValue(0);
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, {
    damping: 45,
    stiffness: 320,
  });
  const velocityFactor = useTransform(smoothVelocity, [-1200, 0, 1200], [-4.5, 0, 4.5], {
    clamp: true,
  });

  useAnimationFrame((_, delta) => {
    if (prefersReducedMotion || !isInView || paused) return;
    // Base cruise: ~3.2% of strip width per second + clear scroll velocity surge
    const dt = Math.min(delta, 50) / 1000;
    const speed = 3.2 + Math.abs(velocityFactor.get()) * 5.5;
    const direction = velocityFactor.get() < -0.35 ? 1 : -1;
    let next = basePercent.get() + direction * speed * dt;
    // Wrap seamlessly between -50% and 0% (2 identical tracks)
    if (next <= -50) next += 50;
    if (next > 0) next -= 50;
    basePercent.set(next);
  });

  const x = useTransform(basePercent, (v) => `${v}%`);

  return (
    <section
      ref={containerRef}
      aria-label="Store highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative z-10 overflow-hidden border-y border-[#0E1014] bg-[#D4F82A] py-3 text-[#0E1014]"
    >
      <motion.div
        style={prefersReducedMotion ? undefined : { x }}
        className="flex w-max will-change-transform"
      >
        {[0, 1].map((dup) => (
          <div
            key={dup}
            aria-hidden={dup === 1 ? "true" : undefined}
            className="flex shrink-0 items-center"
          >
            {items.map((item) => (
              <span
                key={`${dup}-${item}`}
                className="inline-flex items-center font-display text-sm font-bold uppercase tracking-[0.06em] sm:text-base"
              >
                <span className="px-4">{item}</span>
                <span className="text-[#0E1014]/45">·</span>
              </span>
            ))}
          </div>
        ))}
      </motion.div>
    </section>
  );
}
