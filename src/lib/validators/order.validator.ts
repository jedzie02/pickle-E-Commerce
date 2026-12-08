import { z } from "zod";

export const orderStatusEnum = z.enum([
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
]);

export const updateOrderStatusSchema = z.object({
  orderStatus: orderStatusEnum,
  shippingCourier: z.string().trim().max(80).optional().or(z.literal("")),
  trackingNumber: z.string().trim().max(120).optional().or(z.literal("")),
  restockOnCancel: z.boolean().default(false),
});

export type UpdateOrderStatusInput = z.infer<typeof updateOrderStatusSchema>;

export type AdminOrderViewFilter =
  | "all"
  | "today"
  | "pending"
  | "completed"
  | "cancelled"
  | "refunded";
