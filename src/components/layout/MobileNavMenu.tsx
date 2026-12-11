"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { STORE_NAV_LINKS, type NavLinkItem } from "@/components/layout/nav-links";

export function MobileNavMenu({
  links = STORE_NAV_LINKS,
  className = "sm:hidden",
  navId = "mobile-store-nav",
}: {
  links?: readonly NavLinkItem[];
  className?: string;
  navId?: string;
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

  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={navId}
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DCE2DC] bg-white text-[#0E2439] transition hover:bg-[#F7F8F5]"
      >
        {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>

      {open ? (
        <nav
          id={navId}
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full z-40 border-b border-[#DCE2DC] bg-white px-4 py-3 shadow-md"
        >
          <ul className="flex flex-col gap-1">
            {links.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[#0E2439] transition hover:bg-[#F7F8F5] hover:text-[#1B5E3F]"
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
