import Image from "next/image";
import Link from "next/link";
import type { StorefrontProductCard } from "@/lib/services/product.service";
import { formatPhp } from "@/lib/utils/currency";

export function ProductCard({ product }: { product: StorefrontProductCard }) {
  const inStock = product.totalAvailableStock > 0;

  return (
    <Link
      href={`/products/${product.slug}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition hover:border-emerald-600 hover:shadow-sm"
    >
      <div className="relative aspect-square w-full bg-neutral-100">
        {product.primaryImageUrl ? (
          <Image
            src={product.primaryImageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs font-medium uppercase tracking-wider text-neutral-400">
            No Photo Yet
          </div>
        )}
        {!inStock ? (
          <span className="absolute left-3 top-3 rounded-full bg-neutral-900/80 px-2.5 py-0.5 text-xs font-medium text-white">
            Sold Out
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-700">
            {product.categoryName}
          </p>
          <h3 className="mt-1 line-clamp-2 text-base font-semibold text-neutral-900 group-hover:text-emerald-800">
            {product.name}
          </h3>
          {product.brand ? (
            <p className="mt-0.5 text-xs text-neutral-500">{product.brand}</p>
          ) : null}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-base font-bold text-neutral-900">
            {formatPhp(product.displayPriceCentavos)}
          </span>
          <span className="text-xs text-neutral-500">
            {inStock ? `${product.totalAvailableStock} available` : "Restocking"}
          </span>
        </div>
      </div>
    </Link>
  );
}
