import { describe, expect, it } from "vitest";
import { isValidOrderTransition } from "@/lib/services/order.service";
import { updateOrderStatusSchema } from "@/lib/validators/order.validator";

describe("isValidOrderTransition", () => {
  it("allows valid forward fulfillment transitions", () => {
    expect(isValidOrderTransition("pending", "processing")).toBe(true);
    expect(isValidOrderTransition("processing", "shipped")).toBe(true);
    expect(isValidOrderTransition("shipped", "delivered")).toBe(true);
    expect(isValidOrderTransition("pending", "cancelled")).toBe(true);
    expect(isValidOrderTransition("processing", "cancelled")).toBe(true);
    expect(isValidOrderTransition("shipped", "shipped")).toBe(true);
  });

  it("blocks invalid backward or post-terminal transitions", () => {
    expect(isValidOrderTransition("delivered", "pending")).toBe(false);
    expect(isValidOrderTransition("delivered", "cancelled")).toBe(false);
    expect(isValidOrderTransition("cancelled", "shipped")).toBe(false);
    expect(isValidOrderTransition("cancelled", "processing")).toBe(false);
    expect(isValidOrderTransition("pending", "delivered")).toBe(false);
  });
});

describe("updateOrderStatusSchema", () => {
  it("validates orderStatus enum and optional courier/tracking fields", () => {
    expect(
      updateOrderStatusSchema.safeParse({
        orderStatus: "invalid_status",
      }).success
    ).toBe(false);

    const valid = updateOrderStatusSchema.safeParse({
      orderStatus: "shipped",
      shippingCourier: "J&T Express",
      trackingNumber: "JT-123456789",
      restockOnCancel: false,
    });
    expect(valid.success).toBe(true);
  });
});
