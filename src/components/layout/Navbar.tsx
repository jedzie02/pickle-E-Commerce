import { Suspense } from "react";
import { io } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { User } from "lucide-react";
import { CartBadgeLink } from "@/components/cart/CartBadgeLink";
import { MobileNavMenu } from "@/components/layout/MobileNavMenu";
import {
  buildStoreNavLinks,
  STORE_NAV_LINKS,
  type NavLinkItem,
} from "@/components/layout/nav-links";
import { BRAND } from "@/lib/brand";
import { getCurrentUserWithProfile } from "@/lib/services/auth.service";
import { listCategories } from "@/lib/services/category.service";
import { getStoreSettings } from "@/lib/services/settings.service";

function BrandWordmark() {
  if (BRAND.logoUrl.startsWith("https://")) {
    return (
      <Image
        src={BRAND.logoUrl}
        alt={BRAND.name}
        width={136}
        height={34}
        priority
        unoptimized={BRAND.logoUrl.startsWith("https://")}
        className="h-7 w-auto sm:h-8"
      />
    );
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Image
        src={BRAND.logoMarkUrl}
        alt=""
        width={28}
        height={28}
        priority
        className="h-7 w-7 shrink-0 rounded-md ring-1 ring-white/15"
      />
      <span className="font-display text-lg font-bold uppercase tracking-wider text-white sm:text-xl">
        {BRAND.name.replace(/\s+PH$/i, "")}
      </span>
      {/\bPH$/i.test(BRAND.name) ? (
        <span className="hidden rounded bg-[#D4F82A] px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-[#0E1014] sm:inline-block">
          PH
        </span>
      ) : null}
    </span>
  );
}

async function LiveCartBadge() {
  await io();
  const settings = await getStoreSettings();
  return (
    <CartBadgeLink
      freeShippingThresholdCentavos={settings.free_shipping_threshold_centavos}
    />
  );
}

async function AuthNavLinks() {
  await io();
  const user = await getCurrentUserWithProfile();

  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F82A] sm:px-3.5 sm:py-2"
      >
        <User className="h-3.5 w-3.5" />
        <span>Sign in</span>
      </Link>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
      {user.role === "admin" ? (
        <Link
          href="/admin"
          className="hidden rounded-full bg-[#1D4ED8] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white transition hover:bg-[#1E40AF] sm:inline-block"
        >
          Admin
        </Link>
      ) : null}
      <Link
        href="/account"
        aria-label="Account"
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/5 p-2 text-xs font-semibold text-white transition hover:border-white/30 hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F82A] sm:px-3.5 sm:py-2"
      >
        <User className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Account</span>
      </Link>
    </div>
  );
}

function StoreNavBrandAndLinks({
  links,
}: {
  links: readonly NavLinkItem[];
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5 sm:gap-6 lg:gap-10">
      <MobileNavMenu links={links} className="lg:hidden" tone="dark" />
      <Link
        href="/"
        className="flex min-w-0 shrink-0 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F82A] rounded"
        aria-label={`${BRAND.name} Home`}
      >
        <BrandWordmark />
      </Link>
      <nav className="hidden items-center gap-6 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.08em] text-[#A1A9B8] lg:flex xl:gap-7">
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="transition hover:text-white focus-visible:text-[#D4F82A] focus-visible:outline-none"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

async function LiveCategoryNav() {
  await io();
  const categories = await listCategories({ activeOnly: true });
  return <StoreNavBrandAndLinks links={buildStoreNavLinks(categories)} />;
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0E1014]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-8 sm:py-3.5 lg:px-12">
        <Suspense fallback={<StoreNavBrandAndLinks links={STORE_NAV_LINKS} />}>
          <LiveCategoryNav />
        </Suspense>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <Suspense fallback={<CartBadgeLink />}>
            <LiveCartBadge />
          </Suspense>

          <Suspense
            fallback={
              <span className="h-8 w-20 animate-pulse rounded-full bg-white/10" />
            }
          >
            <AuthNavLinks />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
