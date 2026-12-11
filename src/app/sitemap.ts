import type { MetadataRoute } from "next";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { resolveSiteUrl } from "@/lib/services/payment.service";

const STATIC_ROUTES = [
  "",
  "/products",
  "/shipping",
  "/warranty",
  "/contact",
  "/privacy",
  "/terms",
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let siteUrl = "http://localhost:3000";
  try {
    siteUrl = resolveSiteUrl();
  } catch {
    siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "") ||
      "http://localhost:3000";
  }

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${siteUrl}${route}`,
    changeFrequency: route === "" || route === "/products" ? "daily" : "monthly",
    priority: route === "" ? 1 : route === "/products" ? 0.9 : 0.5,
  }));

  try {
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      return staticEntries;
    }

    const supabase = createAdminSupabaseClient();
    const { data: products, error } = await supabase
      .from("products")
      .select("slug, updated_at, categories!inner(is_active)")
      .eq("is_active", true)
      .eq("categories.is_active", true)
      .order("updated_at", { ascending: false });

    if (error || !products) {
      return staticEntries;
    }

    const productEntries: MetadataRoute.Sitemap = products.map((product) => ({
      url: `${siteUrl}/products/${encodeURIComponent(product.slug)}`,
      lastModified: product.updated_at ? new Date(product.updated_at) : undefined,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

    return [...staticEntries, ...productEntries];
  } catch {
    return staticEntries;
  }
}
