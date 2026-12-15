"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

export default function AdminError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Admin error boundary:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-xl rounded-xl border border-red-200 bg-white p-8 text-center">
      <h1 className="text-xl font-bold text-neutral-900">
        Admin Panel Error
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        An error occurred while loading admin data. Your database records remain safe.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Button onClick={() => retry()}>Retry</Button>
        <Link
          href="/admin"
          className={buttonVariants({ variant: "outline" })}
        >
          Dashboard Home
        </Link>
      </div>
    </div>
  );
}
