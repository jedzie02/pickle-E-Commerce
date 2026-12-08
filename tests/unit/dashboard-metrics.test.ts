import { describe, expect, it } from "vitest";
import {
  buildDailySalesRows,
  computeRevenueMetrics,
} from "@/lib/services/dashboard.service";

describe("dashboard revenue metrics", () => {
  it("counts only paid orders toward revenue and excludes unpaid/refunded/expired", () => {
    const sample = [
      {
        order_status: "processing",
        payment_status: "paid",
        total_centavos: 450000,
        created_at: "2026-12-08T10:00:00Z",
      },
      {
        order_status: "delivered",
        payment_status: "paid",
        total_centavos: 250000,
        created_at: "2026-12-08T11:00:00Z",
      },
      {
        order_status: "pending",
        payment_status: "unpaid",
        total_centavos: 999900,
        created_at: "2026-12-08T12:00:00Z",
      },
      {
        order_status: "cancelled",
        payment_status: "refunded",
        total_centavos: 300000,
        created_at: "2026-12-08T13:00:00Z",
      },
      {
        order_status: "cancelled",
        payment_status: "expired",
        total_centavos: 150000,
        created_at: "2026-12-08T14:00:00Z",
      },
    ];

    const metrics = computeRevenueMetrics(sample);
    expect(metrics.paidRevenueCentavos).toBe(700000);
    expect(metrics.paidOrderCount).toBe(2);
    expect(metrics.pendingShipmentCount).toBe(1);
  });

  it("groups paid orders into daily sales report rows sorted newest first", () => {
    const sample = [
      {
        order_status: "delivered",
        payment_status: "paid",
        total_centavos: 100000,
        created_at: "2026-12-07T08:00:00Z",
      },
      {
        order_status: "processing",
        payment_status: "paid",
        total_centavos: 300000,
        created_at: "2026-12-08T09:00:00Z",
      },
      {
        order_status: "delivered",
        payment_status: "paid",
        total_centavos: 200000,
        created_at: "2026-12-08T15:00:00Z",
      },
      {
        order_status: "cancelled",
        payment_status: "refunded",
        total_centavos: 500000,
        created_at: "2026-12-08T16:00:00Z",
      },
    ];

    expect(buildDailySalesRows(sample)).toEqual([
      { date: "2026-12-08", orderCount: 2, revenueCentavos: 500000 },
      { date: "2026-12-07", orderCount: 1, revenueCentavos: 100000 },
    ]);
  });
});
