import { Suspense } from "react";
import Link from "next/link";
import { or } from "@prisma/orm-postgres/orm-client";
import { Search } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { ProductCard } from "@/components/products/product-card";
import { SortSelect } from "@/components/products/sort-select";
import { EmptyState } from "@/components/ui/display";
import { Input } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { getSession } from "@/lib/auth";
import { LoadingRegion, Skeleton } from "@/components/loading/primitives";
import { ProductGridSkeleton } from "@/components/loading/page-skeletons";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ category?: string; q?: string; sort?: string; page?: string }>;

export const metadata = { title: "Our Menu" };

const PAGE_SIZE = 12;

function menuHref({
  category,
  q,
  sort,
  page,
}: {
  category?: string;
  q?: string;
  sort: string;
  page?: number;
}) {
  const search = new URLSearchParams();
  if (category) search.set("category", category);
  if (q) search.set("q", q);
  if (sort !== "popular") search.set("sort", sort);
  if (page && page > 1) search.set("page", String(page));
  const suffix = search.toString();
  return suffix ? `/menu?${suffix}` : "/menu";
}

async function MenuResults({
  categoryId,
  categorySlug,
  query,
  sort,
  page,
  currency,
  signedIn,
}: {
  categoryId?: string;
  categorySlug?: string;
  query?: string;
  sort: string;
  page: number;
  currency: string;
  signedIn: boolean;
}) {
  let matching = db.orm.public.Product.where({ archivedAt: null });
  if (categoryId) matching = matching.where({ categoryId });
  if (query) {
    const term = `%${query}%`;
    matching = matching.where((product) =>
      or(
        product.name.ilike(term),
        product.description.ilike(term),
        product.ingredients.ilike(term),
      ),
    );
  }

  const ordered =
    sort === "price-asc"
      ? matching.orderBy((product) => product.basePrice.asc())
      : sort === "price-desc"
        ? matching.orderBy((product) => product.basePrice.desc())
        : sort === "name"
          ? matching.orderBy((product) => product.name.asc())
          : matching.orderBy((product) => product.popularityScore.desc());

  const [products, total] = await Promise.all([
    ordered
      .include("category")
      .include("variants")
      .offset((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .all(),
    matching.aggregate((agg) => ({ total: agg.count() })).then((result) => result.total),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  if (products.length === 0) {
    return (
      <EmptyState
        title="No products found"
        description="Try a different search term or choose another category."
        action={<Link href="/menu" className="text-sm font-medium text-ash-700 underline">Clear filters</Link>}
      />
    );
  }

  return (
    <>
      <p className="mb-5 text-xs text-ash-400">{total} product{total === 1 ? "" : "s"}</p>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} currency={currency} signedIn={signedIn} />
        ))}
      </div>
      {totalPages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: totalPages }).map((_, index) => (
            <Link
              key={index}
              href={menuHref({ category: categorySlug, q: query, sort, page: index + 1 })}
              className={cn(
                "flex h-9 w-9 items-center justify-center rounded-full text-sm",
                page === index + 1 ? "bg-ash-800 text-white" : "border border-ash-200 bg-white text-ash-600",
              )}
            >
              {index + 1}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

function MenuResultsFallback() {
  return (
    <LoadingRegion label="Loading products">
      <div className="mb-5">
        <Skeleton variant="text" className="h-3 w-24" />
      </div>
      <ProductGridSkeleton count={8} layout="store" />
    </LoadingRegion>
  );
}

export default async function MenuPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const categorySlug = params.category?.trim() || undefined;
  const query = params.q?.trim() || undefined;
  const sort = params.sort ?? "popular";
  const page = Math.max(1, Number(params.page ?? 1) || 1);

  const [settings, categories, session] = await Promise.all([
    getSettings(),
    db.orm.public.Category.where({ isActive: true })
      .orderBy((category) => category.sortOrder.asc())
      .all(),
    getSession(),
  ]);
  const selectedCategory = categories.find((category) => category.slug === categorySlug);

  return (
    <div className="page-container section-spacing">
      <div className="mb-10">
        <p className="eyebrow">The full menu</p>
        <h1 className="mt-3 font-display text-4xl sm:text-5xl">Made fresh, made for you</h1>
        <p className="mt-4 max-w-2xl text-ash-500">Explore our categories, search for favourites and choose the options that suit you.</p>
      </div>

      <div className="mb-8 space-y-5">
        <form action="/menu" method="get" className="relative max-w-xl">
          {selectedCategory && <input type="hidden" name="category" value={selectedCategory.slug} />}
          {sort !== "popular" && <input type="hidden" name="sort" value={sort} />}
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ash-400" />
          <Input name="q" defaultValue={query} placeholder="Search products or ingredients" aria-label="Search products" className="pl-11" />
        </form>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" aria-label="Filter by category">
            <Link href={menuHref({ q: query, sort })} className={cn("rounded-pill border px-4 py-2 text-sm", !selectedCategory ? "border-ash-800 bg-ash-800 text-white" : "border-ash-200 bg-white text-ash-600 hover:border-ash-400")}>
              All
            </Link>
            {categories.map((category) => (
              <Link key={category.id} href={menuHref({ category: category.slug, q: query, sort })} className={cn("rounded-pill border px-4 py-2 text-sm", selectedCategory?.id === category.id ? "border-ash-800 bg-ash-800 text-white" : "border-ash-200 bg-white text-ash-600 hover:border-ash-400")}>
                {category.name}
              </Link>
            ))}
          </div>
          <form action="/menu" method="get" className="flex items-center gap-2">
            {selectedCategory && <input type="hidden" name="category" value={selectedCategory.slug} />}
            {query && <input type="hidden" name="q" value={query} />}
            <label htmlFor="sort" className="text-xs font-medium uppercase tracking-wider text-ash-500">Sort</label>
            <SortSelect defaultValue={sort} />
          </form>
        </div>
      </div>

      <Suspense
        key={`${selectedCategory?.id ?? "all"}:${query ?? ""}:${sort}:${page}`}
        fallback={<MenuResultsFallback />}
      >
        <MenuResults
          categoryId={selectedCategory?.id}
          categorySlug={categorySlug}
          query={query}
          sort={sort}
          page={page}
          currency={settings.currency}
          signedIn={Boolean(session)}
        />
      </Suspense>
    </div>
  );
}
