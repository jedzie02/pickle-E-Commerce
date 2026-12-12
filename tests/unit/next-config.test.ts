import { afterEach, describe, expect, it, vi } from "vitest";

const ORIGINAL_SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

afterEach(() => {
  if (ORIGINAL_SUPABASE_URL === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = ORIGINAL_SUPABASE_URL;
  }
  vi.resetModules();
});

describe("next.config.ts image remotePatterns", () => {
  it("whitelists both product-images and store-assets for the configured Supabase host", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abcxyz.supabase.co";
    vi.resetModules();
    const { default: nextConfig } = await import("../../next.config");
    const patterns = nextConfig.images?.remotePatterns ?? [];

    expect(patterns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          protocol: "https",
          hostname: "abcxyz.supabase.co",
          pathname: "/storage/v1/object/public/product-images/**",
        }),
        expect.objectContaining({
          protocol: "https",
          hostname: "abcxyz.supabase.co",
          pathname: "/storage/v1/object/public/store-assets/**",
        }),
      ])
    );
  });

  it("falls back to *.supabase.co for both buckets when Supabase URL is malformed or unset", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "not-a-valid-url";
    vi.resetModules();
    const { default: nextConfig } = await import("../../next.config");
    const patterns = nextConfig.images?.remotePatterns ?? [];

    expect(patterns).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          protocol: "https",
          hostname: "*.supabase.co",
          pathname: "/storage/v1/object/public/product-images/**",
        }),
        expect.objectContaining({
          protocol: "https",
          hostname: "*.supabase.co",
          pathname: "/storage/v1/object/public/store-assets/**",
        }),
      ])
    );
  });
});
