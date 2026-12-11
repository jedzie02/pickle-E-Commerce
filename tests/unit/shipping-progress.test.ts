import { describe, expect, it } from "vitest";
import {
  FREE_METRO_MANILA_SHIPPING_CENTAVOS,
  getFreeShippingProgress,
} from "@/lib/utils/shipping-progress";

describe("getFreeShippingProgress (₱5,000 Metro Manila threshold)", () => {
  it("computes remaining centavos and progress percent below ₱5,000", () => {
    const res = getFreeShippingProgress(350000); // ₱3,500.00
    expect(res).toEqual({
      thresholdCentavos: FREE_METRO_MANILA_SHIPPING_CENTAVOS,
      remainingCentavos: 150000, // ₱1,500.00
      progressPercent: 70,
      unlocked: false,
    });
  });

  it("unlocks free shipping at exact ₱5,000 (500000 centavos)", () => {
    const res = getFreeShippingProgress(500000);
    expect(res).toEqual({
      thresholdCentavos: 500000,
      remainingCentavos: 0,
      progressPercent: 100,
      unlocked: true,
    });
  });

  it("caps progress at 100% and remaining at 0 above ₱5,000", () => {
    const res = getFreeShippingProgress(849000); // ₱8,490.00
    expect(res).toEqual({
      thresholdCentavos: 500000,
      remainingCentavos: 0,
      progressPercent: 100,
      unlocked: true,
    });
  });
});
