import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function RootNotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-neutral-900">Page Not Found</h1>
      <p className="mt-2 text-sm text-neutral-600">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className={buttonVariants()}>
          Back Home
        </Link>
        <Link
          href="/products"
          className={buttonVariants({ variant: "outline" })}
        >
          Browse Catalog
        </Link>
      </div>
    </main>
  );
}
