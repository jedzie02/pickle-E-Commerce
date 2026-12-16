"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { NetLineLoader } from "@/components/ui/NetLineLoader";

const INITIAL_HOLD_MS = 500;
const NAV_MIN_CURTAIN_MS = 650;
const EXIT_FADE_MS = 280;
const SAFETY_TIMEOUT_MS = 4500;

function getRouteLoaderLabel(pathname: string): string {
  if (pathname.startsWith("/admin")) return "Loading Admin Console";
  if (pathname.startsWith("/products/")) return "Loading Product Specs";
  if (pathname.startsWith("/products")) return "Loading Catalog · PHP Inventory";
  if (pathname.startsWith("/checkout") || pathname.startsWith("/cart")) {
    return "Preparing Bag · PHP Totals";
  }
  return "Loading Court Gear · PHP Inventory";
}

function prefersReducedMotionNow(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Isolated listener for Next.js `usePathname` + `useSearchParams` inside its
 * own `<Suspense>` boundary so the parent Net-Line curtain renders directly in
 * the static PPR HTML shell on all routes (including dynamic `[id]`/`[slug]`).
 */
function RouteLocationListener({
  onRouteChange,
}: {
  onRouteChange: (pathname: string) => void;
}) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;
  const prevRef = useRef(routeKey);

  useEffect(() => {
    if (prevRef.current !== routeKey) {
      prevRef.current = routeKey;
      onRouteChange(pathname);
    }
  }, [pathname, routeKey, onRouteChange]);

  return null;
}

/**
 * Single unified loading overlay + top Electric Court Volt (#D4F82A) route bar:
 * - Renders `curtainPhase = "open"` directly in the initial static HTML shell
 *   so refreshing the site NEVER flashes the landing page before the curtain.
 * - Acts as the ONLY visible Net-Line loader (route `loading.tsx` files render
 *   silent `[data-products-loading="true"]` sentinels) so users never see two
 *   stacked or restarting loading screens.
 * - Waits for both a slight beat and all `[data-products-loading="true"]`
 *   fallbacks to resolve before fading out cleanly to reveal loaded products.
 */
export function RouteProgressBar() {
  const [barVisible, setBarVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [curtainPhase, setCurtainPhase] = useState<"idle" | "open" | "exiting">(
    "open"
  );
  const [curtainLabel, setCurtainLabel] = useState(
    "Loading Court Gear · PHP Inventory"
  );

  const activeRef = useRef(true);
  const startedAtRef = useRef(0);
  const minHoldRef = useRef(INITIAL_HOLD_MS);

  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const readyPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);

  const clearAllTimers = useCallback(() => {
    if (trickleRef.current) {
      clearInterval(trickleRef.current);
      trickleRef.current = null;
    }
    if (readyPollRef.current) {
      clearInterval(readyPollRef.current);
      readyPollRef.current = null;
    }
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (safetyRef.current) {
      clearTimeout(safetyRef.current);
      safetyRef.current = null;
    }
    if (observerRef.current) {
      observerRef.current.disconnect();
      observerRef.current = null;
    }
  }, []);

  const completeCurtainNow = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearAllTimers();

    setProgress(1);
    setCurtainPhase("exiting");

    exitTimerRef.current = setTimeout(() => {
      setCurtainPhase("idle");
      setBarVisible(false);
      setProgress(0);
    }, prefersReducedMotionNow() ? 100 : EXIT_FADE_MS);
  }, [clearAllTimers]);

  const waitForDelayAndProducts = useCallback(() => {
    if (!activeRef.current) return;

    const minDelay = prefersReducedMotionNow() ? 0 : minHoldRef.current;

    const checkReady = () => {
      if (!activeRef.current) return;
      const elapsed = performance.now() - startedAtRef.current;
      const productsStillLoading = Boolean(
        document.querySelector('[data-products-loading="true"]')
      );

      if (elapsed >= minDelay && !productsStillLoading) {
        requestAnimationFrame(() => {
          completeCurtainNow();
        });
      }
    };

    checkReady();

    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new MutationObserver(checkReady);
    observerRef.current.observe(document.body, {
      childList: true,
      subtree: true,
    });

    if (readyPollRef.current) clearInterval(readyPollRef.current);
    readyPollRef.current = setInterval(checkReady, 50);
  }, [completeCurtainNow]);

  const handleRouteSettled = useCallback(() => {
    if (!activeRef.current) return;
    setTimeout(() => {
      waitForDelayAndProducts();
    }, 0);
  }, [waitForDelayAndProducts]);

  const startNavTransition = useCallback(
    (targetPathname: string) => {
      clearAllTimers();
      activeRef.current = true;
      startedAtRef.current = performance.now();
      minHoldRef.current = NAV_MIN_CURTAIN_MS;

      setCurtainLabel(getRouteLoaderLabel(targetPathname));
      setBarVisible(true);
      setProgress(0.18);
      setCurtainPhase("open");

      trickleRef.current = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 0.88) return prev;
          return prev + Math.max(0.03, (0.9 - prev) * 0.22);
        });
      }, 150);

      safetyRef.current = setTimeout(() => {
        completeCurtainNow();
      }, SAFETY_TIMEOUT_MS);
    },
    [clearAllTimers, completeCurtainNow]
  );

  // Initial SSR-rendered curtain: sync label to current path, wait for beat + products, then lift
  useEffect(() => {
    startedAtRef.current = performance.now();
    minHoldRef.current = INITIAL_HOLD_MS;

    const currentLabel = getRouteLoaderLabel(window.location.pathname || "/");
    const initLabelTimer = setTimeout(() => {
      setCurtainLabel(currentLabel);
    }, 0);

    safetyRef.current = setTimeout(() => {
      completeCurtainNow();
    }, SAFETY_TIMEOUT_MS);

    waitForDelayAndProducts();

    return () => {
      clearTimeout(initLabelTimer);
      clearAllTimers();
    };
  }, [clearAllTimers, completeCurtainNow, waitForDelayAndProducts]);

  // Trigger immediately on internal route clicks
  useEffect(() => {
    function handleDocumentClick(e: MouseEvent) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }

      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href");
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:")
      ) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;

      const samePath = url.pathname === window.location.pathname;
      const sameSearch = url.search === window.location.search;
      if (samePath && sameSearch) {
        return;
      }

      startNavTransition(url.pathname);
    }

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      clearAllTimers();
    };
  }, [clearAllTimers, startNavTransition]);

  return (
    <>
      <noscript>
        <style>{`[data-netline-curtain]{display:none!important;}`}</style>
      </noscript>

      <Suspense fallback={null}>
        <RouteLocationListener onRouteChange={handleRouteSettled} />
      </Suspense>

      {barVisible ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2.5px] bg-[#0E1014]/35"
        >
          <div
            style={{
              transform: `scaleX(${progress})`,
              opacity: progress >= 1 ? 0 : 1,
            }}
            className="h-full w-full origin-left bg-[#D4F82A] shadow-[0_0_10px_rgba(212,248,42,0.75)] transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
          />
        </div>
      ) : null}

      {curtainPhase !== "idle" ? (
        <div
          data-netline-curtain={curtainPhase}
          className={`fixed inset-0 z-[65] transition-[opacity,transform] duration-[280ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-opacity motion-reduce:duration-100 ${
            curtainPhase === "exiting"
              ? "pointer-events-none scale-[1.015] opacity-0 motion-reduce:scale-100"
              : "pointer-events-auto scale-100 opacity-100"
          }`}
        >
          <NetLineLoader variant="fullscreen" label={curtainLabel} />
        </div>
      ) : null}
    </>
  );
}
