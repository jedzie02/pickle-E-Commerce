"use client";

import { useActionState, useState } from "react";
import {
  adjustStockAction,
  type InventoryActionState,
} from "@/app/actions/inventory.actions";
import type {
  InventoryLedgerRow,
  InventoryVariantRow,
} from "@/lib/services/inventory.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initialState: InventoryActionState = {};

export function StockAdjustmentPanel({
  variants,
  ledger,
}: {
  variants: InventoryVariantRow[];
  ledger: InventoryLedgerRow[];
}) {
  const [selectedVariantId, setSelectedVariantId] = useState(
    variants[0]?.id ?? ""
  );
  const [state, formAction, isPending] = useActionState(
    adjustStockAction,
    initialState
  );

  const lowStockCount = variants.filter((v) => v.is_low_stock).length;
  const totalReserved = variants.reduce((sum, v) => sum + v.reserved_quantity, 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">
              Tracked SKUs
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{variants.length}</CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">
              Low-Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-amber-700">
            {lowStockCount}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">
              Units Reserved in Checkouts
            </CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-700">
            {totalReserved}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Record Stock Adjustment</CardTitle>
          </CardHeader>
          <CardContent>
            {variants.length === 0 ? (
              <p className="text-sm text-neutral-500">
                Add a product first to manage its inventory.
              </p>
            ) : (
              <form action={formAction} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="inv-variant">SKU / Variant</Label>
                  <select
                    id="inv-variant"
                    name="variantId"
                    value={selectedVariantId}
                    onChange={(e) => setSelectedVariantId(e.target.value)}
                    required
                    className="flex h-10 w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  >
                    {variants.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.sku} — {v.product_name} ({v.title}) [Avail: {v.available_quantity}]
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inv-delta">
                    Quantity Change (+ restock / - deduct)
                  </Label>
                  <Input
                    id="inv-delta"
                    name="delta"
                    type="number"
                    required
                    placeholder="e.g. 20 or -2"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inv-reason">Reason (Audit Trail)</Label>
                  <Input
                    id="inv-reason"
                    name="reason"
                    required
                    placeholder="e.g. Supplier delivery or damaged paddle"
                  />
                </div>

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

                <Button type="submit" className="w-full" disabled={isPending}>
                  {isPending ? "Recording..." : "Apply Stock Adjustment"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Current Stock Levels</CardTitle>
          </CardHeader>
          <CardContent>
            {variants.length === 0 ? (
              <p className="text-sm text-neutral-500">No SKUs found.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                    <tr>
                      <th className="py-2 pr-4">SKU</th>
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Physical</th>
                      <th className="py-2 pr-4">Reserved</th>
                      <th className="py-2 pr-4">Available</th>
                      <th className="py-2 text-right">Select</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {variants.map((v) => (
                      <tr key={v.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs">{v.sku}</td>
                        <td className="py-2.5 pr-4">
                          <div className="font-medium text-neutral-900">
                            {v.product_name}
                          </div>
                          <div className="text-xs text-neutral-500">{v.title}</div>
                        </td>
                        <td className="py-2.5 pr-4">{v.stock_quantity}</td>
                        <td className="py-2.5 pr-4 text-neutral-600">
                          {v.reserved_quantity}
                        </td>
                        <td className="py-2.5 pr-4">
                          <span
                            className={
                              v.available_quantity === 0
                                ? "rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800"
                                : v.is_low_stock
                                  ? "rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800"
                                  : "rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800"
                            }
                          >
                            {v.available_quantity}
                          </span>
                        </td>
                        <td className="py-2.5 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedVariantId(v.id)}
                          >
                            Adjust
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Inventory Audit Ledger (Latest 100)</CardTitle>
        </CardHeader>
        <CardContent>
          {ledger.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No stock movements recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">SKU</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Stock Δ</th>
                    <th className="py-2 pr-4">Reserved Δ</th>
                    <th className="py-2">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {ledger.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-4 text-xs text-neutral-500">
                        {new Date(tx.created_at).toLocaleString("en-PH")}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs">
                        {tx.sku}
                      </td>
                      <td className="py-2.5 pr-4 text-xs font-medium uppercase">
                        {tx.transaction_type}
                      </td>
                      <td className="py-2.5 pr-4 font-medium">
                        {tx.quantity_delta > 0
                          ? `+${tx.quantity_delta}`
                          : tx.quantity_delta}
                      </td>
                      <td className="py-2.5 pr-4 text-neutral-600">
                        {tx.reserved_delta > 0
                          ? `+${tx.reserved_delta}`
                          : tx.reserved_delta}
                      </td>
                      <td className="py-2.5 text-neutral-600">
                        {tx.reason ?? "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
