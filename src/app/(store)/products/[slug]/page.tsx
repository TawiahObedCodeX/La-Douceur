import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock3, Leaf, AlertTriangle } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { formatMoney } from "@/lib/utils";
import { AddToCartForm } from "@/components/products/add-to-cart-form";
import { Badge } from "@/components/ui/display";
import { LoadingImage } from "@/components/loading/loading-image";

export const dynamic = "force-dynamic";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([
    db.orm.public.Product.where({ slug })
      .include("category")
      .include("images", (images) => images.orderBy((image) => image.sortOrder.asc()))
      .include("variants", (variants) =>
        variants.where({ isAvailable: true }).orderBy((variant) => variant.sortOrder.asc()),
      )
      .include("addOnGroups", (links) =>
        links
          .where((link) => link.group.some({ isAvailable: true }))
          .include("group", (group) =>
            group.include("addOns", (addOns) =>
              addOns.where({ isAvailable: true }).orderBy((addOn) => addOn.sortOrder.asc()),
            ),
          ),
      )
      .first(),
    getSettings(),
  ]);
  if (!product || product.archivedAt) notFound();

  const price = product.salePrice ?? product.basePrice;
  const addOns = product.addOnGroups.flatMap((link) => {
    const group = link.group;
    if (!group) return [];
    return group.addOns.map((addOn) => ({
      id: addOn.id,
      name: addOn.name,
      additionalPrice: addOn.additionalPrice,
      groupName: group.name,
    }));
  });

  return (
    <div className="page-container section-spacing">
      <nav className="mb-8 flex items-center gap-2 text-xs text-ash-400" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-ash-700">Home</Link>
        <span>/</span>
        <Link href="/menu" className="hover:text-ash-700">Menu</Link>
        <span>/</span>
        <Link href={`/menu?category=${product.category.slug}`} className="hover:text-ash-700">{product.category.name}</Link>
        <span>/</span>
        <span className="text-ash-600">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="relative aspect-[4/3] overflow-hidden rounded-card bg-ash-100">
            {product.image ? (
              <LoadingImage src={product.image} alt={product.name} fill priority sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
            ) : (
              <span className="flex h-full items-center justify-center text-sm text-ash-400">Image coming soon</span>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.slice(1).map((image) => (
                <div key={image.id} className="relative aspect-square overflow-hidden rounded-xl bg-ash-100">
                  <LoadingImage src={image.imageUrl} alt={image.altText ?? product.name} fill sizes="120px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="eyebrow">{product.category.name}</p>
            {product.isFeatured && <Badge tone="citrus">Featured</Badge>}
            {!product.isAvailable && <Badge tone="danger">Currently unavailable</Badge>}
          </div>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl">{product.name}</h1>
          <p className="mt-4 text-lg font-semibold text-ash-800">
            {formatMoney(price, settings.currency)}
            {product.salePrice != null && product.salePrice < product.basePrice && (
              <span className="ml-3 text-sm font-normal text-ash-400 line-through">{formatMoney(product.basePrice, settings.currency)}</span>
            )}
          </p>
          <p className="mt-5 leading-7 text-ash-600">{product.description}</p>

          <div className="mt-6 flex flex-wrap gap-4 text-xs text-ash-500">
            {product.preparationTime != null && (
              <span className="inline-flex items-center gap-1.5"><Clock3 className="h-4 w-4" /> {product.preparationTime} minutes preparation</span>
            )}
            {product.dietaryInformation && (
              <span className="inline-flex items-center gap-1.5"><Leaf className="h-4 w-4" /> {product.dietaryInformation}</span>
            )}
          </div>

          <div className="my-8 h-px bg-ash-100" />

          {product.isAvailable ? (
            <AddToCartForm
              productId={product.id}
              basePrice={price}
              currency={settings.currency}
              variants={product.variants.map((variant) => ({
                id: variant.id,
                name: variant.name,
                additionalPrice: variant.additionalPrice,
                isAvailable: variant.isAvailable,
              }))}
              addOns={addOns}
            />
          ) : (
            <p className="rounded-xl border border-ash-200 bg-ash-50 p-5 text-sm text-ash-600">
              This item is unavailable right now. Please browse other items on the menu.
            </p>
          )}

          <div className="mt-10 space-y-5 text-sm">
            {product.ingredients && (
              <div>
                <h2 className="mb-1 text-xs font-semibold uppercase tracking-widest text-ash-500">Ingredients</h2>
                <p className="leading-6 text-ash-600">{product.ingredients}</p>
              </div>
            )}
            {product.allergenInformation && (
              <div>
                <h2 className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-ash-500">
                  <AlertTriangle className="h-3.5 w-3.5" /> Allergen information
                </h2>
                <p className="leading-6 text-ash-600">{product.allergenInformation}</p>
              </div>
            )}
            {product.preparationInfo && (
              <div>
                <h2 className="mb-1 text-xs font-semibold uppercase tracking-widest text-ash-500">Preparation</h2>
                <p className="leading-6 text-ash-600">{product.preparationInfo}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
