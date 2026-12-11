"use server";

import { revalidatePath } from "next/cache";
import { sendTransactionalEmail } from "@/lib/email/resend";
import {
  buildGcashVerifiedEmail,
  buildOrderShippedEmail,
} from "@/lib/email/templates";
import { requireAdmin } from "@/lib/services/auth.service";
import {
  getAdminOrderById,
  rejectGcashOrderPayment,
  releaseExpiredGcashReservations,
  updateOrderStatus,
  verifyGcashOrderPayment,
} from "@/lib/services/order.service";
import { resolveSiteUrl } from "@/lib/services/payment.service";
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
    const before = await getAdminOrderById(orderId);
    const updated = await updateOrderStatus(orderId, parsed.data, admin.userId);

    const shouldSendShippedEmail =
      updated.order_status === "shipped" &&
      Boolean(updated.customer_email) &&
      (before?.order_status !== "shipped" ||
        (Boolean(updated.tracking_number) &&
          updated.tracking_number !== before?.tracking_number));

    if (shouldSendShippedEmail) {
      try {
        const email = buildOrderShippedEmail(updated, resolveSiteUrl());
        await sendTransactionalEmail({
          to: updated.customer_email,
          ...email,
        });
      } catch (emailErr) {
        console.warn("[email] Order shipped notification failed.", emailErr);
      }
    }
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

export async function verifyGcashOrderAction(
  orderId: string
): Promise<AdminOrderActionState> {
  const admin = await requireAdmin();

  try {
    await verifyGcashOrderPayment(orderId, admin.userId);
    try {
      const order = await getAdminOrderById(orderId);
      if (order?.customer_email) {
        const email = buildGcashVerifiedEmail(order, resolveSiteUrl());
        await sendTransactionalEmail({
          to: order.customer_email,
          ...email,
        });
      }
    } catch (emailErr) {
      console.warn("[email] GCash verified notification failed.", emailErr);
    }
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Failed to verify GCash payment.",
    };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  revalidatePath(`/account/orders/${orderId}`);

  return { successMessage: "GCash payment verified and order marked paid." };
}

export async function rejectGcashOrderAction(
  orderId: string
): Promise<AdminOrderActionState> {
  await requireAdmin();

  try {
    await rejectGcashOrderPayment(orderId);
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Failed to reject GCash payment.",
    };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  revalidatePath(`/account/orders/${orderId}`);

  return { successMessage: "GCash order rejected and reserved stock released." };
}

export async function releaseExpiredGcashAction(): Promise<AdminOrderActionState> {
  await requireAdmin();

  try {
    const { releasedCount, failedCount } =
      await releaseExpiredGcashReservations();

    revalidatePath("/admin/orders");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin");

    if (releasedCount === 0 && failedCount === 0) {
      return { successMessage: "No expired GCash reservations found." };
    }

    if (failedCount > 0) {
      return {
        error: `Released ${releasedCount} expired reservation(s), but ${failedCount} failed.`,
      };
    }

    return {
      successMessage: `Released ${releasedCount} expired GCash reservation(s) back into inventory.`,
    };
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Failed to release expired GCash reservations.",
    };
  }
}
