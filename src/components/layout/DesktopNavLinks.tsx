"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import type { NavLinkItem } from "@/components/layout/nav-links";
import { TELEMETRY_EASE } from "@/components/motion/StorefrontMotion";

function isLinkActive(
  href: string,
  pathname: string,
  activeCategory: string
): boolean {
  if (href === "/products") {
    return pathname === "/products" && !activeCategory;
  }
  if (href.startsWith("/products?category=")) {
    const targetCategory = decodeURIComponent(
      href.slice("/products?category=".length)
    );
    return pathname === "/products" && activeCategory === targetCategory;
  }
  return pathname === href;
}

function DesktopNavLinksInner({ links }: { links: readonly NavLinkItem[] }) {
  const pathname = usePathname() || "/";
  const searchParams = useSearchParams();
  const activeCategory = searchParams?.get("category") ?? "";

  return (
    <nav className="hidden items-center gap-6 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.08em] text-[#A1A9B8] lg:flex xl:gap-7">
      {links.map((item) => {
        const active = isLinkActive(item.href, pathname, activeCategory);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`relative py-1 transition-colors focus-visible:text-[#D4F82A] focus-visible:outline-none ${
              active ? "text-white" : "hover:text-white"
            }`}
          >
            <span>{item.label}</span>
            {active ? (
              <motion.span
                layoutId="desktop-nav-active-underline"
                transition={{ duration: 0.24, ease: TELEMETRY_EASE }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 -bottom-1 h-[2px] rounded-full bg-[#D4F82A]"
              />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

function StaticNavLinksFallback({ links }: { links: readonly NavLinkItem[] }) {
  return (
    <nav className="hidden items-center gap-6 whitespace-nowrap text-xs font-semibold uppercase tracking-[0.08em] text-[#A1A9B8] lg:flex xl:gap-7">
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="relative py-1 transition hover:text-white focus-visible:text-[#D4F82A] focus-visible:outline-none"
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

export function DesktopNavLinks({ links }: { links: readonly NavLinkItem[] }) {
  return (
    <Suspense fallback={<StaticNavLinksFallback links={links} />}>
      <DesktopNavLinksInner links={links} />
    </Suspense>
  );
}
