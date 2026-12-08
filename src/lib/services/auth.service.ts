import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/domain.types";

export class UnauthorizedError extends Error {
  constructor(message = "Authentication required") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends Error {
  constructor(message = "Forbidden: insufficient permissions") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export interface AuthUserProfile {
  userId: string;
  email: string;
  role: UserRole;
  fullName: string | null;
  phone: string | null;
}

/**
 * Pure role check helper so authorization logic is easy to unit test and reuse.
 * Admin satisfies both 'admin' and 'customer' checks; customer only satisfies 'customer'.
 */
export function assertRole(actualRole: UserRole, requiredRole: UserRole): void {
  if (requiredRole === "admin" && actualRole !== "admin") {
    throw new ForbiddenError("Forbidden: admin access required");
  }
}

/**
 * Prevents Open Redirect vulnerabilities by allowing only internal relative paths
 * (e.g. "/checkout"), rejecting external URLs ("https://...") or protocol-relative ("//...").
 */
export function sanitizeRedirectPath(nextPath?: string | null): string {
  if (!nextPath) return "/";
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return "/";
  }
  return trimmed;
}

/**
 * Reads the verified Supabase Auth user and fetches their public.profiles row.
 * Uses supabase.auth.getUser() rather than getSession() so the JWT is verified server-side.
 */
export async function getCurrentUserWithProfile(): Promise<AuthUserProfile | null> {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return {
      userId: user.id,
      email: user.email ?? "",
      role: "customer",
      fullName: null,
      phone: null,
    };
  }

  return {
    userId: profile.id,
    email: profile.email,
    role: profile.role as UserRole,
    fullName: profile.full_name,
    phone: profile.phone,
  };
}

export async function requireCustomer(): Promise<AuthUserProfile> {
  const current = await getCurrentUserWithProfile();
  if (!current) {
    throw new UnauthorizedError("Please sign in to continue.");
  }
  assertRole(current.role, "customer");
  return current;
}

export async function requireAdmin(): Promise<AuthUserProfile & { role: "admin" }> {
  const current = await getCurrentUserWithProfile();
  if (!current) {
    throw new UnauthorizedError("Please sign in to access the admin dashboard.");
  }
  assertRole(current.role, "admin");
  return current as AuthUserProfile & { role: "admin" };
}
