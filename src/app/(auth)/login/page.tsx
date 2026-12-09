import { Suspense } from "react";
import { io } from "next/cache";
import { LoginForm } from "@/components/auth/LoginForm";
import { sanitizeRedirectPath } from "@/lib/services/auth.service";

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  await io();
  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next);
  return <LoginForm nextPath={nextPath} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 px-4 py-12">
      <Suspense fallback={<div className="text-sm text-neutral-500">Loading sign in...</div>}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
