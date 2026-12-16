"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { NetLineLoader } from "@/components/ui/NetLineLoader";

const MIN_CURTAIN_MS = 650;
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
 * Coordinates the top 2.5px Electric Court Volt (#D4F82A) route progress bar
 * and the Net-Line Full Curtain overlay:
 * - Shows a slight deliberate beat (~650ms) on initial load and route clicks
 * - Waits until all `[data-products-loading="true"]` Suspense fallbacks resolve
 *   so real products are already visible the moment the curtain lifts
 * - Skips artificial delay under `prefers-reduced-motion: reduce`
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = `${pathname}?${searchParams?.toString() ?? ""}`;

  const [barVisible, setBarVisible] = useState(false);
  const [progress, setProgress] = useState(0);
  const [curtainPhase, setCurtainPhase] = useState<"idle" | "open" | "exiting">(
    "idle"
  );
  const [curtainLabel, setCurtainLabel] = useState(
    "Loading Court Gear · PHP Inventory"
  );

  const activeRef = useRef(false);
  const startedAtRef = useRef(0);
  const waitingForRouteChangeRef = useRef(false);
  const prevRouteRef = useRef(routeKey);

  const trickleRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const readyPollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const observerRef = useRef<MutationObserver | null>(null);

  function clearAllTimers() {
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
  }

  function completeCurtainNow() {
    if (!activeRef.current) return;
    activeRef.current = false;
    waitingForRouteChangeRef.current = false;
    clearAllTimers();

    setProgress(1);
    setCurtainPhase("exiting");

    exitTimerRef.current = setTimeout(() => {
      setCurtainPhase("idle");
      setBarVisible(false);
      setProgress(0);
    }, prefersReducedMotionNow() ? 120 : EXIT_FADE_MS);
  }

  function waitForDelayAndProducts() {
    if (!activeRef.current) return;

    const minDelay = prefersReducedMotionNow() ? 0 : MIN_CURTAIN_MS;

    const checkReady = () => {
      if (!activeRef.current) return;
      const elapsed = performance.now() - startedAtRef.current;
      const productsStillLoading = Boolean(
        document.querySelector('[data-products-loading="true"]')
      );

      if (elapsed >= minDelay && !productsStillLoading) {
        // Wait 1 paint frame so newly streamed products are painted underneath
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
  }

  function startTransition(targetPathname: string, expectRouteChange: boolean) {
    clearAllTimers();
    activeRef.current = true;
    waitingForRouteChangeRef.current = expectRouteChange;
    startedAtRef.current = performance.now();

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

    if (!expectRouteChange) {
      waitForDelayAndProducts();
    }
  }

  // Initial page load beat: show slight curtain and lift once products are ready
  useEffect(() => {
    const reduced = prefersReducedMotionNow();
    const productsLoadingOnMount = Boolean(
      document.querySelector('[data-products-loading="true"]')
    );

    if (reduced && !productsLoadingOnMount) {
      return;
    }

    const initTimer = setTimeout(() => {
      startTransition(pathname, false);
    }, 0);

    return () => {
      clearTimeout(initTimer);
      clearAllTimers();
    };
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Whenever route updates, wait for both minimum beat and streamed products
  useEffect(() => {
    if (prevRouteRef.current !== routeKey) {
      prevRouteRef.current = routeKey;
      if (activeRef.current) {
        waitingForRouteChangeRef.current = false;
        const settleTimer = setTimeout(() => {
          waitForDelayAndProducts();
        }, 0);
        return () => clearTimeout(settleTimer);
      }
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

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

      startTransition(url.pathname, true);
    }

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
      clearAllTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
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
