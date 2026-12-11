import { Suspense } from "react";
import { io } from "next/cache";
import { buildSalesReportCsv } from "@/lib/csv-export";
import { getSalesReport } from "@/lib/services/dashboard.service";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { CsvDownloadButton } from "@/components/admin/CsvDownloadButton";
import { SalesReportTable } from "@/components/admin/SalesReportTable";
import { Button } from "@/components/ui/button";

function isIsoDate(val?: string): val is string {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val));
}

async function AdminReportsContent({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await io();
  const params = await searchParams;

  const today = new Date();
  const thirtyDaysAgo = new Date(today.getTime() - 29 * 86400 * 1000);
  const defaultTo = today.toISOString().slice(0, 10);
  const defaultFrom = thirtyDaysAgo.toISOString().slice(0, 10);

  const fromDate = isIsoDate(params.from) ? params.from : defaultFrom;
  const toDate = isIsoDate(params.to) ? params.to : defaultTo;

  const rows = await getSalesReport(fromDate, toDate);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Sales Reports</h1>
          <p className="text-sm text-neutral-600">
            Counts verified paid orders only (excludes unpaid, expired, and refunded orders).
          </p>
        </div>

        <form action="/admin/reports" method="GET" className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <label htmlFor="from-date" className="block text-xs font-medium text-neutral-600">
              From
            </label>
            <input
              id="from-date"
              name="from"
              type="date"
              defaultValue={fromDate}
              className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="to-date" className="block text-xs font-medium text-neutral-600">
              To
            </label>
            <input
              id="to-date"
              name="to"
              type="date"
              defaultValue={toDate}
              className="h-9 rounded-md border border-neutral-300 bg-white px-3 text-sm"
            />
          </div>
          <Button type="submit" size="sm">
            Filter
          </Button>
          <CsvDownloadButton
            csvContent={buildSalesReportCsv(rows)}
            filename={`sales-report-${fromDate}-to-${toDate}.csv`}
            disabled={rows.length === 0}
          />
        </form>
      </div>

      <SalesReportTable rows={rows} />
    </div>
  );
}

export default function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminReportsContent searchParams={searchParams} />
    </Suspense>
  );
}
