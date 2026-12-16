"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { TELEMETRY_EASE } from "@/components/motion/StorefrontMotion";

interface ProcessedHeroPaddle {
  dataUrl: string;
  extraRotationDeg: number;
}

const TARGET_HERO_TILT_DEG = 17;

/**
 * Processes a hero spotlight paddle image on an offscreen canvas:
 * 1. If the outer background is solid studio white, strips it via edge-seeded
 *    BFS flood fill + 2-pass anti-fringe feathering (preserving interior whites).
 *    If the image is already a transparent PNG/WebP, preserves its alpha as-is.
 * 2. Crops tightly around the non-transparent silhouette so paddles uploaded
 *    with large transparent margins still render full-scale in the hero.
 * 3. Measures the paddle's natural tilt angle via 2nd-order image moments (PCA)
 *    and computes the exact delta rotation needed so both straight upright and
 *    pre-angled product photos land cleanly at the ~17° poster tilt.
 */
function processHeroPaddleImage(
  img: HTMLImageElement
): ProcessedHeroPaddle | null {
  const srcW = img.naturalWidth;
  const srcH = img.naturalHeight;
  if (!srcW || !srcH) return null;

  const scale = Math.min(1, 820 / Math.max(srcW, srcH));
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const cornerCoords = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ];
  const transparentCorners = cornerCoords.filter((i) => data[i + 3] < 20).length;
  const alreadyTransparent = transparentCorners >= 3;

  const isNearWhiteBg = (idx: number, minLuma: number, maxChroma: number) => {
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const luma = 0.299 * r + 0.587 * g + 0.114 * b;
    return luma >= minLuma && max - min <= maxChroma;
  };

  if (!alreadyTransparent) {
    const whiteCorners = cornerCoords.filter((i) =>
      isNearWhiteBg(i, 225, 28)
    ).length;
    if (whiteCorners < 2) {
      return null;
    }

    const total = w * h;
    const visited = new Uint8Array(total);
    const isBg = new Uint8Array(total);
    const queue = new Int32Array(total);
    let head = 0;
    let tail = 0;

    const enqueueIfBg = (x: number, y: number) => {
      const pos = y * w + x;
      if (visited[pos]) return;
      const idx = pos * 4;
      if (isNearWhiteBg(idx, 232, 26)) {
        visited[pos] = 1;
        isBg[pos] = 1;
        queue[tail++] = pos;
      }
    };

    for (let x = 0; x < w; x++) {
      enqueueIfBg(x, 0);
      enqueueIfBg(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      enqueueIfBg(0, y);
      enqueueIfBg(w - 1, y);
    }

    while (head < tail) {
      const pos = queue[head++];
      const x = pos % w;
      const y = (pos - x) / w;

      if (x > 0) enqueueIfBg(x - 1, y);
      if (x < w - 1) enqueueIfBg(x + 1, y);
      if (y > 0) enqueueIfBg(x, y - 1);
      if (y < h - 1) enqueueIfBg(x, y + 1);
    }

    for (let pos = 0; pos < total; pos++) {
      if (isBg[pos]) {
        data[pos * 4 + 3] = 0;
      }
    }

    for (let pass = 0; pass < 2; pass++) {
      const nextAlpha = new Uint8Array(total);
      for (let pos = 0; pos < total; pos++) {
        nextAlpha[pos] = data[pos * 4 + 3];
      }

      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const pos = y * w + x;
          const a = data[pos * 4 + 3];
          if (a === 0) continue;

          const touchesTransparent =
            data[(pos - 1) * 4 + 3] < 40 ||
            data[(pos + 1) * 4 + 3] < 40 ||
            data[(pos - w) * 4 + 3] < 40 ||
            data[(pos + w) * 4 + 3] < 40;

          if (!touchesTransparent) continue;

          const idx = pos * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;

          if (luma > 185 && max - min < 36) {
            const t = Math.max(0, Math.min(1, (242 - luma) / 58));
            nextAlpha[pos] = Math.round(a * t * t);
            const darken = 0.72 + 0.28 * t;
            data[idx] = Math.round(r * darken);
            data[idx + 1] = Math.round(g * darken);
            data[idx + 2] = Math.round(b * darken);
          }
        }
      }

      for (let pos = 0; pos < total; pos++) {
        data[pos * 4 + 3] = nextAlpha[pos];
      }
    }

    ctx.putImageData(imageData, 0, 0);
  }

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let count = 0;
  let sumX = 0;
  let sumY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 25) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        count++;
        sumX += x;
        sumY += y;
      }
    }
  }

  if (count === 0 || maxX <= minX || maxY <= minY) return null;

  const cx = sumX / count;
  const cy = sumY / count;
  let mu20 = 0;
  let mu02 = 0;
  let mu11 = 0;

  for (let y = minY; y <= maxY; y += 2) {
    for (let x = minX; x <= maxX; x += 2) {
      if (data[(y * w + x) * 4 + 3] > 40) {
        const dx = x - cx;
        const dy = y - cy;
        mu20 += dx * dx;
        mu02 += dy * dy;
        mu11 += dx * dy;
      }
    }
  }

  let extraRotationDeg = TARGET_HERO_TILT_DEG;
  const trace = mu20 + mu02;
  const detTerm = Math.hypot(mu20 - mu02, 2 * mu11);
  const lambda1 = (trace + detTerm) / 2;
  const lambda2 = Math.max(1e-6, (trace - detTerm) / 2);

  if (lambda1 / lambda2 > 1.8) {
    const majorAxisRad = 0.5 * Math.atan2(2 * mu11, mu20 - mu02);
    const majorAxisDeg = (majorAxisRad * 180) / Math.PI;
    const clockwiseTiltFromVertical =
      majorAxisDeg < 0 ? 90 + majorAxisDeg : majorAxisDeg - 90;
    const delta = TARGET_HERO_TILT_DEG - clockwiseTiltFromVertical;
    extraRotationDeg = Math.round(Math.max(-24, Math.min(24, delta)));
  }

  const pad = 10;
  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const out = document.createElement("canvas");
  out.width = cropW + pad * 2;
  out.height = cropH + pad * 2;
  const outCtx = out.getContext("2d");
  if (!outCtx) return null;

  outCtx.drawImage(canvas, minX, minY, cropW, cropH, pad, pad, cropW, cropH);

  return {
    dataUrl: out.toDataURL("image/png"),
    extraRotationDeg,
  };
}

