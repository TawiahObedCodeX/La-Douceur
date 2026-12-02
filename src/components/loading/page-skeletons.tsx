import { cn } from "@/lib/utils";
import {
  LoadingRegion,
  PageHeadingSkeleton,
  SectionHeadingSkeleton,
  Skeleton,
  SkeletonButton,
  SkeletonText,
} from "@/components/loading/primitives";

/* -------------------------------------------------------------------------- */
/* Shared composites                                                          */
/* -------------------------------------------------------------------------- */

export function ProductCardSkeleton({ variant = "store" }: { variant?: "store" | "admin" }) {
  return (
    <div className="card-surface flex h-full flex-col overflow-hidden">
      <Skeleton className="aspect-4/3 w-full rounded-none" />
      <div className={cn("flex flex-1 flex-col space-y-3 p-5", variant === "admin" && "space-y-2.5")}>
        <Skeleton variant="text" className="h-3 w-20" />
        <Skeleton className="h-5 w-3/4" />
        <SkeletonText lines={2} />
        <div className="mt-auto flex items-end justify-between gap-3 pt-2">
          <Skeleton className="h-6 w-24" />
          <Skeleton variant="text" className="h-3 w-16" />
        </div>
        <Skeleton className="h-9 w-full rounded-pill" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({
  count = 6,
  layout = "store",
  className,
}: {
  count?: number;
  layout?: "store" | "home" | "admin";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid gap-6",
        layout === "store" && "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
        layout === "home" && "sm:grid-cols-2 lg:grid-cols-3",
        layout === "admin" && "gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4",
        className,
      )}
      aria-hidden="true"
    >
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} variant={layout === "admin" ? "admin" : "store"} />
      ))}
    </div>
  );
}

