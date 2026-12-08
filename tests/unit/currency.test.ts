import { describe, expect, it } from "vitest";
import { formatPhp, pesosToCentavos } from "@/lib/utils/currency";

describe("currency utilities", () => {
  it("formats integer centavos into Philippine Peso strings", () => {
    expect(formatPhp(450050)).toBe("₱4,500.50");
    expect(formatPhp(0)).toBe("₱0.00");
    expect(formatPhp(9900)).toBe("₱99.00");
  });

  it("throws when formatting non-integer centavos", () => {
    expect(() => formatPhp(12.5)).toThrow();
  });

  it("converts pesos to integer centavos without floating-point drift", () => {
    expect(pesosToCentavos(1499.99)).toBe(149999);
    expect(pesosToCentavos(0)).toBe(0);
  });

  it("throws when pesos is negative or non-finite", () => {
    expect(() => pesosToCentavos(-10)).toThrow();
    expect(() => pesosToCentavos(Number.NaN)).toThrow();
  });
});
