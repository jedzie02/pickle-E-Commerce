import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminDashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">
          Admin Dashboard
        </h1>
        <p className="text-sm text-neutral-600">
          Server-verified admin session active. Catalog, inventory, orders, and sales analytics will plug in here across Phases 3–12.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Phase 2 Role Protection Active</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-neutral-600">
          Only authenticated users whose <code>profiles.role</code> equals <code>admin</code> can view this page.
        </CardContent>
      </Card>
    </div>
  );
}