export function TableSkeleton({
  rows = 6,
  columns = 5,
  className,
  header = true,
}: {
  rows?: number;
  columns?: number;
  className?: string;
  header?: boolean;
}) {
  return (
    <div className={cn("card-surface overflow-hidden", className)} aria-hidden="true">
      {header && (
        <div className="flex gap-4 border-b border-ash-100 bg-ash-50/60 px-4 py-3">
          {Array.from({ length: columns }).map((_, index) => (
            <Skeleton key={index} variant="text" className="h-3 flex-1" />
          ))}
        </div>
      )}
      <div className="divide-y divide-ash-100">
        {Array.from({ length: rows }).map((_, row) => (
          <div key={row} className="flex items-center gap-4 px-4 py-4">
            {Array.from({ length: columns }).map((_, column) => (
              <Skeleton
                key={column}
                variant="text"
                className={cn("h-4 flex-1", column === 0 && "max-w-[28%]")}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function FilterBarSkeleton() {
  return (
    <div className="card-surface mb-5 flex flex-wrap gap-3 p-4" aria-hidden="true">
      <Skeleton className="h-10 w-56 max-w-full" />
      <Skeleton className="h-10 w-40" />
      <Skeleton className="h-10 w-36" />
      <Skeleton className="h-10 w-28" />
    </div>
  );
}

function SummaryCardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("card-surface p-6", className)} aria-hidden="true">
      <Skeleton className="h-6 w-40" />
      <div className="mt-6 space-y-3">
        <div className="flex justify-between gap-4">
          <Skeleton variant="text" className="h-4 w-24" />
          <Skeleton variant="text" className="h-4 w-16" />
        </div>
        <div className="flex justify-between gap-4">
          <Skeleton variant="text" className="h-4 w-20" />
          <Skeleton variant="text" className="h-4 w-24" />
        </div>
        <div className="flex justify-between gap-4 border-t border-ash-100 pt-4">
          <Skeleton variant="text" className="h-5 w-16" />
          <Skeleton variant="text" className="h-5 w-20" />
        </div>
      </div>
      <Skeleton className="mt-6 h-12 w-full rounded-pill" />
    </div>
  );
}

function FormCardSkeleton({ fields = 4, className }: { fields?: number; className?: string }) {
  return (
    <div className={cn("card-surface p-6 sm:p-8", className)} aria-hidden="true">
      <Skeleton className="h-6 w-48" />
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        {Array.from({ length: fields }).map((_, index) => (
          <div key={index} className="space-y-2">
            <Skeleton variant="text" className="h-3 w-24" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function AdminHeadingSkeleton({
  action = false,
  description = false,
}: {
  action?: boolean;
  description?: boolean;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton variant="text" className="h-3 w-24" />
        <Skeleton className="h-8 w-48" />
        {description && <Skeleton variant="text" className="h-3 w-72 max-w-full" />}
      </div>
      {action && <SkeletonButton />}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Storefront                                                                 */
/* -------------------------------------------------------------------------- */

export function HomePageSkeleton() {
  return (
    <LoadingRegion label="Loading the La Douceur homepage">
      <section className="relative overflow-hidden bg-ash-800">
        <div className="page-container relative flex min-h-140 flex-col justify-center py-24 sm:min-h-160">
          <div className="max-w-2xl space-y-5">
            <Skeleton variant="text" tone="inverse" className="h-3 w-52" />
            <Skeleton tone="inverse" className="h-12 w-full max-w-xl" />
            <Skeleton tone="inverse" className="h-5 w-full max-w-lg" />
            <Skeleton tone="inverse" className="h-5 w-3/4 max-w-md" />
            <div className="flex flex-wrap gap-3 pt-3">
              <SkeletonButton tone="inverse" size="lg" />
              <SkeletonButton tone="inverse" size="lg" />
            </div>
          </div>
        </div>
      </section>

      <section className="page-container section-spacing">
        <SectionHeadingSkeleton withAction />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="card-surface overflow-hidden">
              <Skeleton className="aspect-4/5 w-full rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton variant="text" className="h-4 w-3/4" />
                <Skeleton variant="text" className="h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-ash-100 bg-white">
        <div className="page-container section-spacing">
          <SectionHeadingSkeleton withAction />
          <ProductGridSkeleton count={3} layout="home" />
        </div>
      </section>

      <section className="page-container section-spacing">
        <SectionHeadingSkeleton />
        <ProductGridSkeleton count={3} layout="home" />
      </section>

      <section className="bg-ash-800 py-20">
        <div className="page-container">
          <Skeleton variant="text" tone="inverse" className="h-3 w-32" />
          <Skeleton tone="inverse" className="mt-3 h-8 w-96 max-w-full" />
          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-4">
                <Skeleton variant="circle" tone="inverse" className="h-7 w-7" />
                <Skeleton tone="inverse" className="h-5 w-3/4" />
                <SkeletonText lines={2} tone="inverse" />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container section-spacing">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Skeleton className="min-h-90 w-full rounded-card" />
          <div className="space-y-4">
            <Skeleton variant="text" className="h-3 w-24" />
            <Skeleton className="h-8 w-80 max-w-full" />
            <SkeletonText lines={4} />
            <Skeleton variant="text" className="h-4 w-28" />
          </div>
        </div>
      </section>

      <section className="border-y border-ash-100 bg-white py-20">
        <div className="page-container">
          <Skeleton variant="text" className="h-3 w-32" />
          <Skeleton className="mt-3 h-8 w-64 max-w-full" />
          <div className="mt-12 grid gap-6 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-3 rounded-card border border-ash-100 bg-ash-50/50 p-6">
                <Skeleton className="h-8 w-10" />
                <Skeleton className="h-5 w-3/4" />
                <SkeletonText lines={2} />
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-container section-spacing">
        <div className="grid gap-8 rounded-card border border-ash-100 bg-white p-8 md:grid-cols-2 md:p-12">
          <div className="space-y-4">
            <Skeleton variant="text" className="h-3 w-20" />
            <Skeleton className="h-8 w-64 max-w-full" />
            <SkeletonText lines={3} />
          </div>
          <div className="grid grid-cols-2 gap-4 self-center">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </div>
      </section>

      <section className="page-container section-spacing">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-card bg-ash-800 px-8 py-10 md:px-12">
          <div className="space-y-3">
            <Skeleton tone="inverse" className="h-8 w-64 max-w-full" />
            <Skeleton variant="text" tone="inverse" className="h-3 w-80 max-w-full" />
          </div>
          <SkeletonButton tone="inverse" size="lg" />
        </div>
      </section>
    </LoadingRegion>
  );
}

export function MenuPageSkeleton() {
  return (
    <LoadingRegion label="Loading the menu">
      <div className="page-container section-spacing">
        <PageHeadingSkeleton />
        <div className="mb-8 space-y-5" aria-hidden="true">
          <Skeleton className="h-11 w-full max-w-xl rounded-xl" />
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-9 w-24 rounded-pill" />
              ))}
            </div>
            <Skeleton className="h-9 w-32 rounded-lg" />
          </div>
        </div>
        <Skeleton variant="text" className="mb-5 h-3 w-24" />
        <ProductGridSkeleton count={12} layout="store" />
        <div className="mt-10 flex justify-center gap-2" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} variant="circle" className="h-9 w-9" />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}

export function ProductDetailPageSkeleton() {
  return (
    <LoadingRegion label="Loading product details">
      <div className="page-container section-spacing">
        <div className="mb-8 flex flex-wrap items-center gap-2" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} variant="text" className="h-3 w-16" />
          ))}
        </div>
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-4">
            <Skeleton className="aspect-4/3 w-full rounded-card" />
            <div className="grid grid-cols-4 gap-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="aspect-square w-full rounded-xl" />
              ))}
            </div>
          </div>
          <div className="space-y-5">
            <Skeleton variant="text" className="h-3 w-24" />
            <Skeleton className="h-11 w-3/4" />
            <Skeleton className="h-6 w-32" />
            <SkeletonText lines={3} />
            <div className="flex gap-4">
              <Skeleton variant="text" className="h-3 w-36" />
              <Skeleton variant="text" className="h-3 w-28" />
            </div>
            <div className="my-2 h-px bg-ash-100" />
            <Skeleton className="h-12 w-40 rounded-xl" />
            <Skeleton className="h-12 w-full rounded-pill" />
            <SkeletonText lines={3} />
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}

export function CartPageSkeleton() {
  return (
    <LoadingRegion label="Loading your cart">
      <div className="page-container section-spacing">
        <div className="mb-10 space-y-3" aria-hidden="true">
          <Skeleton variant="text" className="h-3 w-24" />
          <Skeleton className="h-11 w-64" />
        </div>
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="card-surface flex gap-4 p-4 sm:p-5">
                <Skeleton className="h-24 w-24 shrink-0 rounded-xl sm:h-28 sm:w-28" />
                <div className="flex flex-1 flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton variant="text" className="h-3 w-1/3" />
                  </div>
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-8 w-28 rounded-pill" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                </div>
              </div>
            ))}
          </div>
          <SummaryCardSkeleton />
        </div>
      </div>
    </LoadingRegion>
  );
}

