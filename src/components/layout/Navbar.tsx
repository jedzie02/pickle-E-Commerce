import { Suspense } from "react";
import Link from "next/link";
import { ShoppingBag, User } from "lucide-react";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";

async function AuthNavLinks() {
  const user = await getCurrentUserWithProfile();

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
      >
        <User className="h-4 w-4" />
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-3">
      {user.role === "admin" ? (
        <Link
          href="/admin"
          className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
        >
          Admin
        </Link>
      ) : null}
      <Link
        href="/account"
        className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 px-3 py-1.5 text-sm font-medium text-neutral-800 hover:bg-neutral-100"
      >
        <User className="h-4 w-4" />
        Account
      </Link>
    </div>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="flex items-center gap-2 text-lg font-bold tracking-tight text-emerald-800"
          >
            <span>Dink &amp; Smash PH</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium text-neutral-600 sm:flex">
            <Link href="/products" className="hover:text-neutral-900">
              Shop All
            </Link>
            <Link
              href="/products?category=pickleball-paddles"
              className="hover:text-neutral-900"
            >
              Paddles
            </Link>
            <Link
              href="/products?category=pickleball-balls"
              className="hover:text-neutral-900"
            >
              Balls
            </Link>
            <Link
              href="/products?category=bags-accessories"
              className="hover:text-neutral-900"
            >
              Bags &amp; Gear
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-neutral-700 hover:bg-neutral-100"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Cart</span>
          </Link>

          <Suspense
            fallback={
              <span className="h-8 w-20 animate-pulse rounded-md bg-neutral-100" />
            }
          >
            <AuthNavLinks />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
