"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";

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
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut", delay }}
      className={className}
    >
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
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      {!prefersReducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
          {/* Bouncing pickleball */}
          <motion.div
            initial={{ left: "-30px", top: "8%", opacity: 1, rotate: 0 }}
            animate={{
              left: ["-30px", "98%"],
              top: ["8%", "84%", "26%", "84%", "64%"],
              opacity: [1, 1, 1, 1, 0],
              rotate: [0, 420],
            }}
            transition={{
              left: { duration: 1.3, ease: "linear" },
              top: {
                duration: 1.3,
                times: [0, 0.35, 0.6, 0.85, 1],
                ease: [
                  [0.4, 0, 1, 1],
                  [0, 0, 0.6, 1],
                  [0.4, 0, 1, 1],
                  [0, 0, 0.6, 1],
                ],
              },
              opacity: { duration: 1.3, times: [0, 0.82, 0.9, 0.95, 1] },
              rotate: { duration: 1.3, ease: "linear" },
            }}
            className="absolute h-[22px] w-[22px]"
          >
            <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow-xs">
              <circle
                cx="12"
                cy="12"
                r="10.5"
                fill="#C8E636"
                stroke="#0E2439"
                strokeWidth="2"
              />
              <circle cx="8" cy="8.5" r="1.5" fill="#0E2439" />
              <circle cx="15.5" cy="7.5" r="1.5" fill="#0E2439" />
              <circle cx="12" cy="12.5" r="1.5" fill="#0E2439" />
              <circle cx="8.5" cy="16" r="1.5" fill="#0E2439" />
              <circle cx="15.5" cy="15.5" r="1.5" fill="#0E2439" />
            </svg>
          </motion.div>

          {/* Bounce impact shadows */}
          <motion.div
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 1, 0], scale: [0.4, 1.2, 0.4] }}
            transition={{ duration: 0.35, delay: 0.42, ease: "easeInOut" }}
            style={{ left: "33%", bottom: "14%" }}
            className="absolute h-[5px] w-[26px] -translate-x-1/2 rounded-full bg-[#0E2439]/15"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: [0, 1, 0], scale: [0.4, 1.2, 0.4] }}
            transition={{ duration: 0.35, delay: 1.05, ease: "easeInOut" }}
            style={{ left: "83%", bottom: "14%" }}
            className="absolute h-[5px] w-[26px] -translate-x-1/2 rounded-full bg-[#0E2439]/15"
          />
        </div>
      )}
      {children}
    </div>
  );
}

export function HeroBounceHeadline({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const words = text.trim().split(/\s+/);

  return (
    <h1 className={className} aria-label={text}>
      {words.map((word, index) => (
        <span key={`${word}-${index}`}>
          <motion.span
            aria-hidden="true"
            initial={{ opacity: 0, y: -14, rotate: -3 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            transition={{
              duration: 0.5,
              delay: 0.18 + index * 0.065,
              ease: [0.2, 1.6, 0.4, 1],
            }}
            className="inline-block"
          >
            {word}
          </motion.span>
          {index < words.length - 1 ? " " : ""}
        </span>
      ))}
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
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{
        opacity: 1,
        y: [16, -4, 0],
        scale: [0.97, 1.01, 1],
      }}
      transition={{
        duration: 0.6,
        delay: 1.05,
        times: [0, 0.6, 1],
        ease: "easeOut",
      }}
      className={`relative overflow-hidden ${className ?? ""}`}
    >
      {children}
      {!prefersReducedMotion && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: [0, 1, 0], scale: [0, 18, 30] }}
          transition={{ duration: 0.9, delay: 1.15, ease: "easeOut" }}
          className="pointer-events-none absolute left-1/2 top-1/2 z-10 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#C8E636]"
        />
      )}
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
      initial={{ opacity: 0, y: 12, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        type: "spring",
        stiffness: 420,
        damping: 22,
        delay: 0.85 + index * 0.08,
      }}
      whileHover={{
        y: -2,
        scale: 1.02,
        transition: { type: "spring", stiffness: 500, damping: 24 },
      }}
      whileTap={{
        scale: 0.96,
        y: 0,
        transition: { duration: 0.08 },
      }}
      className={`group relative overflow-hidden rounded-lg ${className ?? ""}`}
    >
      {children}
      {primary && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full motion-reduce:hidden"
        />
      )}
    </motion.div>
  );
}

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
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.45,
        delay: Math.min(index % 4, 3) * 0.07,
        ease: [0.2, 0.9, 0.3, 1],
      }}
      whileHover={{ y: -3, transition: { duration: 0.15, ease: "easeOut" } }}
      whileTap={{ scale: 0.98 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function launchBallToBag(sourceEl: HTMLElement | null) {
  if (typeof window === "undefined" || !sourceEl) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const bagEl = document.querySelector<HTMLElement>('[data-cart-bag="true"]');
  if (!bagEl) return;

  const from = sourceEl.getBoundingClientRect();
  const to = bagEl.getBoundingClientRect();
  const sx = from.left + from.width / 2 - 9;
  const sy = from.top + from.height / 2 - 9;
  const ex = to.left + to.width / 2 - 9;
  const ey = to.top + to.height / 2 - 9;
  const lift = Math.min(sy, ey) - 110 - sy;

  const xWrap = document.createElement("div");
  xWrap.style.cssText =
    "position:fixed;left:0;top:0;z-index:60;pointer-events:none;";

  const ball = document.createElement("div");
  ball.style.cssText =
    "width:18px;height:18px;border-radius:9999px;background:#C8E636;border:2px solid #0E2439;" +
    "background-image:radial-gradient(circle at 30% 35%,#0E2439 1.3px,transparent 1.8px)," +
    "radial-gradient(circle at 68% 32%,#0E2439 1.3px,transparent 1.8px)," +
    "radial-gradient(circle at 50% 68%,#0E2439 1.3px,transparent 1.8px);";

  xWrap.appendChild(ball);
  document.body.appendChild(xWrap);

  const animX = xWrap.animate(
    [
      { transform: `translate(${sx}px, ${sy}px)` },
      { transform: `translate(${ex}px, ${sy}px)` },
    ],
    { duration: 650, easing: "linear", fill: "forwards" }
  );

  const animY = ball.animate(
    [
      { transform: "translateY(0) scale(1) rotate(0deg)" },
      {
        transform: `translateY(${lift}px) scale(1.15) rotate(200deg)`,
        offset: 0.45,
        easing: "cubic-bezier(0.5, 0, 1, 1)",
      },
      { transform: `translateY(${ey - sy}px) scale(0.6) rotate(400deg)` },
    ],
    { duration: 650, easing: "cubic-bezier(0, 0, 0.5, 1)", fill: "forwards" }
  );

  Promise.allSettled([animX.finished, animY.finished]).then(() => {
    xWrap.remove();
  });
}
