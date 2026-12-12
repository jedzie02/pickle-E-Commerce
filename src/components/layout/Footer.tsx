import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";

export function Footer() {
  return (
    <footer className="border-t border-[#DCE2DC] bg-white">
      <div className="mx-auto flex w-full max-w-[1600px] flex-col justify-between gap-8 px-4 py-10 text-sm text-[#5A6772] sm:flex-row sm:px-8 lg:px-12">
        <div className="max-w-md">
          <Link href="/" className="inline-block">
            <Image
              src={BRAND.logoUrl}
              alt={BRAND.name}
              width={144}
              height={36}
              unoptimized={BRAND.logoUrl.startsWith("https://")}
              className="h-9 w-auto"
            />
          </Link>
          <p className="mt-2">
            Dedicated single-brand Philippine pickleball store for paddles, outdoor balls, court bags, and accessories.
          </p>
        </div>
        <div className="flex flex-wrap gap-10">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E2439]">
              Shop
            </p>
            <div className="flex flex-col gap-1.5 font-medium">
              <Link href="/products" className="transition hover:text-[#1B5E3F]">
                Catalog
              </Link>
              <Link href="/account" className="transition hover:text-[#1B5E3F]">
                My Account
              </Link>
              <Link href="/orders/track" className="transition hover:text-[#1B5E3F]">
                Track Order
              </Link>
              <Link href="/cart" className="transition hover:text-[#1B5E3F]">
                Shopping Bag
              </Link>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#0E2439]">
              Store Policies
            </p>
            <div className="flex flex-col gap-1.5 font-medium">
              <Link href="/warranty" className="transition hover:text-[#1B5E3F]">
                30-Day Warranty
              </Link>
              <Link href="/shipping" className="transition hover:text-[#1B5E3F]">
                Shipping &amp; Delivery
              </Link>
              <Link href="/contact" className="transition hover:text-[#1B5E3F]">
                Contact &amp; Support
              </Link>
              <Link href="/privacy" className="transition hover:text-[#1B5E3F]">
                Privacy Policy
              </Link>
              <Link href="/terms" className="transition hover:text-[#1B5E3F]">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
