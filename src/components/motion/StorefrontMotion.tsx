"use client";

import type { ReactNode } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

export const TELEMETRY_EASE = [0.16, 1, 0.3, 1] as const;
export const BAG_CATCH_EVENT = "courtlab:bag-catch";

export function HeroFadeUp({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.36,
        ease: TELEMETRY_EASE,
        delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HeroParallaxCopy({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const smoothY = useSpring(scrollY, { stiffness: 180, damping: 28, mass: 0.35 });
  const y = useTransform(smoothY, (v) => {
    if (prefersReducedMotion) return 0;
    const clamped = Math.max(0, Math.min(480, v));
    return -(clamped / 480) * 28;
  });
  const opacity = useTransform(smoothY, (v) => {
    if (prefersReducedMotion) return 1;
    const clamped = Math.max(0, Math.min(460, v));
    return 1 - (clamped / 460) * 0.28;
  });

  return (
    <motion.div style={{ y, opacity }} className={className}>
      {children}
    </motion.div>
  );
}

export function HeroBounceStage({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`relative ${className ?? ""}`}>{children}</div>;
}

export function HeroBounceHeadline({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <h1 className={`animate-telemetry-mask ${className ?? ""}`}>
      {text}
    </h1>
  );
}

export function HeroSpotlightLand({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.46,
        delay: 0.08,
        ease: TELEMETRY_EASE,
      }}
      className={`relative z-10 ${className ?? ""}`}
    >
      {children}
    </motion.div>
  );
}

export function HeroButtonMotion({
  children,
  index = 0,
  primary = false,
  className,
}: {
  children: ReactNode;
  index?: number;
  primary?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.32,
        delay: 0.14 + index * 0.05,
        ease: TELEMETRY_EASE,
      }}
      whileTap={{
        scale: 0.97,
        transition: { duration: 0.08, ease: "easeOut" },
      }}
      className={`group relative overflow-hidden rounded-lg ${className ?? ""}`}
    >
      {children}
      {primary && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-600 ease-out group-hover:translate-x-full motion-reduce:hidden"
        />
      )}
    </motion.div>
  );
}

/**
 * Anchored outer card wrapper: intentionally avoids moving itself on hover so
 * pointer hit targets near edges never flicker. Inner media and telemetry
 * layers carry the hover motion instead.
 */
export function ProductCardMotion({
  children,
  className,
  index = 0,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: -14 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{
        duration: 0.34,
        delay: Math.min(index, 7) * 0.045,
        ease: TELEMETRY_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CategoryTileMotion({
  children,
  index = 0,
  className,
}: {
  children: ReactNode;
  index?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.34,
        delay: Math.min(index, 5) * 0.045,
        ease: TELEMETRY_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function dispatchBagCatch() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BAG_CATCH_EVENT));
  }
}

export function launchBallToBag(sourceEl: HTMLElement | null) {
  if (typeof window === "undefined" || !sourceEl) return;

  // Under reduced motion, skip projectile flight but immediately trigger bag confirmation
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    dispatchBagCatch();
    return;
  }

  const bagEl = document.querySelector<HTMLElement>('[data-cart-bag="true"]');
  if (!bagEl) {
    dispatchBagCatch();
    return;
  }

  const from = sourceEl.getBoundingClientRect();
  const to = bagEl.getBoundingClientRect();
  const sx = from.left + from.width / 2 - 9;
  const sy = from.top + from.height / 2 - 9;
  const ex = to.left + to.width / 2 - 9;
  const ey = to.top + to.height / 2 - 9;
  const lift = Math.min(sy, ey) - 96 - sy;

  const xWrap = document.createElement("div");
  xWrap.style.cssText =
    "position:fixed;left:0;top:0;z-index:60;pointer-events:none;will-change:transform;";

  // Baseline // PH Electric Court Volt ball with Obsidian seam & perforations
  const ball = document.createElement("div");
  ball.style.cssText =
    "width:18px;height:18px;border-radius:9999px;background:#D4F82A;border:2px solid #0E1014;" +
    "box-shadow:0 6px 14px rgba(14,16,20,0.4);" +
    "background-image:radial-gradient(circle at 30% 34%,#0E1014 1.3px,transparent 1.8px)," +
    "radial-gradient(circle at 68% 32%,#0E1014 1.3px,transparent 1.8px)," +
    "radial-gradient(circle at 50% 68%,#0E1014 1.3px,transparent 1.8px);";

  xWrap.appendChild(ball);
  document.body.appendChild(xWrap);

  const duration = 480;

  const animX = xWrap.animate(
    [
      { transform: `translate3d(${sx}px, ${sy}px, 0)` },
      { transform: `translate3d(${ex}px, ${sy}px, 0)` },
    ],
    { duration, easing: "cubic-bezier(0.22, 0.68, 0.36, 1)", fill: "forwards" }
  );

  const animY = ball.animate(
    [
      { transform: "translate3d(0, 0, 0) scale(1) rotate(0deg)", opacity: 1 },
      {
        transform: `translate3d(0, ${lift}px, 0) scale(1.12) rotate(180deg)`,
        opacity: 1,
        offset: 0.44,
        easing: "cubic-bezier(0.45, 0, 1, 1)",
      },
      {
        transform: `translate3d(0, ${ey - sy}px, 0) scale(0.55) rotate(360deg)`,
        opacity: 0.85,
      },
    ],
    { duration, easing: "cubic-bezier(0, 0, 0.45, 1)", fill: "forwards" }
  );

  Promise.allSettled([animX.finished, animY.finished]).then(() => {
    xWrap.remove();
    dispatchBagCatch();
  });
}
