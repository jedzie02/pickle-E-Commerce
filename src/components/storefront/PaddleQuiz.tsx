"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { RotateCcw, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useCart } from "@/components/cart/CartProvider";
import {
  launchBallToBag,
  TELEMETRY_EASE,
} from "@/components/motion/StorefrontMotion";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  extractAvailableGripSizes,
  recommendPaddle,
  type QuizPaddleCandidate,
} from "@/lib/paddle-quiz";
import { formatPhp } from "@/lib/utils/currency";
import type { Playstyle, SkillLevel } from "@/types/domain.types";

const SKILL_OPTIONS: ReadonlyArray<{
  value: SkillLevel;
  title: string;
  desc: string;
}> = [
  {
    value: "beginner",
    title: "Beginner",
    desc: "Forgiving sweet spot & easy control",
  },
  {
    value: "intermediate",
    title: "Intermediate",
    desc: "Balanced power, spin & touch",
  },
  {
    value: "advanced",
    title: "Advanced / Pro",
    desc: "Tour precision & raw carbon spin",
  },
];

const PLAYSTYLE_OPTIONS: ReadonlyArray<{
  value: Playstyle;
  title: string;
  desc: string;
}> = [
  {
    value: "power",
    title: "Power",
    desc: "Explosive drives & put-away pace",
  },
  {
    value: "control",
    title: "Control",
    desc: "Soft dinks, drops & placement",
  },
  {
    value: "all_court",
    title: "All-Court",
    desc: "Versatile offense & defense mix",
  },
];

