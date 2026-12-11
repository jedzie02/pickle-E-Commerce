export interface ProductFilterUrlParams {
  query?: string;
  category?: string;
  sort?: string;
  inStock?: boolean;
  level?: string;
  playstyle?: string;
}

export function buildProductsFilterHref(params: ProductFilterUrlParams): string {
  const searchParams = new URLSearchParams();
  const trimmedQuery = params.query?.trim();

  if (trimmedQuery) searchParams.set("q", trimmedQuery);
  if (params.category) searchParams.set("category", params.category);
  if (params.sort && params.sort !== "newest") {
    searchParams.set("sort", params.sort);
  }
  if (params.inStock) searchParams.set("inStock", "true");
  if (params.level) searchParams.set("level", params.level);
  if (params.playstyle) searchParams.set("playstyle", params.playstyle);

  const qs = searchParams.toString();
  return qs ? `/products?${qs}` : "/products";
}
