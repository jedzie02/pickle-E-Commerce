"use client";

import { useActionState } from "react";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import {
  resetPasswordAction,
  type AuthActionState,
} from "@/app/actions/auth.actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";

const initialState: AuthActionState = {};

export function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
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
          Choose a new password
        </h1>
        <CardDescription className="text-[#5A6772]">
          Enter a new password of at least 8 characters for your account.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {state.successMessage ? (
          <div className="space-y-4">
            <p className="rounded-md border border-[#1B5E3F]/25 bg-[#F7F8F5] px-3 py-2.5 text-sm text-[#1B5E3F]">
              {state.successMessage}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/account" className={buttonVariants()}>
                Go to My Account
              </Link>
              <Link
                href="/products"
                className={buttonVariants({ variant: "outline" })}
              >
                Browse Gear
              </Link>
            </div>
          </div>
        ) : (
          <form action={formAction} className="space-y-4">
            <input
              type="text"
              name="username"
              autoComplete="username"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              readOnly
              value=""
            />
            <div className="space-y-1.5">
              <Label htmlFor="reset-password">New Password</Label>
              <Input
                id="reset-password"
                name="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="At least 8 characters"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reset-confirm-password">Confirm New Password</Label>
              <Input
                id="reset-confirm-password"
                name="confirmPassword"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
              />
            </div>

            {state.error ? (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {state.error}
              </p>
            ) : null}

            <Button type="submit" className="w-full" disabled={isPending}>
              {isPending ? "Updating password..." : "Update password"}
            </Button>

            <p className="text-center text-sm text-[#5A6772]">
              Need a new link?{" "}
              <Link
                href="/forgot-password"
                className="font-semibold text-[#1B5E3F] underline-offset-4 hover:underline"
              >
                Request reset email
              </Link>
            </p>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
