import type { MetadataRoute } from "next";
import { resolveSiteUrl } from "@/lib/services/payment.service";

export default function robots(): MetadataRoute.Robots {
  let siteUrl = "http://localhost:3000";
  try {
    siteUrl = resolveSiteUrl();
  } catch {
    siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "") ||
      "http://localhost:3000";
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/account",
          "/checkout",
          "/orders/track",
          "/api",
          "/auth",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
