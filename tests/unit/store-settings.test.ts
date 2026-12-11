import { describe, expect, it } from "vitest";
import { calculateShippingFeeCentavos } from "@/lib/services/shipping.service";
import { getFreeShippingProgress } from "@/lib/utils/shipping-progress";
import {
  storeSettingsInputSchema,
  toStoreSettingsUpdatePayload,
} from "@/lib/validators/settings.validator";

describe("store_settings validation & centavo conversion", () => {
  it("converts PHP shipping inputs to integer centavos and normalizes optional GCash fields", () => {
    const parsed = storeSettingsInputSchema.parse({
      gcashEnabled: false,
      gcashAccountName: "  CourtLab PH  ",
      gcashAccountNumber: "0965 913 8302",
      metroManilaShippingPesos: 175.5,
      luzonShippingPesos: 225.5,
      visayasShippingPesos: 310,
      mindanaoShippingPesos: 365,
      freeShippingThresholdPesos: 6500,
    });

    const payload = toStoreSettingsUpdatePayload(
      parsed,
      "https://example.com/store-assets/gcash-qr/qr.png"
    );

    expect(payload).toEqual({
      id: "default",
      gcash_enabled: false,
      gcash_account_name: "CourtLab PH",
      gcash_account_number: "0965 913 8302",
      gcash_qr_url: "https://example.com/store-assets/gcash-qr/qr.png",
      metro_manila_shipping_centavos: 17550,
      luzon_shipping_centavos: 22550,
      visayas_shipping_centavos: 31000,
      mindanao_shipping_centavos: 36500,
      free_shipping_threshold_centavos: 650000,
    });
  });

  it("rejects negative shipping fees or thresholds", () => {
    expect(
      storeSettingsInputSchema.safeParse({
        gcashEnabled: true,
        metroManilaShippingPesos: -10,
        luzonShippingPesos: 200,
        visayasShippingPesos: 300,
        mindanaoShippingPesos: 350,
        freeShippingThresholdPesos: 5000,
      }).success
    ).toBe(false);

    expect(
      storeSettingsInputSchema.safeParse({
        gcashEnabled: true,
        metroManilaShippingPesos: 150,
        luzonShippingPesos: 200,
        visayasShippingPesos: -5,
        mindanaoShippingPesos: 350,
        freeShippingThresholdPesos: 5000,
      }).success
    ).toBe(false);
  });

  it("applies dynamic store_settings shipping rates and Metro Manila-only free shipping", () => {
    const rates = {
      metroManilaCentavos: 18000,
      luzonCentavos: 22000,
      visayasCentavos: 32000,
      mindanaoRemoteCentavos: 38000,
      freeThresholdCentavos: 600000,
    };

    expect(calculateShippingFeeCentavos("Metro Manila", 450000, rates)).toBe(
      18000
    );
    expect(calculateShippingFeeCentavos("Metro Manila", 600000, rates)).toBe(0);
    expect(calculateShippingFeeCentavos("Laguna", 600000, rates)).toBe(22000);
    expect(calculateShippingFeeCentavos("Cebu", 600000, rates)).toBe(32000);
    expect(calculateShippingFeeCentavos("Davao del Sur", 600000, rates)).toBe(
      38000
    );

    const progress = getFreeShippingProgress(300000, 600000);
    expect(progress).toEqual({
      thresholdCentavos: 600000,
      remainingCentavos: 300000,
      progressPercent: 50,
      unlocked: false,
    });
  });
});
