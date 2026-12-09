import { Suspense } from "react";
import { io } from "next/cache";
import { listCustomersWithStats } from "@/lib/services/customer.service";
import { formatPhp } from "@/lib/utils/currency";
import { AdminPageSkeleton } from "@/components/admin/AdminPageSkeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function AdminCustomersContent() {
  await io();
  const customers = await listCustomersWithStats();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Customers</h1>
        <p className="text-sm text-neutral-600">
          Registered customer accounts and verified lifetime spend.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customer Directory ({customers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {customers.length === 0 ? (
            <p className="text-sm text-neutral-500">
              No customers registered yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-neutral-200 text-xs uppercase text-neutral-500">
                  <tr>
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">Email</th>
                    <th className="py-2 pr-4">Orders</th>
                    <th className="py-2 pr-4">Paid Spend</th>
                    <th className="py-2">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-4 font-medium text-neutral-900">
                        {c.full_name ?? "—"}
                      </td>
                      <td className="py-3 pr-4 text-neutral-600">{c.email}</td>
                      <td className="py-3 pr-4 text-neutral-700">
                        {c.order_count}
                      </td>
                      <td className="py-3 pr-4 font-medium text-neutral-900">
                        {formatPhp(c.total_spent_centavos)}
                      </td>
                      <td className="py-3 text-xs text-neutral-500">
                        {new Date(c.created_at).toLocaleDateString("en-PH")}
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

export default function AdminCustomersPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminCustomersContent />
    </Suspense>
  );
}
