import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockSignUp, mockRedirect } = vi.hoisted(() => ({
  mockSignUp: vi.fn(),
  mockRedirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: mockRedirect,
}));

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: {
      signUp: mockSignUp,
    },
  })),
}));

import { registerAction } from "@/app/actions/auth.actions";

function makeFormData(
  email = "player@pickleball.ph",
  fullName = "Juan Dela Cruz",
  password = "StrongPassword123"
) {
  const fd = new FormData();
  fd.set("fullName", fullName);
  fd.set("email", email);
  fd.set("password", password);
  fd.set("next", "/products");
  return fd;
}

describe("registerAction concurrency & error resilience", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a friendly message on 429 rate-limit errors", async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { status: 429, message: "Email rate limit exceeded", code: "over_email_send_rate_limit" },
    });

    const res = await registerAction({}, makeFormData());
    expect(res.error).toMatch(/too many sign-up attempts/i);
  });

  it("returns a friendly message on duplicate email errors", async () => {
    mockSignUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { status: 422, message: "User already registered", code: "user_already_exists" },
    });

    const res = await registerAction({}, makeFormData());
    expect(res.error).toMatch(/already exists/i);
  });

  it("catches unexpected thrown exceptions without crashing", async () => {
    mockSignUp.mockRejectedValueOnce(new Error("ECONNRESET"));

    const res = await registerAction({}, makeFormData());
    expect(res.error).toMatch(/unable to complete sign-up/i);
  });

  it("handles 100 concurrent registerAction calls cleanly without unhandled rejections", async () => {
    let callCounter = 0;
    mockSignUp.mockImplementation(async () => {
      const idx = callCounter++;
      if (idx % 3 === 1) {
        return {
          data: { user: null, session: null },
          error: { status: 429, message: "rate limit", code: "over_request_rate_limit" },
        };
      }
      if (idx % 3 === 2) {
        return {
          data: { user: null, session: null },
          error: { status: 422, message: "User already registered" },
        };
      }
      return {
        data: { user: { id: `user-${idx}` }, session: null },
        error: null,
      };
    });

    const results = await Promise.all(
      Array.from({ length: 100 }, (_, i) =>
        registerAction({}, makeFormData(`user${i}@example.com`))
      )
    );

    expect(results).toHaveLength(100);
    expect(mockSignUp).toHaveBeenCalledTimes(100);
    for (const r of results) {
      expect(Boolean(r.error || r.successMessage)).toBe(true);
    }
  });

  it("passes emailRedirectTo using NEXT_PUBLIC_SITE_URL and sanitized next path", async () => {
    const prevSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
    process.env.NEXT_PUBLIC_SITE_URL = "https://courtlab.ph/";
    try {
      mockSignUp.mockResolvedValueOnce({
        data: { user: { id: "user-1" }, session: null },
        error: null,
      });

      const res = await registerAction({}, makeFormData());
      expect(res.successMessage).toMatch(/confirm your address/i);
      expect(mockSignUp).toHaveBeenCalledWith(
        expect.objectContaining({
          options: expect.objectContaining({
            emailRedirectTo: "https://courtlab.ph/auth/callback?next=%2Fproducts",
          }),
        })
      );
    } finally {
      if (prevSiteUrl === undefined) {
        delete process.env.NEXT_PUBLIC_SITE_URL;
      } else {
        process.env.NEXT_PUBLIC_SITE_URL = prevSiteUrl;
      }
    }
  });
});
