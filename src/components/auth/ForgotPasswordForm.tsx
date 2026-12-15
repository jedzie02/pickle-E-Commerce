"use client";

import { useActionState } from "react";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import {
  forgotPasswordAction,
  type AuthActionState,
} from "@/app/actions/auth.actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

const initialState: AuthActionState = {};

export function ForgotPasswordForm({
  expiredLink = false,
}: {
  expiredLink?: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    forgotPasswordAction,
    initialState
  );

  return (
    <Card className="w-full max-w-md rounded-lg border-[#DCE2DC] bg-white shadow-none">
      <CardHeader className="space-y-1">
        <Link
          href="/"
          className="inline-block w-fit text-xs font-bold uppercase tracking-wider text-[#1B5E3F] underline-offset-4 hover:underline"
        >
          {BRAND.name}
        </Link>
        <h1 className="font-display text-2xl font-extrabold text-[#0E2439]">
          Reset your password
        </h1>
        <CardDescription className="text-[#5A6772]">
          Enter the email linked to your account and we&apos;ll send you a reset link.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form action={formAction} className="space-y-4">
          {expiredLink && !state.successMessage ? (
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              That reset link expired or was already used. Request a fresh link below.
            </p>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="forgot-email">Email</Label>
            <Input
              id="forgot-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
            />
          </div>

          {state.error ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {state.error}
            </p>
          ) : null}

          {state.successMessage ? (
            <p className="rounded-md border border-[#1B5E3F]/25 bg-[#F7F8F5] px-3 py-2 text-sm text-[#1B5E3F]">
              {state.successMessage}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? "Sending reset link..." : "Send reset link"}
          </Button>

          <p className="text-center text-sm text-[#5A6772]">
            Remembered your password?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#1B5E3F] underline-offset-4 hover:underline"
            >
              Back to sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
