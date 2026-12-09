import { Suspense } from "react";
import { io } from "next/cache";
import { RegisterForm } from "@/components/auth/RegisterForm";
import { sanitizeRedirectPath } from "@/lib/services/auth.service";

async function RegisterContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  await io();
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next);
  return <RegisterForm nextPath={nextPath} />;
}

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12">
      <Suspense fallback={<div className="text-sm text-neutral-500">Loading registration...</div>}>
        <RegisterContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
