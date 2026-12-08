"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/services/auth.service";
import { updateOrderStatus } from "@/lib/services/order.service";
import { updateOrderStatusSchema } from "@/lib/validators/order.validator";

export interface AdminOrderActionState {
  error?: string;
  successMessage?: string;
}

export async function updateAdminOrderAction(
  orderId: string,
  _prevState: AdminOrderActionState,
  formData: FormData
): Promise<AdminOrderActionState> {
  const admin = await requireAdmin();

  const parsed = updateOrderStatusSchema.safeParse({
    orderStatus: formData.get("orderStatus"),
    shippingCourier: formData.get("shippingCourier") ?? "",
    trackingNumber: formData.get("trackingNumber") ?? "",
    restockOnCancel: formData.get("restockOnCancel") === "on",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid order update.",
    };
  }

  try {
    await updateOrderStatus(orderId, parsed.data, admin.userId);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Failed to update order.",
    };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  revalidatePath(`/account/orders/${orderId}`);

  return { successMessage: "Order status and shipping updated." };
}
