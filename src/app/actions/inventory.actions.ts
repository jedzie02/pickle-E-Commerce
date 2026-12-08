"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/services/auth.service";
import { adjustStock } from "@/lib/services/inventory.service";
import { stockAdjustmentSchema } from "@/lib/validators/inventory.validator";

export interface InventoryActionState {
  error?: string;
  successMessage?: string;
}

export async function adjustStockAction(
  _prevState: InventoryActionState,
  formData: FormData
): Promise<InventoryActionState> {
  const admin = await requireAdmin();

  const parsed = stockAdjustmentSchema.safeParse({
    variantId: formData.get("variantId"),
    delta: formData.get("delta"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid stock adjustment.",
    };
  }

  try {
    const updated = await adjustStock(parsed.data, admin.userId);
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${updated.product_id}`);
    revalidatePath("/products");
    return {
      successMessage: `Stock updated for ${updated.sku}. Physical stock is now ${updated.stock_quantity}.`,
    };
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to adjust stock.",
    };
  }
}
