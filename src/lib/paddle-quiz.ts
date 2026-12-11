import type { Playstyle, SkillLevel } from "@/types/domain.types";

export interface QuizVariantCandidate {
  id: string;
  sku: string;
  title: string;
  priceCentavos: number;
  availableStock: number;
  gripSize: string | null;
}

export interface QuizPaddleCandidate {
  id: string;
  name: string;
  slug: string;
  brand: string | null;
  categoryName: string;
  skillLevel: SkillLevel | null;
  playstyle: Playstyle | null;
  primaryImageUrl: string | null;
  variants: QuizVariantCandidate[];
}

export interface PaddleQuizInput {
  skillLevel: SkillLevel;
  playstyle: Playstyle;
  gripSize: string | "any";
}

export interface PaddleQuizRecommendation {
  paddle: QuizPaddleCandidate;
  variant: QuizVariantCandidate;
  isClosestMatch: boolean;
  matchReasons: string[];
}

export function extractAvailableGripSizes(
  paddles: ReadonlyArray<QuizPaddleCandidate>
): string[] {
  const sizes = new Set<string>();
  for (const paddle of paddles) {
    for (const v of paddle.variants) {
      if (v.availableStock > 0 && v.gripSize?.trim()) {
        sizes.add(v.gripSize.trim());
      }
    }
  }
  if (sizes.size === 0) {
    for (const paddle of paddles) {
      for (const v of paddle.variants) {
        if (v.gripSize?.trim()) {
          sizes.add(v.gripSize.trim());
        }
      }
    }
  }
  return Array.from(sizes).sort((a, b) => a.localeCompare(b));
}

function pickBestVariant(
  variants: ReadonlyArray<QuizVariantCandidate>,
  preferredGrip: string | "any"
): { variant: QuizVariantCandidate | null; matchedGrip: boolean } {
  const inStock = variants.filter((v) => v.availableStock > 0);
  if (inStock.length === 0) {
    return { variant: null, matchedGrip: false };
  }

  if (preferredGrip !== "any") {
    const gripMatch = inStock.find(
      (v) => v.gripSize?.trim().toLowerCase() === preferredGrip.trim().toLowerCase()
    );
    if (gripMatch) {
      return { variant: gripMatch, matchedGrip: true };
    }
  }

  const highestStock = [...inStock].sort(
    (a, b) => b.availableStock - a.availableStock
  )[0];
  return { variant: highestStock ?? null, matchedGrip: false };
}

export function recommendPaddle(
  paddles: ReadonlyArray<QuizPaddleCandidate>,
  input: PaddleQuizInput
): PaddleQuizRecommendation | null {
  let best: {
    paddle: QuizPaddleCandidate;
    variant: QuizVariantCandidate;
    score: number;
    exactSkill: boolean;
    exactPlaystyle: boolean;
    matchedGrip: boolean;
    totalStock: number;
  } | null = null;

  for (const paddle of paddles) {
    const { variant, matchedGrip } = pickBestVariant(
      paddle.variants,
      input.gripSize
    );
    if (!variant) continue;

    const exactSkill = paddle.skillLevel === input.skillLevel;
    const exactPlaystyle = paddle.playstyle === input.playstyle;
    const gripSatisfied = input.gripSize === "any" || matchedGrip;

    let score = 0;
    if (exactSkill) score += 100;
    if (exactPlaystyle) score += 50;
    if (matchedGrip) score += 25;

    const totalStock = paddle.variants.reduce(
      (sum, v) => sum + Math.max(0, v.availableStock),
      0
    );

    const candidate = {
      paddle,
      variant,
      score,
      exactSkill,
      exactPlaystyle,
      matchedGrip: gripSatisfied,
      totalStock,
    };

    if (
      !best ||
      candidate.score > best.score ||
      (candidate.score === best.score && candidate.totalStock > best.totalStock)
    ) {
      best = candidate;
    }
  }

  if (!best) return null;

  const isExact =
    best.exactSkill && best.exactPlaystyle && best.matchedGrip;

  const matchReasons: string[] = [];
  if (best.exactSkill) matchReasons.push(`Matches ${input.skillLevel} level`);
  if (best.exactPlaystyle) {
    matchReasons.push(
      `${input.playstyle === "all_court" ? "All-Court" : input.playstyle} playstyle`
    );
  }
  if (input.gripSize !== "any" && best.variant.gripSize === input.gripSize) {
    matchReasons.push(`${input.gripSize} grip in stock`);
  }

  return {
    paddle: best.paddle,
    variant: best.variant,
    isClosestMatch: !isExact,
    matchReasons,
  };
}