export function CheckoutPageSkeleton() {
  return (
    <LoadingRegion label="Loading checkout">
      <div className="page-container section-spacing">
        <PageHeadingSkeleton />
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <FormCardSkeleton fields={6} />
            <FormCardSkeleton fields={8} />
            <FormCardSkeleton fields={4} />
          </div>
          <SummaryCardSkeleton className="h-fit" />
        </div>
      </div>
    </LoadingRegion>
  );
}

export function AccountPageSkeleton() {
  return (
    <LoadingRegion label="Loading your account">
      <div className="page-container section-spacing">
        <div className="mb-10 space-y-3" aria-hidden="true">
          <Skeleton variant="text" className="h-3 w-24" />
          <Skeleton className="h-11 w-72 max-w-full" />
          <Skeleton variant="text" className="h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="mb-5 h-8 w-48" />
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="card-surface p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-2">
                  <Skeleton className="h-6 w-40" />
                  <Skeleton variant="text" className="h-3 w-32" />
                </div>
                <div className="space-y-2">
                  <Skeleton className="h-5 w-20" />
                  <Skeleton variant="text" className="h-3 w-16" />
                </div>
              </div>
              <div className="mt-5 flex gap-3">
                <Skeleton variant="text" className="h-4 w-24" />
                <Skeleton className="h-8 w-28 rounded-pill" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}

export function OrderTrackingPageSkeleton() {
  return (
    <LoadingRegion label="Loading order tracking">
      <div className="page-container section-spacing">
        <div className="mx-auto max-w-4xl">
          <PageHeadingSkeleton />
          <div className="card-surface mb-10 flex flex-wrap items-end gap-4 p-6" aria-hidden="true">
            <div className="min-w-65 flex-1 space-y-2">
              <Skeleton variant="text" className="h-3 w-28" />
              <Skeleton className="h-10 w-full" />
            </div>
            <SkeletonButton />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
            <div className="card-surface space-y-4 p-6">
              <Skeleton className="h-6 w-40" />
              <SkeletonText lines={4} />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
            <div className="space-y-6">
              <Skeleton className="h-72 w-full rounded-card" />
              <Skeleton className="h-40 w-full rounded-card" />
            </div>
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}

export function OrderConfirmationPageSkeleton() {
  return (
    <LoadingRegion label="Loading your order confirmation">
      <div className="page-container section-spacing">
        <div className="mx-auto max-w-3xl">
          <div className="rounded-card border border-citrus-200 bg-citrus-100/50 p-8 text-center" aria-hidden="true">
            <Skeleton variant="circle" className="mx-auto h-12 w-12" />
            <Skeleton variant="text" className="mx-auto mt-4 h-3 w-40" />
            <Skeleton className="mx-auto mt-3 h-10 w-80 max-w-full" />
            <Skeleton variant="text" className="mx-auto mt-3 h-4 w-full max-w-md" />
          </div>
          <div className="card-surface mt-6 space-y-5 p-6 sm:p-8" aria-hidden="true">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <Skeleton className="h-6 w-40" />
                <Skeleton variant="text" className="h-3 w-32" />
              </div>
              <SkeletonButton size="sm" />
            </div>
            <SkeletonText lines={4} />
            <div className="space-y-2 border-t border-ash-100 pt-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex justify-between gap-4">
                  <Skeleton variant="text" className="h-4 w-24" />
                  <Skeleton variant="text" className="h-4 w-16" />
                </div>
              ))}
            </div>
          </div>
          <div className="card-surface mt-6 space-y-3 p-6 sm:p-8" aria-hidden="true">
            <Skeleton className="h-6 w-40" />
            <SkeletonText lines={2} />
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}

