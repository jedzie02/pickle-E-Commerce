"use client";

import { useActionState, useState } from "react";
import {
  updateAdminOrderAction,
  type AdminOrderActionState,
} from "@/app/actions/admin-order.actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { OrderStatus, PaymentStatus } from "@/types/domain.types";

const initialState: AdminOrderActionState = {};

const STATUS_OPTIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["pending", "processing", "cancelled"],
  processing: ["processing", "shipped", "cancelled"],
  shipped: ["shipped", "delivered", "cancelled"],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
};

export function OrderStatusForm({
  orderId,
  currentOrderStatus,
  currentPaymentStatus,
  shippingCourier,
  trackingNumber,
}: {
  orderId: string;
  currentOrderStatus: OrderStatus;
  currentPaymentStatus: PaymentStatus;
  shippingCourier: string | null;
  trackingNumber: string | null;
}) {
  const action = updateAdminOrderAction.bind(null, orderId);
  const [state, formAction, isPending] = useActionState(action, initialState);
  const [selectedStatus, setSelectedStatus] =
    useState<OrderStatus>(currentOrderStatus);

  const allowedStatuses = STATUS_OPTIONS[currentOrderStatus].filter(
    (s) =>
      !(
        currentOrderStatus === "pending" &&
        s === "processing" &&
        currentPaymentStatus !== "paid"
      )
  );
  const isTerminal =
    currentOrderStatus === "delivered" || currentOrderStatus === "cancelled";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Update Fulfillment &amp; Shipping</CardTitle>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="ord-status">Order Status</Label>
              <select
                id="ord-status"
                name="orderStatus"
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value as OrderStatus)}
                disabled={isTerminal}
                className="flex h-10 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm capitalize text-neutral-900"
              >
                {allowedStatuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ord-courier">Shipping Courier</Label>
              <Input
                id="ord-courier"
                name="shippingCourier"
                defaultValue={shippingCourier ?? ""}
                placeholder="e.g. J&T Express, LBC, Lalamove"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ord-tracking">Tracking Number</Label>
              <Input
                id="ord-tracking"
                name="trackingNumber"
                defaultValue={trackingNumber ?? ""}
                placeholder="Tracking # or waybill"
              />
            </div>
          </div>

          {selectedStatus === "cancelled" &&
          currentOrderStatus !== "cancelled" &&
          currentPaymentStatus !== "unpaid" ? (
            <label className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              <input
                type="checkbox"
                name="restockOnCancel"
                defaultChecked
                className="h-4 w-4 rounded border-neutral-300"
              />
              Restock items back into sellable inventory (uncheck if items were damaged)
            </label>
          ) : null}

          {state.error ? (
            <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          ) : null}

          {state.successMessage ? (
            <p className="rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
              {state.successMessage}
            </p>
          ) : null}

          <Button type="submit" disabled={isPending || isTerminal}>
            {isPending
              ? "Saving..."
              : isTerminal
                ? `Order ${currentOrderStatus} (Locked)`
                : "Save Order Update"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
