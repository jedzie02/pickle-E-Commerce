"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { RotateCcw, Sparkles } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import { useCart } from "@/components/cart/CartProvider";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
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
    desc: "Forgiving sweet spot and easy control",
  },
  {
    value: "intermediate",
    title: "Intermediate",
    desc: "Balanced power, spin, and touch",
  },
  {
    value: "advanced",
    title: "Advanced / Pro",
    desc: "Tour-level precision and raw carbon spin",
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
    desc: "Explosive drives and put-away pace",
  },
  {
    value: "control",
    title: "Control",
    desc: "Soft dinks, drops, and placement",
  },
  {
    value: "all_court",
    title: "All-Court",
    desc: "Versatile mix of offense and defense",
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
    <Card
      id="paddle-quiz"
      className="rounded-lg border-[#DCE2DC] bg-white shadow-none"
    >
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#1B5E3F]" />
            <CardTitle className="font-display text-lg font-bold text-[#0E2439]">
              Find Your Paddle in 30 Seconds
            </CardTitle>
          </div>
          <div className="flex items-center gap-2">
            <Badge
              variant="outline"
              className="border-[#DCE2DC] font-mono text-xs tabular-nums text-[#1B5E3F]"
            >
              {step <= 3 ? `Step ${step} of 3` : "Your Match"}
            </Badge>
            {step > 1 ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetQuiz}
                className="h-7 gap-1 px-2 text-xs text-[#5A6772]"
              >
                <RotateCcw className="h-3 w-3" />
                Restart
              </Button>
            ) : null}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <AnimatePresence mode="wait">
          {step === 1 ? (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="space-y-3"
            >
              <p className="text-sm font-medium text-[#0E2439]">
                1. What is your current skill level?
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
                    className="rounded-lg border border-[#DCE2DC] bg-[#F7F8F5] p-4 text-left transition hover:border-[#1B5E3F] hover:bg-white"
                  >
                    <div className="font-display text-sm font-bold text-[#0E2439]">
                      {opt.title}
                    </div>
                    <div className="mt-1 text-xs text-[#5A6772]">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </motion.div>
          ) : null}

          {step === 2 ? (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="space-y-3"
            >
              <p className="text-sm font-medium text-[#0E2439]">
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
                    className="rounded-lg border border-[#DCE2DC] bg-[#F7F8F5] p-4 text-left transition hover:border-[#1B5E3F] hover:bg-white"
                  >
                    <div className="font-display text-sm font-bold text-[#0E2439]">
                      {opt.title}
                    </div>
                    <div className="mt-1 text-xs text-[#5A6772]">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </motion.div>
          ) : null}

          {step === 3 ? (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="space-y-3"
            >
              <p className="text-sm font-medium text-[#0E2439]">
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
                    className="rounded-lg border border-[#DCE2DC] bg-[#F7F8F5] px-4 py-2.5 font-mono text-xs font-semibold tabular-nums text-[#0E2439] transition hover:border-[#1B5E3F] hover:bg-white"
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
                  className="rounded-lg border border-[#DCE2DC] bg-white px-4 py-2.5 text-xs font-semibold text-[#1B5E3F] transition hover:border-[#1B5E3F]"
                >
                  Any / Not Sure
                </button>
              </div>
            </motion.div>
          ) : null}

          {step === 4 ? (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
            >
              {recommendation ? (
                <div className="rounded-lg border border-[#1B5E3F]/30 bg-[#F7F8F5] p-4 sm:p-5">
                  <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                    <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded border border-[#DCE2DC] bg-white sm:w-28">
                      {recommendation.paddle.primaryImageUrl ? (
                        <Image
                          src={recommendation.paddle.primaryImageUrl}
                          alt={recommendation.paddle.name}
                          fill
                          sizes="112px"
                          className="object-contain p-2"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-[#5A6772]">
                          Paddle
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          className={
                            recommendation.isClosestMatch
                              ? "bg-[#0E2439] text-white"
                              : "bg-[#C8E636] font-bold text-[#0E2439]"
                          }
                        >
                          {recommendation.isClosestMatch
                            ? "Closest In-Stock Match"
                            : "Exact Match"}
                        </Badge>
                        {recommendation.matchReasons.map((reason) => (
                          <span
                            key={reason}
                            className="text-xs font-medium text-[#1B5E3F]"
                          >
                            · {reason}
                          </span>
                        ))}
                      </div>

                      <div>
                        <h3 className="font-display text-lg font-bold text-[#0E2439]">
                          {recommendation.paddle.name}
                        </h3>
                        <p className="text-xs text-[#5A6772]">
                          {recommendation.variant.title} ·{" "}
                          <span className="font-mono">
                            SKU: {recommendation.variant.sku}
                          </span>{" "}
                          ·{" "}
                          <span className="font-mono tabular-nums text-[#1B5E3F]">
                            {recommendation.variant.availableStock} in stock
                          </span>
                        </p>
                      </div>

                      <Separator className="bg-[#DCE2DC]" />

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <span className="font-mono text-xl font-bold tabular-nums text-[#0E2439]">
                          {formatPhp(recommendation.variant.priceCentavos)}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <Link
                            href={`/products/${recommendation.paddle.slug}`}
                            className={buttonVariants({
                              variant: "outline",
                              size: "sm",
                            })}
                          >
                            View Details
                          </Link>
                          <Button
                            type="button"
                            size="sm"
                            onClick={handleAddRecommended}
                          >
                            Add to Bag
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-[#5A6772]">
                  No in-stock paddles are currently available. Check back soon!
                </p>
              )}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </CardContent>
    </Card>
  );
}
