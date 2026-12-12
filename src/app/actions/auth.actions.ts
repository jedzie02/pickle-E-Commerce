"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/services/auth.service";
import { resolveSiteUrl } from "@/lib/services/payment.service";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validators/auth.validator";

export interface AuthActionState {
  error?: string;
  successMessage?: string;
}

function mapSignUpError(error: {
  message?: string;
  status?: number;
  code?: string;
}): string {
  const msg = (error.message ?? "").toLowerCase();
  const code = (error.code ?? "").toLowerCase();

  if (
    error.status === 429 ||
    code.includes("rate_limit") ||
    msg.includes("rate limit") ||
    msg.includes("too many requests")
  ) {
    return "Too many sign-up attempts right now. Please wait a minute and try again.";
  }

  if (
    code === "user_already_exists" ||
    msg.includes("already registered") ||
    msg.includes("already exists")
  ) {
    return "An account with this email already exists. Try signing in instead.";
  }

  return error.message || "Unable to complete sign-up right now. Please try again.";
}

export async function loginAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid login input." };
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  const nextPath = sanitizeRedirectPath(
    typeof formData.get("next") === "string"
      ? (formData.get("next") as string)
      : "/"
  );

  // redirect() throws a special Next.js control-flow error; keep outside try/catch.
  redirect(nextPath);
}

export async function registerAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid registration details.",
    };
  }

  const nextPath = sanitizeRedirectPath(
    typeof formData.get("next") === "string"
      ? (formData.get("next") as string)
      : "/"
  );

  let signUpResult: Awaited<
    ReturnType<Awaited<ReturnType<typeof createServerSupabaseClient>>["auth"]["signUp"]>
  >;

  try {
    const supabase = await createServerSupabaseClient();
    const emailRedirectTo = `${resolveSiteUrl()}/auth/callback?next=${encodeURIComponent(
      nextPath
    )}`;
    signUpResult = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo,
        data: {
          full_name: parsed.data.fullName,
        },
      },
    });
  } catch (err) {
    console.warn(
      "[auth] signUp threw unexpected error:",
      err instanceof Error ? err.message : String(err)
    );
    return {
      error: "Unable to complete sign-up right now. Please try again.",
    };
  }

  const { data, error } = signUpResult;

  if (error) {
    return { error: mapSignUpError(error) };
  }

  // If Supabase requires email confirmation, session is null until link is clicked.
  if (!data.session) {
    return {
      successMessage:
        "Account created! Please check your email inbox to confirm your address before signing in.",
    };
  }

  redirect(nextPath);
}

export async function logoutAction(): Promise<void> {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/");
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please enter a valid email address.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const redirectTo = `${resolveSiteUrl()}/auth/callback?next=/reset-password`;

  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo,
  });

  if (error) {
    console.warn("[auth] resetPasswordForEmail failed:", error.message);
  }

  // Always return a generic message to avoid account enumeration.
  return {
    successMessage:
      "If an account exists for that email, we've sent a password reset link. Please check your inbox and spam folder.",
  };
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Please check your new password.",
    };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error:
        "Your reset link has expired or is invalid. Please request a new password reset email.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  return {
    successMessage:
      "Your password has been updated. You can now continue to your account.",
  };
}