export function OrderDetailPageSkeleton() {
  return (
    <LoadingRegion label="Loading order details">
      <div className="page-container section-spacing">
        <div className="mb-8 space-y-4" aria-hidden="true">
          <Skeleton variant="text" className="h-4 w-32" />
          <Skeleton className="h-10 w-56" />
        </div>
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="card-surface space-y-4 p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2">
                <Skeleton className="h-6 w-40" />
                <Skeleton variant="text" className="h-3 w-32" />
              </div>
              <Skeleton className="h-6 w-20 rounded-pill" />
            </div>
            <SkeletonText lines={4} />
            <Skeleton className="h-28 w-full rounded-xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-72 w-full rounded-card" />
            <Skeleton className="h-40 w-full rounded-card" />
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}

export function StorePageSkeleton() {
  return (
    <LoadingRegion label="Loading page">
      <div className="page-container section-spacing">
        <PageHeadingSkeleton />
        <div className="grid gap-8 lg:grid-cols-2">
          <Skeleton className="min-h-80 w-full rounded-card" />
          <div className="space-y-4">
            <SkeletonText lines={6} />
            <Skeleton className="h-12 w-48 rounded-pill" />
          </div>
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-48 w-full rounded-card" />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}

export function AuthPageSkeleton() {
  return (
    <LoadingRegion label="Loading sign in form">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-6 space-y-3 text-center" aria-hidden="true">
          <Skeleton variant="text" className="mx-auto h-3 w-28" />
          <Skeleton className="mx-auto h-8 w-40" />
          <Skeleton variant="text" className="mx-auto h-4 w-64 max-w-full" />
        </div>
        <div className="card-surface space-y-5 p-5 sm:p-6" aria-hidden="true">
          <div className="space-y-2">
            <Skeleton variant="text" className="h-3 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
          <div className="space-y-2">
            <Skeleton variant="text" className="h-3 w-20" />
            <Skeleton className="h-10 w-full" />
          </div>
          <Skeleton className="h-11 w-full rounded-pill" />
          <Skeleton variant="text" className="mx-auto h-3 w-40" />
        </div>
        <Skeleton variant="text" className="mx-auto mt-4 h-3 w-56" />
      </div>
    </LoadingRegion>
  );
}

/* -------------------------------------------------------------------------- */
/* Admin                                                                      */
/* -------------------------------------------------------------------------- */

export function AdminDashboardSkeleton() {
  return (
    <LoadingRegion label="Loading the admin dashboard">
      <div className="space-y-5 sm:space-y-6">
        <AdminHeadingSkeleton action description />
        <section aria-hidden="true">
          <Skeleton variant="text" className="mb-3 h-4 w-24" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4 2xl:grid-cols-6 2xl:gap-5">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full rounded-card sm:h-28" />
            ))}
          </div>
        </section>
        <div className="grid gap-4 sm:gap-5 lg:grid-cols-3 2xl:grid-cols-6">
          <div className="card-surface overflow-hidden lg:col-span-2 2xl:col-span-4">
            <div className="border-b border-ash-100 px-4 py-3 sm:px-5 2xl:px-6">
              <Skeleton className="h-5 w-40" />
              <Skeleton variant="text" className="mt-2 h-3 w-64 max-w-full" />
            </div>
            <div className="divide-y divide-ash-100">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="space-y-2 px-4 py-3 sm:px-5 2xl:px-6">
                  <div className="flex items-center justify-between gap-3">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-5 w-20 rounded-pill" />
                  </div>
                  <Skeleton variant="text" className="h-3 w-48 max-w-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4 sm:space-y-5 2xl:col-span-2">
            <Skeleton className="h-64 w-full rounded-card" />
            <Skeleton className="h-56 w-full rounded-card" />
          </div>
        </div>
      </div>
    </LoadingRegion>
  );
}

