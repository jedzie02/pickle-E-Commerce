"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { STORE_NAV_LINKS, type NavLinkItem } from "@/components/layout/nav-links";

export function MobileNavMenu({
  links = STORE_NAV_LINKS,
  className = "sm:hidden",
  navId = "mobile-store-nav",
  tone = "light",
}: {
  links?: readonly NavLinkItem[];
  className?: string;
  navId?: string;
  tone?: "light" | "dark";
} = {}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const isDark = tone === "dark";

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={navId}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        className={
          isDark
            ? "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4F82A]"
            : "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#0E1014] transition hover:bg-[#F4F5F6]"
        }
      >
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {open ? (
        <nav
          id={navId}
          aria-label="Mobile navigation"
          className={
            isDark
              ? "absolute inset-x-0 top-full z-40 border-b border-white/10 bg-[#0E1014] px-4 py-4 shadow-2xl"
              : "absolute inset-x-0 top-full z-40 border-b border-[#E5E7EB] bg-white px-4 py-3 shadow-md"
          }
        >
          <ul className="flex flex-col gap-1">
            {links.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={
                    isDark
                      ? "block rounded-lg px-3 py-2.5 font-display text-base font-semibold uppercase tracking-wide text-white transition hover:bg-white/10 hover:text-[#D4F82A]"
                      : "block rounded-lg px-3 py-2.5 text-sm font-medium text-[#0E1014] transition hover:bg-[#F4F5F6]"
                  }
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
