import { describe, expect, it } from "vitest";
import {
  extractAvailableGripSizes,
  recommendPaddle,
  type QuizPaddleCandidate,
} from "@/lib/paddle-quiz";

const SAMPLE_PADDLES: QuizPaddleCandidate[] = [
  {
    id: "p1",
    name: "Aero Carbon 16mm",
    slug: "aero-carbon-16mm",
    brand: "Dink & Smash",
    categoryName: "Pickleball Paddles",
    skillLevel: "advanced",
    playstyle: "control",
    primaryImageUrl: null,
    variants: [
      {
        id: "v1-oos",
        sku: "AERO-412",
        title: '4.125" Thin',
        priceCentavos: 649000,
        availableStock: 0,
        gripSize: '4.125"',
      },
      {
        id: "v1-ok",
        sku: "AERO-425",
        title: '4.25" Standard',
        priceCentavos: 649000,
        availableStock: 6,
        gripSize: '4.25"',
      },
    ],
  },
  {
    id: "p2",
    name: "Starter Rally 14mm",
    slug: "starter-rally-14mm",
    brand: "Dink & Smash",
    categoryName: "Pickleball Paddles",
    skillLevel: "beginner",
    playstyle: "all_court",
    primaryImageUrl: null,
    variants: [
      {
        id: "v2-ok",
        sku: "START-425",
        title: '4.25" Standard',
        priceCentavos: 320000,
        availableStock: 10,
        gripSize: '4.25"',
      },
    ],
  },
  {
    id: "p3",
    name: "Power Smash 13mm",
    slug: "power-smash-13mm",
    brand: "Dink & Smash",
    categoryName: "Pickleball Paddles",
    skillLevel: "intermediate",
    playstyle: "power",
    primaryImageUrl: null,
    variants: [
      {
        id: "v3-oos",
        sku: "PWR-425",
        title: '4.25" Standard',
        priceCentavos: 499000,
        availableStock: 0,
        gripSize: '4.25"',
      },
    ],
  },
];

describe("paddle-quiz matching", () => {
  it("extracts available grip sizes from in-stock variants", () => {
    expect(extractAvailableGripSizes(SAMPLE_PADDLES)).toEqual(['4.25"']);
  });

  it("matches exact skill_level, playstyle, and in-stock grip_size", () => {
    const rec = recommendPaddle(SAMPLE_PADDLES, {
      skillLevel: "advanced",
      playstyle: "control",
      gripSize: '4.25"',
    });

    expect(rec?.paddle.id).toBe("p1");
    expect(rec?.variant.id).toBe("v1-ok");
    expect(rec?.isClosestMatch).toBe(false);
  });

  it("skips out-of-stock variants and falls back to closest in-stock match", () => {
    // Intermediate + Power (p3) is out of stock, so it should skip p3
    // and return an in-stock closest match with isClosestMatch = true.
    const rec = recommendPaddle(SAMPLE_PADDLES, {
      skillLevel: "intermediate",
      playstyle: "power",
      gripSize: '4.125"',
    });

    expect(rec).not.toBeNull();
    expect(rec?.variant.availableStock).toBeGreaterThan(0);
    expect(rec?.paddle.id).not.toBe("p3");
    expect(rec?.isClosestMatch).toBe(true);
  });
});
