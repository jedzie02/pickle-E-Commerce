import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/services/auth.service";
import { isLowStock } from "@/lib/services/inventory.service";

export interface OrderMetricInput {
  order_status: string;
  payment_status: string;
  total_centavos: number;
  created_at: string;
}

export interface RevenueMetrics {
  paidRevenueCentavos: number;
  paidOrderCount: number;
  pendingShipmentCount: number;
}

export interface SalesReportRow {
  date: string;
  orderCount: number;
  revenueCentavos: number;
}

export interface DashboardMetrics extends RevenueMetrics {
  todayOrderCount: number;
  lowStockSkuCount: number;
  customerCount: number;
}

/**
 * Pure revenue calculation: counts ONLY orders with payment_status === "paid",
 * excluding unpaid, failed, expired, and refunded orders.
 */
export function computeRevenueMetrics(
  orders: OrderMetricInput[]
): RevenueMetrics {
  let paidRevenueCentavos = 0;
  let paidOrderCount = 0;
  let pendingShipmentCount = 0;

  for (const order of orders) {
    if (order.payment_status === "paid") {
      paidRevenueCentavos += order.total_centavos;
      paidOrderCount += 1;
      if (order.order_status === "processing") {
        pendingShipmentCount += 1;
      }
    }
  }

  return {
    paidRevenueCentavos,
    paidOrderCount,
    pendingShipmentCount,
  };
}

export function buildDailySalesRows(
  orders: OrderMetricInput[]
): SalesReportRow[] {
  const byDate = new Map<string, { orderCount: number; revenueCentavos: number }>();

  for (const order of orders) {
    if (order.payment_status !== "paid") continue;
    const dateKey = order.created_at.slice(0, 10);
    const current = byDate.get(dateKey) ?? { orderCount: 0, revenueCentavos: 0 };
    byDate.set(dateKey, {
      orderCount: current.orderCount + 1,
      revenueCentavos: current.revenueCentavos + order.total_centavos,
    });
  }

  return Array.from(byDate.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, stats]) => ({
      date,
      orderCount: stats.orderCount,
      revenueCentavos: stats.revenueCentavos,
    }));
}

export async function getDashboardMetrics(): Promise<DashboardMetrics> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);
  const todayPrefix = startOfToday.toISOString().slice(0, 10);

  const [
    { data: orders, error: ordErr },
    { data: variants, error: varErr },
    { count: customerCount, error: custErr },
  ] = await Promise.all([
    supabase
      .from("orders")
      .select("order_status, payment_status, total_centavos, created_at"),
    supabase
      .from("product_variants")
      .select("stock_quantity, reserved_quantity, low_stock_threshold, is_active")
      .eq("is_active", true),
    supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("role", "customer"),
  ]);

  if (ordErr) throw new Error(ordErr.message);
  if (varErr) throw new Error(varErr.message);
  if (custErr) throw new Error(custErr.message);

  const allOrders = orders ?? [];
  const revenue = computeRevenueMetrics(allOrders);
  const todayOrderCount = allOrders.filter((o) =>
    o.created_at.startsWith(todayPrefix)
  ).length;
  const lowStockSkuCount = (variants ?? []).filter((v) =>
    isLowStock(v)
  ).length;

  return {
    ...revenue,
    todayOrderCount,
    lowStockSkuCount,
    customerCount: customerCount ?? 0,
  };
}

export async function getSalesReport(
  fromDate: string,
  toDate: string
): Promise<SalesReportRow[]> {
  await requireAdmin();
  const supabase = await createServerSupabaseClient();

  const fromIso = `${fromDate}T00:00:00.000Z`;
  const toIso = `${toDate}T23:59:59.999Z`;

  const { data, error } = await supabase
    .from("orders")
    .select("order_status, payment_status, total_centavos, created_at")
    .gte("created_at", fromIso)
    .lte("created_at", toIso)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load sales report: ${error.message}`);
  }

  return buildDailySalesRows(data ?? []);
}
