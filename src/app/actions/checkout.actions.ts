"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { requireCustomer } from "@/lib/services/auth.service";
import {
  cancelUnpaidCustomerOrder,
  createPendingOrder,
} from "@/lib/services/order.service";
import { createCheckoutSession } from "@/lib/services/payment.service";
import { saveShippingAddress } from "@/lib/services/shipping.service";
import {
  checkoutSubmitSchema,
  type CheckoutSubmitInput,
} from "@/lib/validators/checkout.validator";

export interface PlaceOrderResult {
  error?: string;
  orderId?: string;
  orderNumber?: string;
  checkoutUrl?: string;
}

export async function placeOrderAction(
  payload: CheckoutSubmitInput
): Promise<PlaceOrderResult> {
  let userId = "";
  let email = "";
  try {
    const customer = await requireCustomer();
    userId = customer.userId;
    email = customer.email;
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Please sign in to place an order.",
    };
  }

  const parsed = checkoutSubmitSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Please check your shipping information and cart items.",
    };
  }

  let createdOrderId: string | null = null;

  try {
    if (parsed.data.saveAddress) {
      await saveShippingAddress(userId, parsed.data.shippingAddress);
    }

    const order = await createPendingOrder(userId, {
      items: parsed.data.items,
      shippingAddress: parsed.data.shippingAddress,
      customerNotes: parsed.data.customerNotes,
    });
    createdOrderId = order.id;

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
  const customer = await requireCustomer();
  const orderId = String(formData.get("orderId") ?? "").trim();

  if (orderId) {
    await cancelUnpaidCustomerOrder(customer.userId, orderId);
    revalidatePath("/account/orders");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/inventory");
    revalidatePath("/cart");
  }

  redirect("/cart");
}
