import type { SalesReportRow } from "@/lib/services/dashboard.service";
import { formatPhp } from "@/lib/utils/currency";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SalesReportTable({ rows }: { rows: SalesReportRow[] }) {
  const totalOrders = rows.reduce((sum, r) => sum + r.orderCount, 0);
  const totalRevenue = rows.reduce((sum, r) => sum + r.revenueCentavos, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily Paid Sales Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="text-sm text-neutral-500">
            No paid orders recorded in this date range.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                <tr>
                  <th className="py-2 pr-4">Date (UTC)</th>
                  <th className="py-2 pr-4">Paid Orders</th>
                  <th className="py-2 text-right">Revenue (PHP)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {rows.map((row) => (
                  <tr key={row.date}>
                    <td className="py-2.5 pr-4 font-medium text-neutral-900">
                      {row.date}
                    </td>
                    <td className="py-2.5 pr-4 text-neutral-700">
                      {row.orderCount}
                    </td>
                    <td className="py-2.5 text-right font-medium text-neutral-900">
                      {formatPhp(row.revenueCentavos)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-neutral-200 font-bold text-neutral-900">
                <tr>
                  <td className="pt-3 pr-4">Total</td>
                  <td className="pt-3 pr-4">{totalOrders}</td>
                  <td className="pt-3 text-right">{formatPhp(totalRevenue)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
