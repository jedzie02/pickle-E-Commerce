"use client";

import Link from "next/link";
import { motion, MotionConfig, useReducedMotion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import type { SkillLevelStockTotals } from "@/lib/services/product.service";
import type { Playstyle, SkillLevel } from "@/types/domain.types";

const SKILL_LEVEL_CARDS: ReadonlyArray<{
  value: SkillLevel;
  title: string;
  subtitle: string;
  tag: string;
}> = [
  {
    value: "beginner",
    title: "Beginner",
    subtitle: "Easy to Use, Built for Confidence",
    tag: "Forgiving sweet spot",
  },
  {
    value: "intermediate",
    title: "Intermediate",
    subtitle: "Balanced Power & Control",
    tag: "All-around growth",
  },
  {
    value: "advanced",
    title: "Advanced / Pro",
    subtitle: "Precision & Tour Performance",
    tag: "Raw spin & control",
  },
];

const PLAYSTYLE_OPTIONS: ReadonlyArray<{
  value: Playstyle;
  label: string;
}> = [
  { value: "power", label: "Power" },
  { value: "control", label: "Control" },
  { value: "all_court", label: "All-Court" },
];

function buildProductsHref(
  current: {
    q?: string;
    category?: string;
    sort?: string;
    inStock?: boolean;
    level?: SkillLevel;
    playstyle?: Playstyle;
  },
  overrides: {
    level?: SkillLevel | null;
    playstyle?: Playstyle | null;
  }
): string {
  const params = new URLSearchParams();
  if (current.q) params.set("q", current.q);
  if (current.category) params.set("category", current.category);
  if (current.sort && current.sort !== "newest") params.set("sort", current.sort);
  if (current.inStock) params.set("inStock", "true");

  const nextLevel =
    overrides.level === null ? undefined : (overrides.level ?? current.level);
  const nextPlaystyle =
    overrides.playstyle === null
      ? undefined
      : (overrides.playstyle ?? current.playstyle);

  if (nextLevel) params.set("level", nextLevel);
  if (nextPlaystyle) params.set("playstyle", nextPlaystyle);

  const qs = params.toString();
  return qs ? `/products?${qs}` : "/products";
}

export function PaddleDiscoveryFilters({
  activeLevel,
  activePlaystyle,
  skillLevelStock,
  currentQuery,
  currentCategory,
  currentSort,
  currentInStock,
}: {
  activeLevel?: SkillLevel;
  activePlaystyle?: Playstyle;
  skillLevelStock?: SkillLevelStockTotals;
  currentQuery?: string;
  currentCategory?: string;
  currentSort?: string;
  currentInStock?: boolean;
}) {
  const prefersReducedMotion = useReducedMotion();

  const current = {
    q: currentQuery,
    category: currentCategory,
    sort: currentSort,
    inStock: currentInStock,
    level: activeLevel,
    playstyle: activePlaystyle,
  };

  const hasPaddleFilters = Boolean(activeLevel || activePlaystyle);
  const clearHref = buildProductsHref(current, {
    level: null,
    playstyle: null,
  });

  return (
    <MotionConfig reducedMotion="user">
      <section className="space-y-5 rounded-lg border border-[#DCE2DC] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0E2439]">
              Pick Your Paddle by Skill Level
            </h2>
            <p className="text-xs text-[#5A6772]">
              Filter paddles matched to your court experience and playing style.
            </p>
          </div>
          {hasPaddleFilters ? (
            <Link
              href={clearHref}
              className="text-xs font-semibold text-[#1B5E3F] underline-offset-2 hover:underline"
            >
              Clear filters
            </Link>
          ) : null}
        </div>

        <motion.div
          initial={prefersReducedMotion ? false : "hidden"}
          whileInView="visible"
          viewport={{ once: true }}
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: prefersReducedMotion ? 0 : 0.06,
              },
            },
          }}
          className="grid gap-3 sm:grid-cols-3"
        >
          {SKILL_LEVEL_CARDS.map((card) => {
            const isActive = activeLevel === card.value;
            const totalStock = skillLevelStock?.[card.value] ?? 0;
            const inStock = totalStock > 0;
            const href = buildProductsHref(current, {
              level: isActive ? null : card.value,
            });

            return (
              <motion.div
                key={card.value}
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.25, ease: "easeOut" },
                  },
                }}
                whileHover={
                  prefersReducedMotion
                    ? undefined
                    : { y: -3, transition: { duration: 0.15 } }
                }
                whileTap={prefersReducedMotion ? undefined : { scale: 0.98 }}
              >
                <Link href={href} className="group block h-full">
                  <Card
                    className={
                      isActive
                        ? "h-full rounded-lg border-2 border-[#1B5E3F] bg-[#F7F8F5] shadow-none transition-colors"
                        : "h-full rounded-lg border border-[#DCE2DC] bg-white shadow-none transition-colors hover:border-[#1B5E3F]"
                    }
                  >
                    <CardContent className="flex h-full flex-col justify-between gap-2.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-[#0E2439]">
                          {card.title}
                        </span>
                        <Badge
                          variant={inStock ? "default" : "destructive"}
                          className={
                            inStock
                              ? isActive
                                ? "bg-[#C8E636] font-mono font-bold tabular-nums text-[#0E2439]"
                                : "border-[#1B5E3F]/25 bg-[#C8E636]/35 font-mono font-semibold tabular-nums text-[#1B5E3F]"
                              : "font-mono tabular-nums"
                          }
                        >
                          {inStock ? `${totalStock} in stock` : "Out of stock"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs text-[#5A6772]">{card.subtitle}</p>
                        <span className="shrink-0 text-[11px] font-medium text-[#1B5E3F]">
                          {isActive ? "Selected" : card.tag}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            );
          })}
        </motion.div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#DCE2DC] pt-4">
          <span className="mr-1 text-xs font-semibold text-[#0E2439]">
            Browse by Playstyle:
          </span>
          {PLAYSTYLE_OPTIONS.map((option) => {
            const isActive = activePlaystyle === option.value;
            const href = buildProductsHref(current, {
              playstyle: isActive ? null : option.value,
            });

            return (
              <motion.div
                key={option.value}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.97 }}
                className="inline-block"
              >
                <Link
                  href={href}
                  className={
                    isActive
                      ? "relative inline-flex items-center rounded-md px-3 py-1.5 text-xs font-semibold text-white transition-colors"
                      : "relative inline-flex items-center rounded-md border border-[#DCE2DC] bg-[#F7F8F5] px-3 py-1.5 text-xs font-semibold text-[#0E2439] transition-colors hover:border-[#1B5E3F]"
                  }
                >
                  {isActive ? (
                    <motion.span
                      layoutId="active-playstyle"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0 }
                          : { type: "spring", stiffness: 500, damping: 35 }
                      }
                      className="absolute inset-0 rounded-md bg-[#1B5E3F]"
                    />
                  ) : null}
                  <span className="relative z-10">{option.label}</span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>
    </MotionConfig>
  );
}
