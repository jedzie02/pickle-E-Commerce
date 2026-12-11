import { z } from "zod";
import { pesosToCentavos } from "@/lib/utils/currency";

export const storeSettingsInputSchema = z.object({
  gcashEnabled: z.boolean().default(true),
  gcashAccountName: z
    .string()
    .trim()
    .max(100, "Account name must be 100 characters or fewer.")
    .optional()
    .or(z.literal("")),
  gcashAccountNumber: z
    .string()
    .trim()
    .max(40, "Account number must be 40 characters or fewer.")
    .optional()
    .or(z.literal("")),
  metroManilaShippingPesos: z.coerce
    .number()
    .finite("Metro Manila shipping must be a valid number.")
    .min(0, "Shipping fee cannot be negative.")
    .max(100000, "Shipping fee exceeds maximum allowed value."),
  provincialShippingPesos: z.coerce
    .number()
    .finite("Provincial shipping must be a valid number.")
    .min(0, "Shipping fee cannot be negative.")
    .max(100000, "Shipping fee exceeds maximum allowed value."),
  freeShippingThresholdPesos: z.coerce
    .number()
    .finite("Free shipping threshold must be a valid number.")
    .min(0, "Threshold cannot be negative.")
    .max(1000000, "Threshold exceeds maximum allowed value."),
});

export type StoreSettingsInput = z.infer<typeof storeSettingsInputSchema>;

export function toStoreSettingsUpdatePayload(
  input: StoreSettingsInput,
  qrUrl?: string | null
) {
  return {
    id: "default" as const,
    gcash_enabled: input.gcashEnabled,
    gcash_account_name: input.gcashAccountName?.trim() || null,
    gcash_account_number: input.gcashAccountNumber?.trim() || null,
    ...(qrUrl !== undefined ? { gcash_qr_url: qrUrl } : {}),
    metro_manila_shipping_centavos: pesosToCentavos(
      input.metroManilaShippingPesos
    ),
    provincial_shipping_centavos: pesosToCentavos(
      input.provincialShippingPesos
    ),
    free_shipping_threshold_centavos: pesosToCentavos(
      input.freeShippingThresholdPesos
    ),
  };
}
