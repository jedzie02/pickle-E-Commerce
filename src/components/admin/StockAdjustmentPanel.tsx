"use client";

import { useActionState, useMemo, useRef, useState } from "react";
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

function getStockBadgeClass(v: InventoryVariantRow) {
  if (!v.is_active) {
    return "rounded-full bg-neutral-100 px-2.5 py-0.5 font-mono text-xs font-medium text-neutral-500";
  }
  if (v.available_quantity === 0) {
    return "rounded-full bg-red-100 px-2.5 py-0.5 font-mono text-xs font-medium text-red-800";
  }
  if (v.is_low_stock) {
    return "rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-xs font-medium text-amber-800";
  }
  return "rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-xs font-medium text-emerald-800";
}

export function StockAdjustmentPanel({
  variants,
  ledger,
}: {
  variants: InventoryVariantRow[];
  ledger: InventoryLedgerRow[];
}) {
  const [showInactive, setShowInactive] = useState(false);

  const activeVariants = useMemo(
    () => variants.filter((v) => v.is_active),
    [variants]
  );
  const inactiveCount = variants.length - activeVariants.length;

  const visibleVariants = useMemo(
    () => (showInactive ? variants : activeVariants),
    [showInactive, variants, activeVariants]
  );

  const [selectedVariantId, setSelectedVariantId] = useState(
    () => activeVariants[0]?.id ?? variants[0]?.id ?? ""
  );
  const [state, formAction, isPending] = useActionState(
    adjustStockAction,
    initialState
  );

  const adjustFormRef = useRef<HTMLDivElement | null>(null);
  const deltaInputRef = useRef<HTMLInputElement | null>(null);

  const effectiveSelectedId = visibleVariants.some(
    (v) => v.id === selectedVariantId
  )
    ? selectedVariantId
    : (visibleVariants[0]?.id ?? "");

  // KPI metrics reflect active sellable SKUs so deactivated default variants do not trigger false alerts
  const lowStockCount = activeVariants.filter((v) => v.is_low_stock).length;
  const totalReserved = activeVariants.reduce(
    (sum, v) => sum + v.reserved_quantity,
    0
  );

  function handleSelectForAdjust(variantId: string) {
    setSelectedVariantId(variantId);
    adjustFormRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    window.setTimeout(() => {
      deltaInputRef.current?.focus();
    }, 300);
  }

  return (
    <div className="min-w-0 space-y-6">
      <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">
              Active SKUs
            </CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-2xl font-bold tabular-nums">
            {activeVariants.length}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">
              Low-Stock Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-2xl font-bold tabular-nums text-amber-700">
            {lowStockCount}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-neutral-500">
              Units Reserved in Checkouts
            </CardTitle>
          </CardHeader>
          <CardContent className="font-mono text-2xl font-bold tabular-nums text-emerald-700">
            {totalReserved}
          </CardContent>
        </Card>
      </div>

      <div className="grid min-w-0 gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div ref={adjustFormRef} className="min-w-0 scroll-mt-20">
          <Card className="min-w-0 overflow-hidden">
            <CardHeader>
              <CardTitle>Record Stock Adjustment</CardTitle>
            </CardHeader>
            <CardContent className="min-w-0">
              {visibleVariants.length === 0 ? (
                <p className="text-sm text-neutral-500">
                  Add an active product variant first to manage its inventory.
                </p>
              ) : (
                <form action={formAction} className="min-w-0 space-y-4">
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="inv-variant">SKU / Variant</Label>
                    <select
                      id="inv-variant"
                      name="variantId"
                      value={effectiveSelectedId}
                      onChange={(e) => setSelectedVariantId(e.target.value)}
                      required
                      className="flex h-10 w-full max-w-full min-w-0 truncate rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      {visibleVariants.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.sku} — {v.product_name} ({v.title}) [Avail:{" "}
                          {v.available_quantity}]
                          {v.is_active ? "" : " (Inactive)"}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="inv-delta">
                      Quantity Change (+ restock / - deduct)
                    </Label>
                    <Input
                      ref={deltaInputRef}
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
        </div>

        <Card className="min-w-0 overflow-hidden">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle>Current Stock Levels</CardTitle>
            {inactiveCount > 0 ? (
              <button
                type="button"
                onClick={() => setShowInactive((prev) => !prev)}
                className="cursor-pointer rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-medium text-neutral-700 transition hover:border-neutral-900 hover:text-neutral-900"
              >
                {showInactive
                  ? `Hide inactive (${inactiveCount})`
                  : `Show inactive (${inactiveCount})`}
              </button>
            ) : null}
          </CardHeader>
          <CardContent className="min-w-0">
            {visibleVariants.length === 0 ? (
              <p className="text-sm text-neutral-500">No active SKUs found.</p>
            ) : (
              <>
                {/* Mobile Stacked Stock Cards (< md) — zero horizontal overflow */}
                <div className="space-y-2.5 md:hidden">
                  {visibleVariants.map((v) => {
                    const isSelected = v.id === effectiveSelectedId;
                    return (
                      <div
                        key={v.id}
                        className={`rounded-xl border p-3.5 transition ${
                          isSelected
                            ? "border-neutral-900 bg-neutral-50"
                            : "border-neutral-200 bg-white"
                        } ${!v.is_active ? "opacity-65" : ""}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-neutral-900">
                              {v.product_name}
                            </p>
                            <p className="truncate text-xs text-neutral-500">
                              {v.title}
                              {!v.is_active ? " · Inactive" : ""}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 ${getStockBadgeClass(v)}`}
                          >
                            {v.available_quantity} avail
                          </span>
                        </div>

                        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-neutral-100 pt-2.5">
                          <div className="min-w-0 space-y-0.5">
                            <p className="truncate font-mono text-[11px] text-neutral-500">
                              {v.sku}
                            </p>
                            <p className="font-mono text-[11px] tabular-nums text-neutral-600">
                              Phys: <strong>{v.stock_quantity}</strong> · Res:{" "}
                              <strong>{v.reserved_quantity}</strong>
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant={isSelected ? "default" : "outline"}
                            size="sm"
                            onClick={() => handleSelectForAdjust(v.id)}
                            className="shrink-0"
                          >
                            Adjust
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table (md+) */}
                <div className="hidden overflow-x-auto md:block">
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
                      {visibleVariants.map((v) => {
                        const isSelected = v.id === effectiveSelectedId;
                        return (
                          <tr
                            key={v.id}
                            className={`${isSelected ? "bg-neutral-50" : ""} ${
                              !v.is_active ? "opacity-60" : ""
                            }`}
                          >
                            <td className="py-2.5 pr-4 font-mono text-xs">
                              {v.sku}
                            </td>
                            <td className="py-2.5 pr-4">
                              <div className="font-medium text-neutral-900">
                                {v.product_name}
                              </div>
                              <div className="text-xs text-neutral-500">
                                {v.title}
                                {!v.is_active ? " · Inactive" : ""}
                              </div>
                            </td>
                            <td className="py-2.5 pr-4 font-mono tabular-nums">
                              {v.stock_quantity}
                            </td>
                            <td className="py-2.5 pr-4 font-mono tabular-nums text-neutral-600">
                              {v.reserved_quantity}
                            </td>
                            <td className="py-2.5 pr-4">
                              <span className={getStockBadgeClass(v)}>
                                {v.available_quantity}
                              </span>
                            </td>
                            <td className="py-2.5 text-right">
                              <Button
                                type="button"
                                variant={isSelected ? "default" : "outline"}
                                size="sm"
                                onClick={() => handleSelectForAdjust(v.id)}
                              >
                                Adjust
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="min-w-0 overflow-hidden">
        <CardHeader>
          <CardTitle>Inventory Audit Ledger (Latest 100)</CardTitle>
        </CardHeader>
        <CardContent className="min-w-0">
          {ledger.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No stock movements recorded yet.
            </p>
          ) : (
            <>
              {/* Mobile Stacked Ledger Cards (< md) */}
              <div className="space-y-2.5 md:hidden">
                {ledger.map((tx) => (
                  <div
                    key={tx.id}
                    className="rounded-xl border border-neutral-200 bg-white p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono font-semibold text-neutral-900">
                        {tx.sku}
                      </span>
                      <span className="shrink-0 rounded-full bg-neutral-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-neutral-700">
                        {tx.transaction_type}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3 font-mono tabular-nums text-neutral-700">
                      <span>
                        Stock Δ:{" "}
                        <strong>
                          {tx.quantity_delta > 0
                            ? `+${tx.quantity_delta}`
                            : tx.quantity_delta}
                        </strong>
                      </span>
                      <span>
                        Reserved Δ:{" "}
                        <strong>
                          {tx.reserved_delta > 0
                            ? `+${tx.reserved_delta}`
                            : tx.reserved_delta}
                        </strong>
                      </span>
                    </div>
                    {tx.reason ? (
                      <p className="mt-1 text-neutral-600">{tx.reason}</p>
                    ) : null}
                    <p className="mt-1 text-[11px] text-neutral-400">
                      {new Date(tx.created_at).toLocaleString("en-PH")}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Ledger Table (md+) */}
              <div className="hidden overflow-x-auto md:block">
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
                        <td className="py-2.5 pr-4 font-mono font-medium tabular-nums">
                          {tx.quantity_delta > 0
                            ? `+${tx.quantity_delta}`
                            : tx.quantity_delta}
                        </td>
                        <td className="py-2.5 pr-4 font-mono tabular-nums text-neutral-600">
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
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
