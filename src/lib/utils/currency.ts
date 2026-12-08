/**
 * Formats integer PHP centavos into a localized currency string (e.g. 450050 -> "₱4,500.50").
 * Using integer centavos avoids JavaScript floating-point precision drift (e.g. 0.1 + 0.2 !== 0.3).
 */
export function formatPhp(centavos: number): string {
  if (!Number.isInteger(centavos)) {
    throw new Error("formatPhp requires an integer centavo amount");
  }

  const pesos = centavos / 100;
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(pesos);
}

/**
 * Converts a non-negative peso amount (e.g. 1499.99) into integer centavos (149999).
 */
export function pesosToCentavos(pesos: number): number {
  if (!Number.isFinite(pesos) || pesos < 0) {
    throw new Error("pesosToCentavos requires a finite non-negative number");
  }

  return Math.round(pesos * 100);
}
