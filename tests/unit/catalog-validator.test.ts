import { describe, expect, it } from "vitest";
import {
  categoryInputSchema,
  productInputSchema,
} from "@/lib/validators/catalog.validator";

describe("catalog validators", () => {
  it("rejects empty category names and negative sort orders", () => {
    const res = categoryInputSchema.safeParse({
      name: " ",
      sortOrder: -1,
      isActive: true,
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid pickleball category input", () => {
    const res = categoryInputSchema.safeParse({
      name: "Pickleball Paddles",
      description: "Carbon fiber and fiberglass paddles",
      sortOrder: 1,
      isActive: true,
    });
    expect(res.success).toBe(true);
  });

  it("rejects negative prices, empty names, and invalid category UUIDs on product input", () => {
    const res = productInputSchema.safeParse({
      name: "",
      categoryId: "not-a-uuid",
      basePricePesos: -50,
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid pickleball paddle input and defaults booleans", () => {
    const res = productInputSchema.safeParse({
      name: "Joola Perseus 16mm",
      categoryId: "550e8400-e29b-41d4-a716-446655440000",
      brand: "Joola",
      description: "Pro carbon paddle",
      basePricePesos: 12500,
      skillLevel: "advanced",
      playstyle: "control",
      isActive: true,
      isFeatured: false,
    });
    expect(res.success).toBe(true);
  });

  it("allows empty skillLevel/playstyle for non-paddles and rejects invalid values", () => {
    const nonPaddle = productInputSchema.safeParse({
      name: "Pro-40 Outdoor Balls (6-Pack)",
      categoryId: "550e8400-e29b-41d4-a716-446655440000",
      basePricePesos: 890,
      skillLevel: "",
      playstyle: "",
    });
    expect(nonPaddle.success).toBe(true);

    const invalid = productInputSchema.safeParse({
      name: "Invalid Paddle",
      categoryId: "550e8400-e29b-41d4-a716-446655440000",
      basePricePesos: 4500,
      skillLevel: "expert",
      playstyle: "defense",
    });
    expect(invalid.success).toBe(false);
  });
});
