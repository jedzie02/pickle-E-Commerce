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
import { formatPhp } from "@/lib/utils/currency";

async function LiveStoreShippingNote() {
  await io();
  const settings = await getStoreSettings();
  return (
    <span className="hidden whitespace-nowrap text-xs text-[#5A6772] xl:inline sm:text-sm">
      Free Manila shipping over{" "}
      {formatPhp(settings.free_shipping_threshold_centavos)}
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
        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#DCE2DC] bg-white px-2.5 py-2 text-xs font-medium text-[#0E2439] transition hover:bg-[#F7F8F5] sm:px-3.5 sm:text-sm"
      >
        <User className="h-4 w-4" />
        Sign in
      </Link>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
      {user.role === "admin" ? (
        <Link
          href="/admin"
          className="rounded-full bg-[#C8E636] px-2.5 py-1 text-xs font-bold text-[#0E2439] transition hover:bg-[#b8d62d] sm:px-3"
        >
          Admin
        </Link>
      ) : null}
      <Link
        href="/account"
        className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE2DC] bg-white px-2.5 py-2 text-xs font-medium text-[#0E2439] transition hover:bg-[#F7F8F5] sm:px-3.5 sm:text-sm"
      >
        <User className="h-4 w-4" />
        <span>Account</span>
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
    <div className="flex min-w-0 items-center gap-2 sm:gap-6 lg:gap-8">
      <MobileNavMenu links={links} className="lg:hidden" />
      <Link
        href="/"
        className="flex min-w-0 shrink-0 items-center"
        aria-label={`${BRAND.name} Home`}
      >
        <Image
          src={BRAND.logoUrl}
          alt={BRAND.name}
          width={136}
          height={34}
          priority
          unoptimized={BRAND.logoUrl.startsWith("https://")}
          className="h-7 w-auto sm:h-9"
        />
      </Link>
      <nav className="hidden items-center gap-5 whitespace-nowrap text-sm font-medium text-[#5A6772] lg:flex xl:gap-6">
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="transition hover:text-[#0E2439]"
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
    <header className="sticky top-0 z-30 border-b border-[#DCE2DC] bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-2 px-3 py-3 sm:gap-4 sm:px-8 sm:py-3.5 lg:px-12">
        <Suspense fallback={<StoreNavBrandAndLinks links={STORE_NAV_LINKS} />}>
          <LiveCategoryNav />
        </Suspense>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <Suspense
            fallback={
              <span className="hidden whitespace-nowrap text-xs text-[#5A6772] xl:inline sm:text-sm">
                Free Manila shipping over ₱5,000
              </span>
            }
          >
            <LiveStoreShippingNote />
          </Suspense>
          <Suspense fallback={<CartBadgeLink />}>
            <LiveCartBadge />
          </Suspense>

          <Suspense
            fallback={
              <span className="h-8 w-20 animate-pulse rounded-lg bg-[#DCE2DC]/60" />
            }
          >
            <AuthNavLinks />
          </Suspense>
        </div>
      </div>
    </header>
  );
}
