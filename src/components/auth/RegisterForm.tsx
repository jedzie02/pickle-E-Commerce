"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import {
  registerAction,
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

function SubmitButton({ isActionPending }: { isActionPending: boolean }) {
  const { pending } = useFormStatus();
  const disabled = pending || isActionPending;

  return (
    <Button type="submit" className="w-full" disabled={disabled} aria-busy={disabled}>
      {disabled ? "Creating account..." : "Create account"}
    </Button>
  );
}

export function RegisterForm({
  nextPath,
  defaultEmail = "",
}: {
  nextPath: string;
  defaultEmail?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    registerAction,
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
          Create an account
        </h1>
        <CardDescription className="text-[#5A6772]">
          Track your pickleball orders and save delivery details in the Philippines.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          action={formAction}
          onSubmit={(e) => {
            if (isPending) e.preventDefault();
          }}
          className="space-y-4"
        >
          <input type="hidden" name="next" value={nextPath} />

          <div className="space-y-1.5">
            <Label htmlFor="register-full-name">Full Name</Label>
            <Input
              id="register-full-name"
              name="fullName"
              type="text"
              required
              autoComplete="name"
              placeholder="Juan Dela Cruz"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-email">Email</Label>
            <Input
              id="register-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue={defaultEmail}
              placeholder="you@example.com"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="register-password">Password</Label>
            <Input
              id="register-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="At least 8 characters"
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

          <SubmitButton isActionPending={isPending} />

          <p className="text-center text-sm text-[#5A6772]">
            Already have an account?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(nextPath)}`}
              className="font-semibold text-[#1B5E3F] underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  );
}
