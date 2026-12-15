import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { getDashboardMetrics } from "@/lib/services/dashboard.service";
import {
  countPendingVerificationOrders,
  listAdminOrders,
} from "@/lib/services/order.service";
import { formatPhp } from "@/lib/utils/currency";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { KpiCards } from "@/components/admin/KpiCards";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function AdminDashboardContent() {
  await io();
  const [metrics, recentOrders, pendingVerificationCount] = await Promise.all([
    getDashboardMetrics(),
    listAdminOrders({ view: "all" }),
    countPendingVerificationOrders(),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">
            Store Overview
          </h1>
          <p className="text-sm text-neutral-600">
            Real-time snapshot of verified revenue, fulfillment queue, and inventory health.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/products/new"
            className={buttonVariants({ size: "sm" })}
          >
            Add Product
          </Link>
          <Link
            href="/admin/reports"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Sales Reports
          </Link>
        </div>
      </div>

      {pendingVerificationCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#1B5E3F]/30 bg-[#C8E636]/25 px-4 py-3 text-sm text-[#0E2439]">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#1B5E3F]" />
            <p className="font-semibold">
              {pendingVerificationCount} GCash{" "}
              {pendingVerificationCount === 1 ? "payment awaits" : "payments await"}{" "}
              verification
            </p>
          </div>
          <Link
            href="/admin/orders?payment=pending_verification"
            className={buttonVariants({ size: "sm" })}
          >
            Review Verification Queue
          </Link>
        </div>
      ) : null}

      <KpiCards metrics={metrics} />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Orders</CardTitle>
          <Link
            href="/admin/orders"
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            View all orders
          </Link>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <p className="text-sm text-neutral-500">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="py-2 pr-4">Order #</th>
                    <th className="py-2 pr-4">Customer</th>
                    <th className="py-2 pr-4">Order</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {recentOrders.slice(0, 8).map((ord) => (
                    <tr key={ord.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                        {ord.order_number}
                      </td>
                      <td className="py-2.5 pr-4 text-neutral-700">
                        {ord.customer_name ?? ord.customer_email}
                      </td>
                      <td className="py-2.5 pr-4 capitalize">
                        {ord.order_status}
                      </td>
                      <td className="py-2.5 pr-4 capitalize">
                        {ord.payment_status}
                      </td>
                      <td className="py-2.5 pr-4 font-medium">
                        {formatPhp(ord.total_centavos)}
                      </td>
                      <td className="py-2.5 text-right">
                        <Link
                          href={`/admin/orders/${ord.id}`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                        >
                          Open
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

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminDashboardContent />
    </Suspense>
  );
}
