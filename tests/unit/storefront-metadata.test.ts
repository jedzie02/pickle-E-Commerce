import { describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => ({
  Geist: () => ({ variable: "--font-geist-sans" }),
  Geist_Mono: () => ({ variable: "--font-geist-mono" }),
  Plus_Jakarta_Sans: () => ({ variable: "--font-display" }),
}));

vi.mock("@/app/globals.css", () => ({}));

import { metadata } from "@/app/layout";
import { DEFAULT_STORE_SETTINGS } from "@/lib/services/settings.service";
import { formatPhp } from "@/lib/utils/currency";

describe("Root metadata & policy shipping defaults", () => {
  it("configures CourtLab PH title template and OpenGraph metadata", () => {
    expect(metadata.title).toEqual({
      default: "CourtLab PH | Pickleball Paddles & Court Gear",
      template: "%s | CourtLab PH",
    });
    expect(metadata.description).toContain("Philippines");
    expect(metadata.openGraph).toMatchObject({
      siteName: "CourtLab PH",
      locale: "en_PH",
      type: "website",
    });
    expect(metadata.icons).toEqual({
      icon: "/logo-mark.svg",
    });
  });

  it("formats DEFAULT_STORE_SETTINGS shipping rates and free threshold accurately", () => {
    expect(formatPhp(DEFAULT_STORE_SETTINGS.metro_manila_shipping_centavos)).toBe(
      "₱150.00"
    );
    expect(formatPhp(DEFAULT_STORE_SETTINGS.provincial_shipping_centavos)).toBe(
      "₱250.00"
    );
    expect(
      formatPhp(DEFAULT_STORE_SETTINGS.free_shipping_threshold_centavos)
    ).toBe("₱5,000.00");
  });
});
