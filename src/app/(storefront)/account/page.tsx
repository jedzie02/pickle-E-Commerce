import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions/auth.actions";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

async function AccountContent() {
  await io();
  const current = await getCurrentUserWithProfile();
  if (!current) {
    redirect("/login?next=/account");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1B5E3F]">
            Clubhouse Member
          </p>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#0E2439]">
            My Account
          </h1>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="outline" size="sm">
            Sign out
          </Button>
        </form>
      </div>

      <Card className="rounded-lg border-[#DCE2DC] bg-white shadow-none">
        <CardHeader>
          <CardTitle className="font-display text-lg font-bold text-[#0E2439]">
            Profile Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm text-[#5A6772]">
          <p>
            <span className="font-semibold text-[#0E2439]">Name:</span>{" "}
            {current.fullName ?? "Not set"}
          </p>
          <p>
            <span className="font-semibold text-[#0E2439]">Email:</span>{" "}
            {current.email}
          </p>
          <p>
            <span className="font-semibold text-[#0E2439]">Role:</span>{" "}
            <span className="capitalize">{current.role}</span>
          </p>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Link href="/account/orders" className={buttonVariants()}>
          View My Orders
        </Link>
        <Link
          href="/products"
          className={buttonVariants({ variant: "outline" })}
        >
          Browse Gear
        </Link>
      </div>

      {current.role === "admin" ? (
        <div className="rounded-lg border border-[#1B5E3F]/30 bg-[#F7F8F5] p-4 text-sm text-[#0E2439]">
          You have store owner access.{" "}
          <Link
            href="/admin"
            className="font-semibold text-[#1B5E3F] underline underline-offset-4"
          >
            Open Admin Dashboard
          </Link>
        </div>
      ) : null}
    </div>
  );
}

export default function AccountPage() {
  return (
    <main className="min-h-screen bg-[#F7F8F5] px-4 py-10">
      <Suspense fallback={<div className="mx-auto max-w-2xl text-sm text-[#5A6772]">Loading account...</div>}>
        <AccountContent />
      </Suspense>
    </main>
  );
}
