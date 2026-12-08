"use server";

import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/services/auth.service";
import { loginSchema, registerSchema } from "@/lib/validators/auth.validator";

export interface AuthActionState {
  error?: string;
  successMessage?: string;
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

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: {
        full_name: parsed.data.fullName,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // If Supabase requires email confirmation, session is null until link is clicked.
  if (!data.session) {
    return {
      successMessage:
        "Account created! Please check your email inbox to confirm your address before signing in.",
    };
  }

  const nextPath = sanitizeRedirectPath(
    typeof formData.get("next") === "string"
      ? (formData.get("next") as string)
      : "/"
  );
  redirect(nextPath);
}

export async function logoutAction(): Promise<void> {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/");
}
