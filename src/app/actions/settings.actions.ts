"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/services/auth.service";
import { updateStoreSettings } from "@/lib/services/settings.service";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { storeSettingsInputSchema } from "@/lib/validators/settings.validator";

export interface StoreSettingsActionState {
  error?: string;
  successMessage?: string;
  qrUrl?: string | null;
}

const ALLOWED_QR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_QR_BYTES = 5 * 1024 * 1024;

export async function updateStoreSettingsAction(
  _prevState: StoreSettingsActionState,
  formData: FormData
): Promise<StoreSettingsActionState> {
  await requireAdmin();

  const parsed = storeSettingsInputSchema.safeParse({
    gcashEnabled: formData.get("gcashEnabled") === "on",
    gcashAccountName: formData.get("gcashAccountName") ?? "",
    gcashAccountNumber: formData.get("gcashAccountNumber") ?? "",
    metroManilaShippingPesos: formData.get("metroManilaShippingPesos"),
    luzonShippingPesos: formData.get("luzonShippingPesos"),
    visayasShippingPesos: formData.get("visayasShippingPesos"),
    mindanaoShippingPesos: formData.get("mindanaoShippingPesos"),
    freeShippingThresholdPesos: formData.get("freeShippingThresholdPesos"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid store settings.",
    };
  }

  let nextQrUrl: string | undefined;
  const qrFile = formData.get("gcashQrFile");

  if (qrFile instanceof File && qrFile.size > 0) {
    if (!ALLOWED_QR_TYPES.has(qrFile.type)) {
      return { error: "QR image must be PNG, JPEG, or WebP." };
    }
    if (qrFile.size > MAX_QR_BYTES) {
      return { error: "QR image must be 5 MB or smaller." };
    }

    const ext = qrFile.type.split("/")[1] || "png";
    const storagePath = `gcash-qr/${crypto.randomUUID()}.${ext}`;
    const supabase = await createServerSupabaseClient();

    const { error: uploadErr } = await supabase.storage
      .from("store-assets")
      .upload(storagePath, qrFile, {
        contentType: qrFile.type,
        upsert: true,
      });

    if (uploadErr) {
      return { error: `QR upload failed: ${uploadErr.message}` };
    }

    const { data: urlData } = supabase.storage
      .from("store-assets")
      .getPublicUrl(storagePath);
    nextQrUrl = urlData.publicUrl;
  }

  try {
    const saved = await updateStoreSettings(parsed.data, nextQrUrl);
    revalidatePath("/admin/settings");
    revalidatePath("/checkout");
    revalidatePath("/");
    revalidatePath("/cart");

    return {
      successMessage: "Store settings saved.",
      qrUrl: saved.gcash_qr_url,
    };
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Failed to save store settings.",
    };
  }
}
