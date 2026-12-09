import { Suspense } from "react";
import { io } from "next/cache";
import { listAdminOrders } from "@/lib/services/order.service";
import type { AdminOrderViewFilter } from "@/lib/validators/order.validator";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { OrdersTable } from "@/components/admin/OrdersTable";

const VALID_VIEWS = new Set<AdminOrderViewFilter>([
  "all",
  "today",
  "pending",
  "completed",
  "cancelled",
  "refunded",
]);

async function AdminOrdersContent({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; q?: string }>;
}) {
  await io();
  const params = await searchParams;
  const view: AdminOrderViewFilter =
    params.view && VALID_VIEWS.has(params.view as AdminOrderViewFilter)
      ? (params.view as AdminOrderViewFilter)
      : "all";
  const query = params.q?.trim() ?? "";

  const orders = await listAdminOrders({ view, query });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Orders &amp; Shipping
        </h1>
        <p className="text-sm text-neutral-600">
          Track today&apos;s orders, fulfill shipments with courier tracking numbers, and manage cancellations.
        </p>
      </div>

      <OrdersTable orders={orders} activeView={view} query={query} />
    </div>
  );
}

export default function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; q?: string }>;
}) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminOrdersContent searchParams={searchParams} />
    </Suspense>
  );
}