export function PaddleQuiz({
  paddles,
}: {
  paddles: QuizPaddleCandidate[];
}) {
  const { addItem, openDrawer } = useCart();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [skillLevel, setSkillLevel] = useState<SkillLevel | null>(null);
  const [playstyle, setPlaystyle] = useState<Playstyle | null>(null);
  const [gripSize, setGripSize] = useState<string | "any" | null>(null);

  const gripOptions = useMemo(
    () => extractAvailableGripSizes(paddles),
    [paddles]
  );

  const recommendation = useMemo(() => {
    if (!skillLevel || !playstyle || !gripSize) return null;
    return recommendPaddle(paddles, { skillLevel, playstyle, gripSize });
  }, [paddles, skillLevel, playstyle, gripSize]);

  if (paddles.length === 0) return null;

  const progressRatio = step === 1 ? 0.33 : step === 2 ? 0.66 : 1;

  function goToStep(next: 1 | 2 | 3 | 4) {
    setDirection(next >= step ? 1 : -1);
    setStep(next);
  }

  function resetQuiz() {
    setDirection(-1);
    setStep(1);
    setSkillLevel(null);
    setPlaystyle(null);
    setGripSize(null);
  }

  function handleAddRecommended(sourceEl?: HTMLElement | null) {
    if (!recommendation) return;
    const { paddle, variant } = recommendation;
    addItem(variant.id, 1, variant.priceCentavos);
    launchBallToBag(sourceEl ?? null);
    toast.success(`Added ${paddle.name} (${variant.title}) to your bag.`, {
      action: {
        label: "View Bag",
        onClick: () => openDrawer(),
      },
    });
  }

  return (
    <section
      id="paddle-quiz"
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-white/10 bg-[#0E1014] p-5 text-white sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#D4F82A] text-[#0E1014]">
            <Sparkles className="h-4 w-4" />
          </span>
          <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white sm:text-2xl">
            Find Your Paddle in 30 Seconds
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider tabular-nums text-[#D4F82A]">
            {step <= 3 ? `Step ${step} / 3` : "Matched"}
          </span>
          {step > 1 ? (
            <button
              type="button"
              onClick={resetQuiz}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#A1A9B8] transition hover:border-white/35 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Restart
            </button>
          ) : null}
        </div>
      </div>

      {/* Smooth Electric Court Volt Progress Bar */}
      <div
        aria-hidden="true"
        className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/10"
      >
        <motion.div
          animate={{ scaleX: progressRatio }}
          transition={{ duration: 0.34, ease: TELEMETRY_EASE }}
          className="h-full w-full origin-left rounded-full bg-[#D4F82A]"
        />
      </div>

      <div className="pt-4">
        <AnimatePresence mode="wait" initial={false}>
          {step === 1 ? (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 24 }}
              transition={{ duration: 0.24, ease: TELEMETRY_EASE }}
              className="space-y-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A9B8]">
                1. Select your current skill level
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {SKILL_OPTIONS.map((opt) => (
                  <motion.button
                    key={opt.value}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setSkillLevel(opt.value);
                      goToStep(2);
                    }}
                    className="group cursor-pointer rounded-xl border border-white/10 bg-[#171A21] p-4 text-left transition hover:border-[#D4F82A] hover:bg-[#1E232D]"
                  >
                    <div className="font-display text-base font-bold uppercase tracking-wide text-white group-hover:text-[#D4F82A]">
                      {opt.title}
                    </div>
                    <div className="mt-1 text-xs text-[#A1A9B8]">{opt.desc}</div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : null}

          {step === 2 ? (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 24 }}
              transition={{ duration: 0.24, ease: TELEMETRY_EASE }}
              className="space-y-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A9B8]">
                2. Which playstyle fits your game best?
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {PLAYSTYLE_OPTIONS.map((opt) => (
                  <motion.button
                    key={opt.value}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setPlaystyle(opt.value);
                      goToStep(3);
                    }}
                    className="group cursor-pointer rounded-xl border border-white/10 bg-[#171A21] p-4 text-left transition hover:border-[#D4F82A] hover:bg-[#1E232D]"
                  >
                    <div className="font-display text-base font-bold uppercase tracking-wide text-white group-hover:text-[#D4F82A]">
                      {opt.title}
                    </div>
                    <div className="mt-1 text-xs text-[#A1A9B8]">{opt.desc}</div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          ) : null}

          {step === 3 ? (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: direction * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -direction * 24 }}
              transition={{ duration: 0.24, ease: TELEMETRY_EASE }}
              className="space-y-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A9B8]">
                3. Preferred grip size?
              </p>
              <div className="flex flex-wrap gap-2.5">
                {gripOptions.map((size) => (
                  <motion.button
                    key={size}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => {
                      setGripSize(size);
                      goToStep(4);
                    }}
                    className="cursor-pointer rounded-lg border border-white/15 bg-[#171A21] px-4 py-2.5 font-mono text-xs font-bold tabular-nums text-white transition hover:border-[#D4F82A] hover:text-[#D4F82A]"
                  >
                    {size}
                  </motion.button>
                ))}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setGripSize("any");
                    goToStep(4);
                  }}
                  className="cursor-pointer rounded-lg bg-[#D4F82A] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0E1014] transition hover:bg-[#C3E81A]"
                >
                  Any / Not Sure
                </motion.button>
              </div>
            </motion.div>
          ) : null}

          {step === 4 ? (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: direction * 24, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -direction * 24 }}
              transition={{ duration: 0.3, ease: TELEMETRY_EASE }}
            >
              {recommendation ? (
                <div className="flex flex-col gap-5 rounded-xl border border-[#D4F82A]/30 bg-[#171A21] p-4 sm:flex-row sm:items-center">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.32, delay: 0.06, ease: TELEMETRY_EASE }}
                    className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-white p-2"
                  >
                    {recommendation.paddle.primaryImageUrl ? (
                      <Image
                        src={recommendation.paddle.primaryImageUrl}
                        alt={recommendation.paddle.name}
                        fill
                        sizes="112px"
                        className="object-contain p-1"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs text-[#4B5563]">
                        No Photo
                      </div>
                    )}
                  </motion.div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#1D4ED8] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                        {recommendation.isClosestMatch
                          ? "Closest In-Stock Match"
                          : "Exact Match"}
                      </span>
                      {recommendation.matchReasons.map((reason, rIdx) => (
                        <motion.span
                          key={reason}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.22,
                            delay: 0.1 + rIdx * 0.05,
                            ease: TELEMETRY_EASE,
                          }}
                          className="font-mono text-[11px] text-[#D4F82A]"
                        >
                          · {reason}
                        </motion.span>
                      ))}
                    </div>

                    <div>
                      <h3 className="font-display text-xl font-bold uppercase tracking-tight text-white">
                        {recommendation.paddle.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#A1A9B8]">
                        {recommendation.variant.title} ·{" "}
                        <span className="font-mono">
                          SKU: {recommendation.variant.sku}
                        </span>{" "}
                        ·{" "}
                        <span className="font-mono font-bold tabular-nums text-[#D4F82A]">
                          {recommendation.variant.availableStock} in stock
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                      <span className="font-mono text-xl font-bold tabular-nums text-[#D4F82A]">
                        {formatPhp(recommendation.variant.priceCentavos)}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/products/${recommendation.paddle.slug}`}
                          className={buttonVariants({
                            size: "sm",
                            className:
                              "border border-white/20 bg-white/5 text-white hover:bg-white/15",
                          })}
                        >
                          View Details
                        </Link>
                        <Button
                          type="button"
                          variant="volt"
                          size="sm"
                          onClick={(e) => handleAddRecommended(e.currentTarget)}
                          className="uppercase tracking-wider"
                        >
                          Add to Bag
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#A1A9B8]">
                  No in-stock paddles are currently available. Check back soon!
                </p>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </section>
  );
}
