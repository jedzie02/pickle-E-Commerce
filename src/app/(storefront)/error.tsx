"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button, buttonVariants } from "@/components/ui/button";

export default function StorefrontError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Storefront error boundary:", error);
  }, [error]);

  return (
    <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-neutral-900">
        Something went wrong
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        We couldn&apos;t load this storefront page right now. Please try again.
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={() => retry()}>Try again</Button>
        <Link href="/" className={buttonVariants({ variant: "outline" })}>
          Back Home
        </Link>
      </div>
    </main>
  );
}