export function FloatingHeroPaddle({
  src,
  alt,
}: {
  src: string;
  alt: string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const isInView = useInView(stageRef, { amount: 0.05 });

  const [processed, setProcessed] = useState<ProcessedHeroPaddle | null>(null);
  const [fallbackSrc, setFallbackSrc] = useState<string | null>(null);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [isHovering, setIsHovering] = useState(false);

  // Zero-re-render pointer-reactive 3D tilt, specular sheen & scroll-driven court depth
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const springConfig = { stiffness: 220, damping: 26, mass: 0.6 };
  const smoothX = useSpring(pointerX, springConfig);
  const smoothY = useSpring(pointerY, springConfig);

  const { scrollY } = useScroll();
  const smoothScrollY = useSpring(scrollY, {
    stiffness: 170,
    damping: 26,
    mass: 0.35,
  });
  const scrollGlideY = useTransform(smoothScrollY, (v) => {
    if (prefersReducedMotion) return 0;
    return (Math.max(0, Math.min(480, v)) / 480) * 72;
  });
  const scrollTiltBoost = useTransform(smoothScrollY, (v) => {
    if (prefersReducedMotion) return 0;
    return (Math.max(0, Math.min(480, v)) / 480) * 10;
  });
  const scrollScaleBoost = useTransform(smoothScrollY, (v) => {
    if (prefersReducedMotion) return 1;
    return 1 + (Math.max(0, Math.min(480, v)) / 480) * 0.05;
  });

  const rotateY = useTransform(smoothX, [-1, 1], [-6, 6]);
  const rotateX = useTransform(smoothY, [-1, 1], [6, -6]);
  const sheenTranslateX = useTransform(smoothX, [-1, 1], ["-32%", "32%"]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibility = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = "anonymous";

    const sameOriginSrc =
      src.startsWith("/") || src.startsWith("data:")
        ? src
        : `/_next/image?url=${encodeURIComponent(src)}&w=828&q=75`;

    img.onload = () => {
      if (cancelled) return;
      try {
        const result = processHeroPaddleImage(img);
        if (!cancelled) {
          if (result) {
            setProcessed(result);
            setFallbackSrc(null);
          } else {
            setProcessed(null);
            setFallbackSrc(sameOriginSrc);
          }
        }
      } catch {
        if (!cancelled) {
          setProcessed(null);
          setFallbackSrc(src);
        }
      }
    };

    img.onerror = () => {
      if (!cancelled) {
        setProcessed(null);
        setFallbackSrc(src);
      }
    };

    img.src = sameOriginSrc;

    return () => {
      cancelled = true;
    };
  }, [src]);

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (prefersReducedMotion || e.pointerType !== "mouse" || !stageRef.current) {
      return;
    }
    if (!isHovering) setIsHovering(true);
    const rect = stageRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    pointerX.set(Math.max(-1, Math.min(1, nx)));
    pointerY.set(Math.max(-1, Math.min(1, ny)));
  }

  function handlePointerEnter(e: React.PointerEvent<HTMLDivElement>) {
    if (prefersReducedMotion || e.pointerType !== "mouse") return;
    setIsHovering(true);
  }

  function handlePointerLeave() {
    setIsHovering(false);
    pointerX.set(0);
    pointerY.set(0);
  }

  const displaySrc = processed?.dataUrl ?? fallbackSrc;
  const baseRotation = processed?.extraRotationDeg ?? TARGET_HERO_TILT_DEG;
  const hoverRotation = baseRotation - 2.5;
  const shouldDrift =
    !prefersReducedMotion && isInView && isTabVisible && !isHovering;

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: 900 }}
      className="relative flex items-center justify-center"
    >
      {/* Subtle studio backlight radial glow behind the floating paddle */}
      <motion.div
        aria-hidden="true"
        initial={{ opacity: 0.4, scale: 0.9 }}
        animate={{ opacity: isHovering ? 1 : 0.85, scale: isHovering ? 1.05 : 1 }}
        transition={{ duration: 0.45, ease: TELEMETRY_EASE }}
        className="pointer-events-none absolute h-[320px] w-[320px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.13)_0%,rgba(212,248,42,0.07)_38%,transparent_72%)] sm:h-[400px] sm:w-[400px]"
      />

      {/* Scroll-driven glide across the Volt marquee seam (GPU transform only) */}
      <motion.div
        style={{
          y: scrollGlideY,
          rotate: scrollTiltBoost,
          scale: scrollScaleBoost,
        }}
      >
        {/* Calm idle drift wrapper — automatically pauses offscreen, on hidden tab, or on hover */}
        <motion.div
          animate={
            shouldDrift
              ? {
                  y: [0, -5, 0],
                }
              : { y: 0 }
          }
          transition={
            shouldDrift
              ? {
                  duration: 5.2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
              : { duration: 0.3, ease: TELEMETRY_EASE }
          }
          className="relative flex h-[360px] w-[300px] items-center justify-center sm:h-[430px] sm:w-[360px] lg:h-[500px] lg:w-[400px]"
        >
        {displaySrc ? (
          <motion.div
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -20, scale: 0.94 }
            }
            animate={{
              opacity: 1,
              y: 0,
              scale: isHovering && !prefersReducedMotion ? 1.03 : 1,
              rotate:
                isHovering && !prefersReducedMotion
                  ? hoverRotation
                  : baseRotation,
            }}
            whileTap={
              prefersReducedMotion
                ? undefined
                : { scale: 0.98, rotate: baseRotation - 2.5 }
            }
            transition={{
              opacity: { duration: prefersReducedMotion ? 0.18 : 0.4, ease: TELEMETRY_EASE },
              y: { duration: 0.58, ease: TELEMETRY_EASE },
              scale: { duration: 0.28, ease: TELEMETRY_EASE },
              rotate: { duration: 0.28, ease: TELEMETRY_EASE },
            }}
            style={
              prefersReducedMotion
                ? undefined
                : {
                    rotateX,
                    rotateY,
                    transformStyle: "preserve-3d",
                  }
            }
            className="relative flex max-h-full max-w-full items-center justify-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displaySrc}
              alt={alt}
              className="max-h-[360px] max-w-[300px] object-contain drop-shadow-[0_32px_34px_rgba(0,0,0,0.85)] sm:max-h-[430px] sm:max-w-[360px] lg:max-h-[500px] lg:max-w-[400px]"
            />

              {/* Silhouette-masked specular studio sheen: mouse-tracked on desktop, periodic glint on touchscreens */}
              {!prefersReducedMotion && processed?.dataUrl ? (
                <div
                  aria-hidden="true"
                  style={{
                    maskImage: `url(${processed.dataUrl})`,
                    WebkitMaskImage: `url(${processed.dataUrl})`,
                    maskSize: "contain",
                    WebkitMaskSize: "contain",
                    maskRepeat: "no-repeat",
                    WebkitMaskRepeat: "no-repeat",
                    maskPosition: "center",
                    WebkitMaskPosition: "center",
                  }}
                  className="pointer-events-none absolute inset-0 overflow-hidden"
                >
                  {/* Desktop cursor-reactive sheen */}
                  <motion.div
                    style={{ x: sheenTranslateX }}
                    className={`hidden h-full w-full bg-[linear-gradient(115deg,transparent_28%,rgba(255,255,255,0.22)_48%,rgba(212,248,42,0.12)_54%,transparent_72%)] transition-opacity duration-300 [@media(hover:hover)]:block ${
                      isHovering ? "opacity-100" : "opacity-0"
                    }`}
                  />
                  {/* Touch-device periodic carbon light glint (auto-pauses offscreen & tab hidden) */}
                  {shouldDrift ? (
                    <div className="animate-paddle-touch-glint hidden h-full w-1/2 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,0.28),rgba(212,248,42,0.14),transparent)] [@media(hover:none)]:block" />
                  ) : null}
                </div>
              ) : null}
          </motion.div>
        ) : (
          <div className="h-[340px] w-[210px] animate-pulse rounded-[44%] bg-white/5" />
        )}
        </motion.div>
      </motion.div>
    </div>
  );
}
