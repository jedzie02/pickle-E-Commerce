import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-6 px-4 py-10 text-sm text-neutral-600 sm:flex-row sm:px-6">
        <div>
          <p className="font-semibold text-neutral-900">Dink &amp; Smash PH</p>
          <p className="mt-1">
            Official Philippine retail store for pickleball paddles, balls, bags, grips, and court gear.
          </p>
        </div>
        <div className="flex gap-6">
          <Link href="/products" className="hover:text-neutral-900">
            Catalog
          </Link>
          <Link href="/account" className="hover:text-neutral-900">
            My Account
          </Link>
          <Link href="/cart" className="hover:text-neutral-900">
            Shopping Cart
          </Link>
        </div>
      </div>
    </footer>
  );
}
