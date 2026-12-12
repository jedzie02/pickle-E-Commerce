import { BRAND } from "@/lib/brand";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/services/auth.service";
import {
  toStoreSettingsUpdatePayload,
  type StoreSettingsInput,
} from "@/lib/validators/settings.validator";
import type { StoreSettings } from "@/types/domain.types";

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  id: "default",
  gcash_enabled: true,
  gcash_account_name: BRAND.name,
  gcash_account_number: null,
  gcash_qr_url: null,
  metro_manila_shipping_centavos: 15000,
  luzon_shipping_centavos: 20000,
  visayas_shipping_centavos: 30000,
  mindanao_shipping_centavos: 35000,
  provincial_shipping_centavos: 25000,
  free_shipping_threshold_centavos: 500000,
  updated_at: new Date(0).toISOString(),
};

export async function getStoreSettings(): Promise<StoreSettings> {
  try {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("store_settings")
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    if (error || !data) {
      return DEFAULT_STORE_SETTINGS;
    }

    return {
      id: "default",
      gcash_enabled: data.gcash_enabled,
      gcash_account_name: data.gcash_account_name,
      gcash_account_number: data.gcash_account_number,
      gcash_qr_url: data.gcash_qr_url,
      metro_manila_shipping_centavos: data.metro_manila_shipping_centavos,
      luzon_shipping_centavos:
        data.luzon_shipping_centavos ??
        DEFAULT_STORE_SETTINGS.luzon_shipping_centavos,
      visayas_shipping_centavos:
        data.visayas_shipping_centavos ??
        DEFAULT_STORE_SETTINGS.visayas_shipping_centavos,
      mindanao_shipping_centavos:
        data.mindanao_shipping_centavos ??
        DEFAULT_STORE_SETTINGS.mindanao_shipping_centavos,
      provincial_shipping_centavos: data.provincial_shipping_centavos,
      free_shipping_threshold_centavos: data.free_shipping_threshold_centavos,
      updated_at: data.updated_at,
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function updateStoreSettings(
  input: StoreSettingsInput,
  qrUrl?: string | null
): Promise<StoreSettings> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();
  const payload = toStoreSettingsUpdatePayload(input, qrUrl);

  const { data, error } = await supabase
    .from("store_settings")
    .upsert(payload, { onConflict: "id" })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to save store settings.");
  }

  return {
    id: "default",
    gcash_enabled: data.gcash_enabled,
    gcash_account_name: data.gcash_account_name,
    gcash_account_number: data.gcash_account_number,
    gcash_qr_url: data.gcash_qr_url,
    metro_manila_shipping_centavos: data.metro_manila_shipping_centavos,
    luzon_shipping_centavos:
      data.luzon_shipping_centavos ??
      DEFAULT_STORE_SETTINGS.luzon_shipping_centavos,
    visayas_shipping_centavos:
      data.visayas_shipping_centavos ??
      DEFAULT_STORE_SETTINGS.visayas_shipping_centavos,
    mindanao_shipping_centavos:
      data.mindanao_shipping_centavos ??
      DEFAULT_STORE_SETTINGS.mindanao_shipping_centavos,
    provincial_shipping_centavos: data.provincial_shipping_centavos,
    free_shipping_threshold_centavos: data.free_shipping_threshold_centavos,
    updated_at: data.updated_at,
  };
}
