import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function ProductNotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-neutral-900">
        Product Not Found
      </h1>
      <p className="mt-2 text-sm text-neutral-600">
        This pickleball item may have been discontinued or is currently unavailable.
      </p>
      <Link
        href="/products"
        className={buttonVariants({ className: "mt-6" })}
      >
        Back to Catalog
      </Link>
    </main>
  );
}
