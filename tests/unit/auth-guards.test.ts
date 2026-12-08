import { describe, expect, it } from "vitest";
import { assertRole, sanitizeRedirectPath } from "@/lib/services/auth.service";

describe("auth role guards", () => {
  it("allows admin role when admin is required", () => {
    expect(() => assertRole("admin", "admin")).not.toThrow();
  });

  it("throws Forbidden when customer attempts admin access", () => {
    expect(() => assertRole("customer", "admin")).toThrow(/Forbidden/i);
  });

  it("allows both customer and admin roles for customer routes", () => {
    expect(() => assertRole("customer", "customer")).not.toThrow();
    expect(() => assertRole("admin", "customer")).not.toThrow();
  });
});

describe("sanitizeRedirectPath", () => {
  it("keeps safe relative internal paths", () => {
    expect(sanitizeRedirectPath("/checkout")).toBe("/checkout");
    expect(sanitizeRedirectPath("/admin/orders?status=pending")).toBe(
      "/admin/orders?status=pending"
    );
  });

  it("falls back to / for external URLs or protocol-relative paths", () => {
    expect(sanitizeRedirectPath("https://evil.example.com")).toBe("/");
    expect(sanitizeRedirectPath("//evil.example.com")).toBe("/");
    expect(sanitizeRedirectPath("")).toBe("/");
    expect(sanitizeRedirectPath(undefined)).toBe("/");
  });
});