export function AdminProductsSkeleton() {
  return (
    <LoadingRegion label="Loading products">
      <AdminHeadingSkeleton action />
      <div className="mb-5 flex gap-3" aria-hidden="true">
        <Skeleton className="h-10 w-56 max-w-full" />
      </div>
      <ProductGridSkeleton count={8} layout="admin" />
    </LoadingRegion>
  );
}

export function AdminTablePageSkeleton({
  columns = 6,
  rows = 7,
  filters = false,
  action = false,
  label = "Loading table",
}: {
  columns?: number;
  rows?: number;
  filters?: boolean;
  action?: boolean;
  label?: string;
}) {
  return (
    <LoadingRegion label={label}>
      <AdminHeadingSkeleton action={action} />
      {filters && <FilterBarSkeleton />}
      <TableSkeleton rows={rows} columns={columns} />
    </LoadingRegion>
  );
}

export function AdminFormPageSkeleton({
  label = "Loading settings",
  sections = 3,
  aside = false,
}: {
  label?: string;
  sections?: number;
  aside?: boolean;
}) {
  return (
    <LoadingRegion label={label}>
      <AdminHeadingSkeleton description />
      <div className={cn("grid gap-6", aside && "lg:grid-cols-[1fr_380px]")}>
        <div className="space-y-6">
          {Array.from({ length: sections }).map((_, index) => (
            <FormCardSkeleton key={index} fields={index === 0 ? 6 : 4} />
          ))}
        </div>
        {aside && <Skeleton className="h-140 w-full rounded-card" />}
      </div>
    </LoadingRegion>
  );
}

export function AdminAddOnsSkeleton() {
  return (
    <LoadingRegion label="Loading add-on groups">
      <AdminHeadingSkeleton description />
      <div className="card-surface mb-6 p-5" aria-hidden="true">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-60 flex-1 space-y-2">
            <Skeleton variant="text" className="h-3 w-28" />
            <Skeleton className="h-10 w-full" />
          </div>
          <SkeletonButton />
        </div>
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card-surface space-y-4 p-5">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-5 w-16 rounded-pill" />
            </div>
            <SkeletonText lines={3} />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </div>
    </LoadingRegion>
  );
}

export function AdminOrderDetailSkeleton() {
  return (
    <LoadingRegion label="Loading order details">
      <div className="mb-6 space-y-3" aria-hidden="true">
        <Skeleton variant="text" className="h-4 w-24" />
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-6 w-20 rounded-pill" />
        </div>
        <Skeleton variant="text" className="h-3 w-32" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <div className="card-surface space-y-4 p-6">
            <Skeleton className="h-6 w-24" />
            <SkeletonText lines={4} />
          </div>
          <div className="card-surface space-y-4 p-6">
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        </div>
        <div className="space-y-6">
          <Skeleton className="h-72 w-full rounded-card" />
          <Skeleton className="h-40 w-full rounded-card" />
        </div>
      </div>
    </LoadingRegion>
  );
}

export function AdminPhasesSkeleton() {
  return (
    <LoadingRegion label="Loading project phases">
      <AdminHeadingSkeleton description />
      <TableSkeleton rows={11} columns={5} />
    </LoadingRegion>
  );
}

export function AdminPageSkeleton() {
  return (
    <LoadingRegion label="Loading admin page">
      <AdminHeadingSkeleton description />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <Skeleton key={index} className="h-40 w-full rounded-card" />
        ))}
      </div>
    </LoadingRegion>
  );
}
