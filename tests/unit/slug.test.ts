import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/utils/slug";

describe("slugify", () => {
  it("converts product names into URL-safe lowercase slugs", () => {
    expect(slugify("Joola Perseus 16mm Carbon Paddle")).toBe(
      "joola-perseus-16mm-carbon-paddle"
    );
  });

  it("strips special characters and collapses extra spaces or hyphens", () => {
    expect(slugify("  Pro Grip (4 1/4\") -- Black!  ")).toBe(
      "pro-grip-4-1-4-black"
    );
  });
});
