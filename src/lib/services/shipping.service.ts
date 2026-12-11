import { createServerSupabaseClient } from "@/lib/supabase/server";
export {
  calculateShippingFeeCentavos,
  type ShippingRateConfig,
} from "@/lib/utils/philippine-provinces";
import type {
  ShippingAddress,
  ShippingAddressInput,
} from "@/types/domain.types";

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
