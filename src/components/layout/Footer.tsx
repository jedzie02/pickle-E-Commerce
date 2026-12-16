import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#0E1014] text-[#A1A9B8]">
      <div className="mx-auto w-full max-w-[1600px] px-4 py-12 sm:px-8 lg:px-12">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-md space-y-3">
            <Link href="/" className="inline-flex items-center gap-2">
              {BRAND.logoUrl.startsWith("https://") ? (
                <Image
                  src={BRAND.logoUrl}
                  alt={BRAND.name}
                  width={144}
                  height={36}
                  unoptimized={BRAND.logoUrl.startsWith("https://")}
                  className="h-9 w-auto"
                />
              ) : (
                <>
                  <Image
                    src={BRAND.logoMarkUrl}
                    alt=""
                    width={30}
                    height={30}
                    className="h-7 w-7 rounded-md ring-1 ring-white/15"
                  />
                  <span className="font-display text-xl font-bold uppercase tracking-wider text-white">
                    {BRAND.name.replace(/\s+PH$/i, "")}
                  </span>
                  {/\bPH$/i.test(BRAND.name) ? (
                    <span className="rounded bg-[#D4F82A] px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-[#0E1014]">
                      PH
                    </span>
                  ) : null}
                </>
              )}
            </Link>
            <p className="text-sm leading-relaxed text-[#A1A9B8]">
              Dedicated single-brand Philippine pickleball store for raw carbon paddles, outdoor balls, court bags, and match-ready footwear—stocked locally in PHP with live inventory.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 font-mono text-[11px] uppercase tracking-wider text-white/80">
              <span className="rounded border border-white/15 bg-white/5 px-2.5 py-1">
                PHP (₱) Pricing
              </span>
              <span className="rounded border border-white/15 bg-white/5 px-2.5 py-1">
                Stripe Card
              </span>
              <span className="rounded border border-white/15 bg-white/5 px-2.5 py-1">
                GCash QR
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-12 text-sm">
            <div className="space-y-3">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-white">
                Shop
              </p>
              <div className="flex flex-col gap-2 font-medium">
                <Link
                  href="/products"
                  className="transition hover:text-[#D4F82A]"
                >
                  Catalog
                </Link>
                <Link
                  href="/products#paddle-quiz"
                  className="transition hover:text-[#D4F82A]"
                >
                  30s Paddle Quiz
                </Link>
                <Link
                  href="/account"
                  className="transition hover:text-[#D4F82A]"
                >
                  My Account
                </Link>
                <Link
                  href="/orders/track"
                  className="transition hover:text-[#D4F82A]"
                >
                  Track Order
                </Link>
                <Link href="/cart" className="transition hover:text-[#D4F82A]">
                  Shopping Bag
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-white">
                Store Policies
              </p>
              <div className="flex flex-col gap-2 font-medium">
                <Link
                  href="/warranty"
                  className="transition hover:text-[#D4F82A]"
                >
                  30-Day Warranty
                </Link>
                <Link
                  href="/shipping"
                  className="transition hover:text-[#D4F82A]"
                >
                  Shipping &amp; Delivery
                </Link>
                <Link
                  href="/contact"
                  className="transition hover:text-[#D4F82A]"
                >
                  Contact &amp; Support
                </Link>
                <Link
                  href="/privacy"
                  className="transition hover:text-[#D4F82A]"
                >
                  Privacy Policy
                </Link>
                <Link href="/terms" className="transition hover:text-[#D4F82A]">
                  Terms of Service
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 font-mono text-xs text-[#A1A9B8]">
          <span>© {BRAND.name}. All rights reserved.</span>
          <span>Nationwide Philippine Delivery · 30-Day Manufacturing Defect Warranty</span>
        </div>
      </div>
    </footer>
  );
}
