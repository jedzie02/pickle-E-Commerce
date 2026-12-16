import { BRAND } from "@/lib/brand";

interface NetLineLoaderProps {
  label?: string;
  variant?: "storefront" | "admin" | "fullscreen";
}

/**
 * Proposal 2 — "Net-Line Full Curtain":
 * Centered Obsidian (#0E1014) court stage split by a hairline net, showcasing
 * the animated court-blueprint mark, adaptive BRAND wordmark, and Electric
 * Court Volt (#D4F82A) telemetry scanner. Pure CSS/SVG so it paints on the
 * very first SSR/Suspense frame and exits immediately when content streams in.
 */
export function NetLineLoader({
  label = "Loading Court Gear · PHP Inventory",
  variant = "storefront",
}: NetLineLoaderProps) {
  const displayName = BRAND.name.replace(/\s+PH$/i, "");
  const hasPhSuffix = /\bPH$/i.test(BRAND.name);

  const containerClass =
    variant === "fullscreen"
      ? "min-h-screen w-full"
      : variant === "admin"
        ? "min-h-[62vh] w-full rounded-2xl border border-[#262B36]"
        : "min-h-[calc(100vh-4rem)] w-full";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`relative flex flex-col items-center justify-center overflow-hidden bg-[#0E1014] px-6 py-16 text-white ${containerClass}`}
    >
      {/* Subtle horizontal court net-line split across the Obsidian stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/10"
      />

      {/* Soft centered studio radial backlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.08)_0%,rgba(212,248,42,0.05)_42%,transparent_72%)]"
      />

      <div className="relative z-10 flex flex-col items-center text-center">
        {/* Animated Court Blueprint Emblem (matches /logo-mark.svg geometry in Baseline // PH palette) */}
        <svg
          viewBox="0 0 64 64"
          className="h-14 w-14 sm:h-16 sm:w-16"
          aria-hidden="true"
        >
          <rect
            width="64"
            height="64"
            rx="14"
            fill="#171A21"
            stroke="#262B36"
            strokeWidth="2"
          />
          <g
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.88"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <rect
              className="animate-court-blueprint-draw"
              x="13"
              y="11"
              width="34"
              height="40"
              rx="2"
            />
            <path
              className="animate-court-blueprint-draw"
              d="M13 24.5h34M13 37.5h34M30 11v13.5M30 37.5V51"
            />
          </g>
          <path
            className="animate-court-net-sweep"
            d="M9 31h42"
            stroke="#D4F82A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <g className="animate-court-ball-pulse">
            <circle
              cx="46"
              cy="46"
              r="11"
              fill="#D4F82A"
              stroke="#0E1014"
              strokeWidth="3"
            />
            <circle cx="42.5" cy="42.5" r="1.35" fill="#0E1014" />
            <circle cx="49.5" cy="43" r="1.35" fill="#0E1014" />
            <circle cx="46" cy="47.5" r="1.35" fill="#0E1014" />
          </g>
        </svg>

        {/* Adaptive Brand Wordmark */}
        <div className="mt-4 flex items-center gap-2">
          <span className="font-display text-2xl font-bold uppercase tracking-wider text-white sm:text-3xl">
            {displayName}
          </span>
          {hasPhSuffix ? (
            <span className="rounded bg-[#D4F82A] px-2 py-0.5 font-mono text-xs font-bold leading-none text-[#0E1014]">
              PH
            </span>
          ) : null}
        </div>

        {/* Electric Court Volt Net-Line Telemetry Scanner */}
        <div
          aria-hidden="true"
          className="mt-4 h-1 w-52 overflow-hidden rounded-full bg-white/15 sm:w-60"
        >
          <div className="animate-net-line-scan h-full w-2/5 rounded-full bg-[#D4F82A] motion-reduce:w-full" />
        </div>

        <p className="mt-3 font-mono text-xs font-medium uppercase tracking-[0.18em] text-[#A1A9B8]">
          {label}
        </p>
      </div>
    </div>
  );
}
