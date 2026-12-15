import Link from "next/link";
import { BRAND } from "@/lib/brand";
import { buildOrdersCsv } from "@/lib/csv-export";
import type { AdminOrderListRow } from "@/lib/services/order.service";
import type { AdminOrderViewFilter } from "@/lib/validators/order.validator";
import { formatPhp } from "@/lib/utils/currency";
import { CsvDownloadButton } from "@/components/admin/CsvDownloadButton";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const TABS: Array<{ key: AdminOrderViewFilter; label: string }> = [
  { key: "all", label: "All Orders" },
  { key: "today", label: "Today" },
  { key: "pending", label: "Pending & Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
  { key: "refunded", label: "Refunded" },
];

export function OrdersTable({
  orders,
  activeView,
  activePaymentFilter,
  pendingVerificationCount = 0,
  query,
}: {
  orders: AdminOrderListRow[];
  activeView: AdminOrderViewFilter;
  activePaymentFilter?: "pending_verification";
  pendingVerificationCount?: number;
  query: string;
}) {
  const pendingVerificationHref = query
    ? `/admin/orders?payment=pending_verification&q=${encodeURIComponent(query)}`
    : "/admin/orders?payment=pending_verification";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const isTabActive =
              activePaymentFilter !== "pending_verification" &&
              activeView === tab.key;
            const href = query
              ? `/admin/orders?view=${tab.key}&q=${encodeURIComponent(query)}`
              : `/admin/orders?view=${tab.key}`;
            return (
              <Link
                key={tab.key}
                href={href}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  isTabActive
                    ? "bg-emerald-700 text-white"
                    : "border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}

          <Link
            href={pendingVerificationHref}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
              activePaymentFilter === "pending_verification"
                ? "bg-emerald-700 text-white"
                : "border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-100"
            }`}
          >
            <span>Pending Verification</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                activePaymentFilter === "pending_verification"
                  ? "bg-[#C8E636] text-[#0E2439]"
                  : "bg-neutral-200 text-neutral-800"
              }`}
            >
              {pendingVerificationCount}
            </span>
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form action="/admin/orders" method="GET" className="flex gap-2">
            {activePaymentFilter === "pending_verification" ? (
              <input
                type="hidden"
                name="payment"
                value="pending_verification"
              />
            ) : (
              <input type="hidden" name="view" value={activeView} />
            )}
            <input
              name="q"
              defaultValue={query}
              placeholder="Search order # or customer..."
              className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-sm"
            />
            <Button type="submit" size="sm" variant="outline">
              Search
            </Button>
          </form>
          <CsvDownloadButton
            csvContent={buildOrdersCsv(orders)}
            filename={`${BRAND.exportPrefix}-orders.csv`}
            disabled={orders.length === 0}
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Orders ({orders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No orders match this filter.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="py-2 pr-4">Order #</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Order Status</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {orders.map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-3 pr-4 font-mono text-xs font-semibold text-neutral-900">
                        {ord.order_number}
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-neutral-900">
                          {ord.customer_name ?? "Customer"}
                        </div>
                        <div className="text-xs text-neutral-500">
                          {ord.customer_email}
                        </div>
                      </td>
                      <td className="py-3 pr-4 capitalize">{ord.order_status}</td>
                      <td className="py-3 pr-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                              ord.payment_status === "paid"
                                ? "bg-emerald-100 text-emerald-800"
                                : ord.payment_status === "pending_verification"
                                  ? "bg-[#C8E636]/50 text-[#0E2439]"
                                  : ord.payment_status === "refunded" ||
                                      ord.payment_status === "partially_refunded"
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-neutral-200 text-neutral-700"
                            }`}
                          >
                            {ord.payment_status.replaceAll("_", " ")}
                          </span>
                          {ord.payment_method === "gcash_qr" ? (
                            <Badge variant="outline" className="text-[11px]">
                              GCash QR
                            </Badge>
                          ) : null}
                        </div>
                        {ord.gcash_reference_number ? (
                          <div className="mt-1 font-mono text-[11px] text-neutral-500">
                            Ref: {ord.gcash_reference_number}
                          </div>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4 font-medium">
                        {formatPhp(ord.total_centavos)}
                      </td>
                      <td className="py-3 pr-4 text-xs text-neutral-500">
                        {new Date(ord.created_at).toLocaleDateString("en-PH")}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                        >
                          Manage
                        </Link>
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
