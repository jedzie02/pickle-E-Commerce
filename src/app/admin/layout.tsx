import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions/auth.actions";
import {
  ForbiddenError,
  requireAdmin,
  UnauthorizedError,
} from "@/lib/services/auth.service";
import { Button } from "@/components/ui/button";

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await io();
  let adminEmail = "";
  try {
    const admin = await requireAdmin();
    adminEmail = admin.email;
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      redirect("/login?next=/admin");
    }
    if (err instanceof ForbiddenError) {
      redirect("/");
    }
    throw err;
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="text-lg font-bold text-emerald-800">
              Pickleball Store Admin
            </Link>
            <nav className="hidden gap-4 text-sm text-neutral-600 md:flex">
              <Link href="/admin" className="hover:text-neutral-900">
                Overview
              </Link>
              <Link href="/admin/categories" className="hover:text-neutral-900">
                Categories
              </Link>
              <Link href="/admin/products" className="hover:text-neutral-900">
                Products
              </Link>
              <Link href="/admin/inventory" className="hover:text-neutral-900">
                Inventory
              </Link>
              <Link href="/admin/orders" className="hover:text-neutral-900">
                Orders
              </Link>
              <Link href="/admin/customers" className="hover:text-neutral-900">
                Customers
              </Link>
              <Link href="/admin/reports" className="hover:text-neutral-900">
                Reports
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-neutral-500 sm:inline">
              {adminEmail}
            </span>
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
          Verifying admin access...
        </div>
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
