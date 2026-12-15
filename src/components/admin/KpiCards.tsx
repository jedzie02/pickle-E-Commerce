import Link from "next/link";
import type { DashboardMetrics } from "@/lib/services/dashboard.service";
import { formatPhp } from "@/lib/utils/currency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function KpiCards({ metrics }: { metrics: DashboardMetrics }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-neutral-500">
            Verified Paid Revenue
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold text-emerald-800">
            {formatPhp(metrics.paidRevenueCentavos)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">
            Across {metrics.paidOrderCount} paid orders
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-neutral-500">
            Today&apos;s Orders
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold text-neutral-900">
            {metrics.todayOrderCount}
          </p>
          <Link
            href="/admin/orders?view=today"
            className="mt-1 inline-block text-xs font-medium text-emerald-700 hover:underline"
          >
            View today&apos;s queue
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-neutral-500">
            Ready to Ship
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold text-neutral-900">
            {metrics.pendingShipmentCount}
          </p>
          <Link
            href="/admin/orders?view=pending"
            className="mt-1 inline-block text-xs font-medium text-emerald-700 hover:underline"
          >
            Fulfill orders
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-neutral-500">
            Low-Stock SKUs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-bold text-amber-700">
            {metrics.lowStockSkuCount}
          </p>
          <Link
            href="/admin/inventory"
            className="mt-1 inline-block text-xs font-medium text-emerald-700 hover:underline"
          >
            Check inventory ({metrics.customerCount}{" "}
            {metrics.customerCount === 1 ? "customer" : "customers"})
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
