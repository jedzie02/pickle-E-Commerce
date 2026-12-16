import { Suspense } from "react";
import { io } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BRAND } from "@/lib/brand";
import { logoutAction } from "@/app/actions/auth.actions";
import {
  ForbiddenError,
  requireAdmin,
  UnauthorizedError,
} from "@/lib/services/auth.service";
import { MobileNavMenu } from "@/components/layout/MobileNavMenu";
import { ADMIN_NAV_LINKS } from "@/components/layout/nav-links";
import { Button } from "@/components/ui/button";

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await io();
  let adminEmail = "";
  try {
    const admin = await requireAdmin();
    adminEmail = admin.email;
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      redirect("/login?next=/admin");
    }
    if (err instanceof ForbiddenError) {
      redirect("/");
    }
    throw err;
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-neutral-50">
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3 lg:gap-6">
            <MobileNavMenu
              links={ADMIN_NAV_LINKS}
              className="lg:hidden"
              navId="mobile-admin-nav"
            />
            <Link
              href="/admin"
              className="flex shrink-0 items-center gap-2 whitespace-nowrap text-base font-bold text-[#0E2439] sm:text-lg"
            >
              <Image
                src={BRAND.logoMarkUrl}
                alt=""
                width={28}
                height={28}
                unoptimized={BRAND.logoMarkUrl.startsWith("https://")}
                className="h-7 w-7 shrink-0"
              />
              <span>{BRAND.name} Admin</span>
            </Link>
            <nav className="hidden items-center gap-4 whitespace-nowrap text-sm text-neutral-600 lg:flex">
              {ADMIN_NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="hover:text-neutral-900"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden max-w-[200px] truncate text-xs text-neutral-500 xl:inline">
              {adminEmail}
            </span>
            <form action={logoutAction}>
              <Button type="submit" variant="outline" size="sm">
                Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl min-w-0 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div
          data-products-loading="true"
          aria-hidden="true"
          className="min-h-screen w-full bg-[#0E1014]"
        />
      }
    >
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
