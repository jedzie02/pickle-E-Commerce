export const FREE_METRO_MANILA_SHIPPING_CENTAVOS = 500000;

export interface FreeShippingProgress {
  thresholdCentavos: number;
  remainingCentavos: number;
  progressPercent: number;
  unlocked: boolean;
}

export function getFreeShippingProgress(
  subtotalCentavos: number,
  thresholdCentavos: number = FREE_METRO_MANILA_SHIPPING_CENTAVOS
): FreeShippingProgress {
  const safeThreshold = Number.isFinite(thresholdCentavos)
    ? Math.max(0, Math.floor(thresholdCentavos))
    : FREE_METRO_MANILA_SHIPPING_CENTAVOS;
  const safeSubtotal = Number.isFinite(subtotalCentavos)
    ? Math.max(0, Math.floor(subtotalCentavos))
    : 0;
  const unlocked = safeThreshold === 0 || safeSubtotal >= safeThreshold;
  const remainingCentavos = unlocked ? 0 : safeThreshold - safeSubtotal;
  const progressPercent = unlocked
    ? 100
    : Math.min(100, Math.round((safeSubtotal / safeThreshold) * 100));

  return {
    thresholdCentavos: safeThreshold,
    remainingCentavos,
    progressPercent,
    unlocked,
  };
}
