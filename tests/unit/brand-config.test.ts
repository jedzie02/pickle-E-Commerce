import { describe, expect, it } from "vitest";
import { getBrandConfig, slugifyExportPrefix } from "@/lib/brand";

describe("brand config", () => {
  it("falls back to CourtLab PH defaults when env vars are unset or whitespace", () => {
    expect(getBrandConfig({})).toEqual({
      name: "CourtLab PH",
      tagline: "Pickleball Paddles & Court Gear",
      logoUrl: "/logo.svg",
      logoMarkUrl: "/logo-mark.svg",
      exportPrefix: "courtlab-ph",
    });

    expect(
      getBrandConfig({
        NEXT_PUBLIC_STORE_NAME: "   ",
        NEXT_PUBLIC_STORE_TAGLINE: "",
        NEXT_PUBLIC_STORE_LOGO_URL: "  ",
        NEXT_PUBLIC_STORE_LOGO_MARK_URL: "",
        NEXT_PUBLIC_STORE_EXPORT_PREFIX: "   ",
      })
    ).toEqual({
      name: "CourtLab PH",
      tagline: "Pickleball Paddles & Court Gear",
      logoUrl: "/logo.svg",
      logoMarkUrl: "/logo-mark.svg",
      exportPrefix: "courtlab-ph",
    });
  });

  it("applies custom store branding and derives safe CSV export prefixes", () => {
    expect(
      getBrandConfig({
        NEXT_PUBLIC_STORE_NAME: "Dink & Smash! PH",
        NEXT_PUBLIC_STORE_TAGLINE: "Pro Carbon Paddles",
        NEXT_PUBLIC_STORE_LOGO_URL: "https://cdn.example.ph/logo.png",
        NEXT_PUBLIC_STORE_LOGO_MARK_URL: "/custom-mark.svg",
      })
    ).toEqual({
      name: "Dink & Smash! PH",
      tagline: "Pro Carbon Paddles",
      logoUrl: "https://cdn.example.ph/logo.png",
      logoMarkUrl: "/custom-mark.svg",
      exportPrefix: "dink-smash-ph",
    });

    expect(slugifyExportPrefix("!!!")).toBe("store");
  });

  it("rejects unsafe logo URL schemes and falls back to default assets", () => {
    const cfg = getBrandConfig({
      NEXT_PUBLIC_STORE_LOGO_URL: "javascript:alert(1)",
      NEXT_PUBLIC_STORE_LOGO_MARK_URL: "data:text/html,<script>",
    });
    expect(cfg.logoUrl).toBe("/logo.svg");
    expect(cfg.logoMarkUrl).toBe("/logo-mark.svg");
  });
});
