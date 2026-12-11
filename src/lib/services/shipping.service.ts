import { createServerSupabaseClient } from "@/lib/supabase/server";
import { resolveShippingZone } from "@/lib/utils/philippine-provinces";
import type {
  ShippingAddress,
  ShippingAddressInput,
} from "@/types/domain.types";

const FREE_SHIPPING_THRESHOLD_CENTAVOS = 300000; // ₱3,000.00
const METRO_MANILA_FEE_CENTAVOS = 15000; // ₱150.00
const LUZON_FEE_CENTAVOS = 20000; // ₱200.00
const VISAYAS_FEE_CENTAVOS = 30000; // ₱300.00
const MINDANAO_REMOTE_FEE_CENTAVOS = 35000; // ₱350.00

export interface ShippingRateConfig {
  metroManilaCentavos?: number;
  luzonCentavos?: number;
  visayasCentavos?: number;
  mindanaoRemoteCentavos?: number;
  freeThresholdCentavos?: number;
}

/**
 * Authoritative server-side Philippine shipping fee calculation.
 * Never trust shipping fees sent by the browser.
 */
export function calculateShippingFeeCentavos(
  province: string,
  subtotalCentavos: number,
  rates?: ShippingRateConfig
): number {
  const freeThreshold =
    rates?.freeThresholdCentavos ?? FREE_SHIPPING_THRESHOLD_CENTAVOS;
  const metroManilaFee =
    rates?.metroManilaCentavos ?? METRO_MANILA_FEE_CENTAVOS;
  const luzonFee = rates?.luzonCentavos ?? LUZON_FEE_CENTAVOS;
  const visayasFee = rates?.visayasCentavos ?? VISAYAS_FEE_CENTAVOS;
  const mindanaoRemoteFee =
    rates?.mindanaoRemoteCentavos ?? MINDANAO_REMOTE_FEE_CENTAVOS;

  const zone = resolveShippingZone(province);

  if (
    zone === "metro_manila" &&
    (freeThreshold === 0 || subtotalCentavos >= freeThreshold)
  ) {
    return 0;
  }

  switch (zone) {
    case "metro_manila":
      return metroManilaFee;
    case "luzon":
      return luzonFee;
    case "visayas":
      return visayasFee;
    case "mindanao_remote":
      return mindanaoRemoteFee;
  }
}

export async function listSavedAddresses(
  userId: string
): Promise<ShippingAddress[]> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("shipping_addresses")
    .select("*")
    .eq("user_id", userId)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load shipping addresses: ${error.message}`);
  }
  return data ?? [];
}

export async function saveShippingAddress(
  userId: string,
  input: ShippingAddressInput
): Promise<ShippingAddress> {
  const supabase = await createServerSupabaseClient();

  if (input.isDefault) {
    await supabase
      .from("shipping_addresses")
      .update({ is_default: false })
      .eq("user_id", userId);
  }

  const { data, error } = await supabase
    .from("shipping_addresses")
    .insert({
      user_id: userId,
      recipient_name: input.recipientName,
      phone: input.phone,
      street_line1: input.streetLine1,
      street_line2: input.streetLine2 ? input.streetLine2 : null,
      barangay: input.barangay,
      city: input.city,
      province: input.province,
      postal_code: input.postalCode,
      is_default: Boolean(input.isDefault),
    })
    .select("*")
    .single();

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to save shipping address.");
  }

  return data;
}
