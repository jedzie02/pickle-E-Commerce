import { Suspense } from "react";
import { io } from "next/cache";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { sanitizeRedirectPath } from "@/lib/services/auth.service";

async function RegisterContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; email?: string }>;
}) {
  await io();
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next);
  const defaultEmail = params.email?.trim() ?? "";
  return <RegisterForm nextPath={nextPath} defaultEmail={defaultEmail} />;
}

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; email?: string }>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F7F8F5] px-4 py-12">
      <Suspense fallback={<div className="text-sm text-[#5A6772]">Loading registration...</div>}>
        <RegisterContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
