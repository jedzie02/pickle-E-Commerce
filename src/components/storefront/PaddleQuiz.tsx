"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { RotateCcw, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useCart } from "@/components/cart/CartProvider";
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

  function resetQuiz() {
    setStep(1);
    setSkillLevel(null);
    setPlaystyle(null);
    setGripSize(null);
  }

  function handleAddRecommended() {
    if (!recommendation) return;
    const { paddle, variant } = recommendation;
    addItem(variant.id, 1, variant.priceCentavos);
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

      <div className="pt-4">
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="space-y-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A9B8]">
                1. Select your current skill level
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {SKILL_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setSkillLevel(opt.value);
                      setStep(2);
                    }}
                    className="group cursor-pointer rounded-xl border border-white/10 bg-[#171A21] p-4 text-left transition hover:border-[#D4F82A] hover:bg-[#1E232D]"
                  >
                    <div className="font-display text-base font-bold uppercase tracking-wide text-white group-hover:text-[#D4F82A]">
                      {opt.title}
                    </div>
                    <div className="mt-1 text-xs text-[#A1A9B8]">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </motion.div>
          ) : null}

          {step === 2 ? (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="space-y-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A9B8]">
                2. Which playstyle fits your game best?
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                {PLAYSTYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setPlaystyle(opt.value);
                      setStep(3);
                    }}
                    className="group cursor-pointer rounded-xl border border-white/10 bg-[#171A21] p-4 text-left transition hover:border-[#D4F82A] hover:bg-[#1E232D]"
                  >
                    <div className="font-display text-base font-bold uppercase tracking-wide text-white group-hover:text-[#D4F82A]">
                      {opt.title}
                    </div>
                    <div className="mt-1 text-xs text-[#A1A9B8]">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </motion.div>
          ) : null}

          {step === 3 ? (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="space-y-3"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A1A9B8]">
                3. Preferred grip size?
              </p>
              <div className="flex flex-wrap gap-2.5">
                {gripOptions.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => {
                      setGripSize(size);
                      setStep(4);
                    }}
                    className="cursor-pointer rounded-lg border border-white/15 bg-[#171A21] px-4 py-2.5 font-mono text-xs font-bold tabular-nums text-white transition hover:border-[#D4F82A] hover:text-[#D4F82A]"
                  >
                    {size}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setGripSize("any");
                    setStep(4);
                  }}
                  className="cursor-pointer rounded-lg bg-[#D4F82A] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#0E1014] transition hover:bg-[#C3E81A]"
                >
                  Any / Not Sure
                </button>
              </div>
            </motion.div>
          ) : null}

          {step === 4 ? (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              {recommendation ? (
                <div className="flex flex-col gap-5 rounded-xl border border-white/15 bg-[#171A21] p-4 sm:flex-row sm:items-center">
                  <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-white p-2">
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
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#1D4ED8] px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                        {recommendation.isClosestMatch
                          ? "Closest In-Stock Match"
                          : "Exact Match"}
                      </span>
                      {recommendation.matchReasons.map((reason) => (
                        <span
                          key={reason}
                          className="font-mono text-[11px] text-[#D4F82A]"
                        >
                          · {reason}
                        </span>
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
                          onClick={handleAddRecommended}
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
