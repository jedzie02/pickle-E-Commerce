import { Suspense } from "react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { BRAND } from "@/lib/brand";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: `Request a password reset link for your ${BRAND.name} account.`,
};

async function ForgotPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await io();
  const params = await searchParams;
  return <ForgotPasswordForm expiredLink={params.error === "expired"} />;
}

export default function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F5] px-4 py-12">
      <Suspense
        fallback={
          <div className="h-72 w-full max-w-md animate-pulse rounded-lg bg-[#DCE2DC]/60" />
        }
      >
        <ForgotPasswordContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
