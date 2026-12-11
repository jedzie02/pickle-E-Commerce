"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getCurrentUserWithProfile,
  requireCustomer,
} from "@/lib/services/auth.service";
import {
  cancelUnpaidCustomerOrder,
  cancelUnpaidGuestOrder,
  createPendingOrder,
  findGuestOrderByNumberAndEmail,
  getGuestOrderByToken,
  submitGcashPaymentProof,
} from "@/lib/services/order.service";
import { createCheckoutSession } from "@/lib/services/payment.service";
import { saveShippingAddress } from "@/lib/services/shipping.service";
import {
  checkoutSubmitSchema,
  gcashSubmissionSchema,
  trackOrderLookupSchema,
  type CheckoutSubmitInput,
} from "@/lib/validators/checkout.validator";

export interface PlaceOrderResult {
  error?: string;
  orderId?: string;
  orderNumber?: string;
  checkoutUrl?: string;
  redirectTo?: string;
}

export interface GcashSubmitState {
  error?: string;
  successMessage?: string;
}

export interface TrackOrderLookupState {
  error?: string;
}

export async function placeOrderAction(
  payload: CheckoutSubmitInput
): Promise<PlaceOrderResult> {
  const parsed = checkoutSubmitSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Please check your shipping information and cart items.",
    };
  }

  const current = await getCurrentUserWithProfile();
  const userId = current?.userId ?? null;
  const email = current?.email ?? parsed.data.guestEmail?.trim().toLowerCase() ?? "";

  if (!userId && !email) {
    return {
      error: "Please enter a valid email address for order confirmation.",
    };
  }

  let createdOrderId: string | null = null;

  try {
    if (userId && parsed.data.saveAddress) {
      await saveShippingAddress(userId, parsed.data.shippingAddress);
    }

    const order = await createPendingOrder(userId, {
      items: parsed.data.items,
      shippingAddress: parsed.data.shippingAddress,
      customerNotes: parsed.data.customerNotes,
      paymentMethod: parsed.data.paymentMethod,
      guestEmail: userId ? undefined : email,
    });
    createdOrderId = order.id;

    if (parsed.data.paymentMethod === "gcash_qr") {
      revalidatePath("/account/orders");
      revalidatePath("/admin/orders");
      revalidatePath("/admin/inventory");

      const tokenQuery = order.guest_access_token
        ? `?token=${encodeURIComponent(order.guest_access_token)}`
        : "";

      return {
        orderId: order.id,
        orderNumber: order.order_number,
        redirectTo: `/checkout/gcash/${order.id}${tokenQuery}`,
      };
    }

    const session = await createCheckoutSession(order, email);

    revalidatePath("/account/orders");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/inventory");

    return {
      orderId: order.id,
      orderNumber: order.order_number,
      checkoutUrl: session.checkoutUrl,
    };
  } catch (err) {
    // Release stock reservation immediately if Stripe Checkout Session creation failed
    if (createdOrderId) {
      try {
        const adminSupabase = createAdminSupabaseClient();
        await adminSupabase.rpc("release_order_reservation", {
          p_order_id: createdOrderId,
          p_new_payment_status: "failed",
          p_reason: "Stripe Checkout Session creation failed",
        });
      } catch {
        // Fallback expiry sweep in Phase 10/13 also protects reserved stock
      }
    }

    return {
      error:
        err instanceof Error ? err.message : "Unable to start payment session.",
    };
  }
}

export async function cancelPendingOrderAction(formData: FormData): Promise<void> {
  const orderId = String(formData.get("orderId") ?? "").trim();
  const guestToken = String(formData.get("token") ?? "").trim();

  if (orderId) {
    try {
      if (guestToken) {
        await cancelUnpaidGuestOrder(orderId, guestToken);
      } else {
        const customer = await requireCustomer();
        await cancelUnpaidCustomerOrder(customer.userId, orderId);
      }
      revalidatePath("/account/orders");
      revalidatePath("/admin/orders");
      revalidatePath("/admin/inventory");
      revalidatePath("/cart");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to cancel this order reservation.";
      const tokenQuery = guestToken
        ? `&token=${encodeURIComponent(guestToken)}`
        : "";
      redirect(
        `/checkout/cancel?orderId=${encodeURIComponent(orderId)}${tokenQuery}&error=${encodeURIComponent(message)}`
      );
    }
  }

  redirect("/cart");
}

