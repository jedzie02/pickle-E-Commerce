import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions/auth.actions";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function AccountContent() {
  await io();
  const current = await getCurrentUserWithProfile();
  if (!current) {
    redirect("/login?next=/account");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-neutral-900">My Account</h1>
        <form action={logoutAction}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-neutral-700">
          <p>
            <span className="font-medium text-neutral-900">Name:</span>{" "}
            {current.fullName ?? "Not set"}
          </p>
          <p>
            <span className="font-medium text-neutral-900">Email:</span>{" "}
            {current.email}
          </p>
          <p>
            <span className="font-medium text-neutral-900">Role:</span>{" "}
            <span className="capitalize">{current.role}</span>
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link href="/account/orders">
          <Button>View My Orders</Button>
        </Link>
        <Link href="/products">
          <Button variant="outline">Browse Gear</Button>
        </Link>
      </div>

      {current.role === "admin" ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          You have store owner access.{" "}
          <Link href="/admin" className="font-semibold underline">
            Open Admin Dashboard
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export default function AccountPage() {
  return (
    <main className="min-h-screen bg-neutral-50 px-4 py-10">
      <Suspense fallback={<div className="mx-auto max-w-2xl text-sm text-neutral-500">Loading account...</div>}>
        <AccountContent />
      </Suspense>
    </main>
  );
}
