"use server";

import { revalidatePath } from "next/cache";
import { requireCustomer } from "@/lib/services/auth.service";
import { createPendingOrder } from "@/lib/services/order.service";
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
  try {
    const customer = await requireCustomer();
    userId = customer.userId;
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

  try {
    if (parsed.data.saveAddress) {
      await saveShippingAddress(userId, parsed.data.shippingAddress);
    }

    const order = await createPendingOrder(userId, {
      items: parsed.data.items,
      shippingAddress: parsed.data.shippingAddress,
      customerNotes: parsed.data.customerNotes,
    });

    revalidatePath("/account/orders");
    revalidatePath("/admin/orders");
    revalidatePath("/admin/inventory");

    return {
      orderId: order.id,
      orderNumber: order.order_number,
    };
  } catch (err) {
    return {
      error:
        err instanceof Error ? err.message : "Unable to create your order.",
    };
  }
}