const ALLOWED_RECEIPT_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

export async function submitGcashPaymentAction(
  _prevState: GcashSubmitState,
  formData: FormData
): Promise<GcashSubmitState> {
  const parsed = gcashSubmissionSchema.safeParse({
    orderId: formData.get("orderId"),
    referenceNumber: formData.get("referenceNumber"),
    guestToken: formData.get("guestToken") ?? "",
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid GCash reference number.",
    };
  }

  const cleanGuestToken = parsed.data.guestToken?.trim() || "";
  let customerId: string | null = null;

  if (!cleanGuestToken) {
    try {
      const customer = await requireCustomer();
      customerId = customer.userId;
    } catch (err) {
      return {
        error:
          err instanceof Error
            ? err.message
            : "Please sign in or use your order link to submit payment.",
      };
    }
  } else {
    const guestOrder = await getGuestOrderByToken(
      parsed.data.orderId,
      cleanGuestToken
    );
    if (!guestOrder) {
      return {
        error: "Order not found or invalid tracking link.",
      };
    }
  }

  let receiptUrl: string | null = null;
  const receiptFile = formData.get("receipt");

  if (receiptFile instanceof File && receiptFile.size > 0) {
    if (!ALLOWED_RECEIPT_TYPES.has(receiptFile.type)) {
      return { error: "Receipt must be a JPEG, PNG, or WebP image." };
    }
    if (receiptFile.size > MAX_RECEIPT_BYTES) {
      return { error: "Receipt image must be 5 MB or smaller." };
    }

    const ext = receiptFile.type.split("/")[1] || "jpg";
    const storagePath = customerId
      ? `${customerId}/${parsed.data.orderId}-${crypto.randomUUID()}.${ext}`
      : `guests/${parsed.data.orderId}/${crypto.randomUUID()}.${ext}`;
    const storageClient = customerId
      ? await createServerSupabaseClient()
      : createAdminSupabaseClient();

    const { error: uploadErr } = await storageClient.storage
      .from("payment-receipts")
      .upload(storagePath, receiptFile, {
        contentType: receiptFile.type,
        upsert: false,
      });

    if (uploadErr) {
      return { error: `Receipt upload failed: ${uploadErr.message}` };
    }

    const { data: urlData } = storageClient.storage
      .from("payment-receipts")
      .getPublicUrl(storagePath);
    receiptUrl = urlData.publicUrl;
  }

  try {
    await submitGcashPaymentProof({
      userId: customerId,
      guestToken: cleanGuestToken || null,
      orderId: parsed.data.orderId,
      referenceNumber: parsed.data.referenceNumber,
      receiptUrl,
    });
  } catch (err) {
    return {
      error:
        err instanceof Error
          ? err.message
          : "Unable to submit GCash payment details.",
    };
  }

  revalidatePath(`/checkout/gcash/${parsed.data.orderId}`);
  revalidatePath(`/account/orders/${parsed.data.orderId}`);
  revalidatePath("/orders/track");
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${parsed.data.orderId}`);

  return {
    successMessage:
      "GCash reference submitted. Our team will verify your payment shortly.",
  };
}

export async function trackOrderLookupAction(
  _prevState: TrackOrderLookupState,
  formData: FormData
): Promise<TrackOrderLookupState> {
  const parsed = trackOrderLookupSchema.safeParse({
    orderNumber: formData.get("orderNumber"),
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Please enter both your order number and email address.",
    };
  }

  const found = await findGuestOrderByNumberAndEmail(
    parsed.data.orderNumber,
    parsed.data.email
  );

  if (!found) {
    return {
      error:
        "We couldn't find a guest order matching that order number and email. If you placed this order with an account, please sign in to view My Orders.",
    };
  }

  redirect(
    `/orders/track?orderId=${encodeURIComponent(found.orderId)}&token=${encodeURIComponent(found.guestAccessToken)}`
  );
}
