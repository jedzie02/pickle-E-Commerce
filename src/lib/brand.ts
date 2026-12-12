export interface BrandConfig {
  name: string;
  tagline: string;
  logoUrl: string;
  logoMarkUrl: string;
  exportPrefix: string;
}

const DEFAULT_STORE_NAME = "CourtLab PH";
const DEFAULT_STORE_TAGLINE = "Pickleball Paddles & Court Gear";
const DEFAULT_LOGO_URL = "/logo.svg";
const DEFAULT_LOGO_MARK_URL = "/logo-mark.svg";

function readNonEmpty(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : fallback;
}

function sanitizeAssetUrl(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  if (trimmed.startsWith("https://")) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "https:") {
        return trimmed;
      }
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export function slugifyExportPrefix(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "store";
}

function readPublicBrandEnv(): Record<string, string | undefined> {
  return {
    NEXT_PUBLIC_STORE_NAME: process.env.NEXT_PUBLIC_STORE_NAME,
    NEXT_PUBLIC_STORE_TAGLINE: process.env.NEXT_PUBLIC_STORE_TAGLINE,
    NEXT_PUBLIC_STORE_LOGO_URL: process.env.NEXT_PUBLIC_STORE_LOGO_URL,
    NEXT_PUBLIC_STORE_LOGO_MARK_URL: process.env.NEXT_PUBLIC_STORE_LOGO_MARK_URL,
    NEXT_PUBLIC_STORE_EXPORT_PREFIX: process.env.NEXT_PUBLIC_STORE_EXPORT_PREFIX,
  };
}

export function getBrandConfig(
  env: Record<string, string | undefined> = readPublicBrandEnv()
): BrandConfig {
  const name = readNonEmpty(env.NEXT_PUBLIC_STORE_NAME, DEFAULT_STORE_NAME);
  const tagline = readNonEmpty(
    env.NEXT_PUBLIC_STORE_TAGLINE,
    DEFAULT_STORE_TAGLINE
  );
  const logoUrl = sanitizeAssetUrl(
    env.NEXT_PUBLIC_STORE_LOGO_URL,
    DEFAULT_LOGO_URL
  );
  const logoMarkUrl = sanitizeAssetUrl(
    env.NEXT_PUBLIC_STORE_LOGO_MARK_URL,
    DEFAULT_LOGO_MARK_URL
  );
  const explicitPrefix = env.NEXT_PUBLIC_STORE_EXPORT_PREFIX?.trim();
  const exportPrefix = slugifyExportPrefix(explicitPrefix || name);

  return {
    name,
    tagline,
    logoUrl,
    logoMarkUrl,
    exportPrefix,
  };
}

export const BRAND: BrandConfig = getBrandConfig();
