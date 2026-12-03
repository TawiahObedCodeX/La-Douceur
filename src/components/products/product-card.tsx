import Link from "next/link";
import type { Category, Product } from "@/lib/types";
import { ArrowUpRight, Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/display";
import { formatMoney } from "@/lib/utils";
import { QuickAddButton } from "@/components/products/quick-add-button";
import { LoadingImage } from "@/components/loading/loading-image";

export type ProductCardData = Pick<
  Product,
  "id" | "name" | "slug" | "description" | "image" | "basePrice" | "salePrice" | "isAvailable" | "isFeatured" | "preparationTime"
> & {
  category?: Pick<Category, "name"> | null;
  variants?: { id: string; additionalPrice: number; sortOrder: number; isAvailable: boolean }[];
};

export function ProductCard({
  product,
  currency,
}: {
  product: ProductCardData;
  currency: string;
}) {
  const price = product.salePrice ?? product.basePrice;
  // Quick add uses the cheapest available option so the amount charged matches
  // the price shown on the card. Customers who want a different size can open
  // the product page to choose it.
  const defaultVariantId =
    [...(product.variants ?? [])]
      .filter((variant) => variant.isAvailable)
      .sort((a, b) => a.additionalPrice - b.additionalPrice || a.sortOrder - b.sortOrder)[0]?.id ?? null;

  return (
    <article className="card-surface group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lift">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-ash-100">
        {product.image ? (
          <LoadingImage
            src={product.image}
            alt={product.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <span className="flex h-full items-center justify-center text-sm text-ash-400">Image coming soon</span>
        )}
        <div className="absolute left-3 top-3 flex gap-2">
          {product.isFeatured && <Badge tone="citrus">Featured</Badge>}
          {!product.isAvailable && <Badge tone="danger">Unavailable</Badge>}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        {product.category && <p className="eyebrow mb-2">{product.category.name}</p>}
        <Link href={`/products/${product.slug}`} className="font-display text-xl leading-tight text-ash-800 hover:text-ash-500">
          {product.name}
        </Link>
        <p className="mt-2 line-clamp-2 flex-1 text-sm leading-6 text-ash-500">{product.description}</p>
        {product.preparationTime && (
          <p className="mt-3 flex items-center gap-1.5 text-xs text-ash-400">
            <Clock3 className="h-3.5 w-3.5" /> {product.preparationTime} min preparation
          </p>
        )}
        <div className="mt-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-lg font-semibold text-ash-800">{formatMoney(price, currency)}</p>
            {product.salePrice != null && product.salePrice < product.basePrice && (
              <p className="text-xs text-ash-400 line-through">{formatMoney(product.basePrice, currency)}</p>
            )}
          </div>
          {product.isAvailable ? (
            <QuickAddButton productId={product.id} variantId={defaultVariantId} />
          ) : (
            <span className="text-xs font-medium text-ash-400">Currently unavailable</span>
          )}
        </div>
        <Link
          href={`/products/${product.slug}`}
          className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-ash-500 hover:text-ash-800"
        >
          View details <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
