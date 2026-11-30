import { cn } from "@/lib/utils";

function Bar({ className }: { className?: string }) {
  return <div className={cn("skeleton-shine rounded-lg", className)} />;
}

function ProductCardSkeleton() {
  return (
    <div className="card-surface overflow-hidden">
      <Bar className="aspect-[4/3] w-full rounded-none" />
      <div className="space-y-3 p-5">
        <Bar className="h-3 w-20" />
        <Bar className="h-5 w-3/4" />
        <Bar className="h-3 w-full" />
        <Bar className="h-3 w-2/3" />
        <Bar className="h-9 w-full rounded-pill" />
      </div>
    </div>
  );
}

export function ProductsSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="grid gap-10 lg:grid-cols-2" aria-busy="true">
      <Bar className="aspect-[4/3] w-full rounded-card" />
      <div className="space-y-5 py-4">
        <Bar className="h-3 w-24" />
        <Bar className="h-9 w-3/4" />
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-5/6" />
        <Bar className="h-10 w-32" />
        <Bar className="h-12 w-full" />
      </div>
    </div>
  );
}

export function CartSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]" aria-busy="true">
      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="card-surface flex gap-4 p-4">
            <Bar className="h-24 w-24 shrink-0" />
            <div className="flex-1 space-y-3">
              <Bar className="h-5 w-1/2" />
              <Bar className="h-3 w-1/3" />
              <Bar className="h-8 w-28" />
            </div>
          </div>
        ))}
      </div>
      <Bar className="h-72 w-full rounded-card" />
    </div>
  );
}

export function CheckoutSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]" aria-busy="true">
      <div className="space-y-6">
        <Bar className="h-64 w-full rounded-card" />
        <Bar className="h-80 w-full rounded-card" />
      </div>
      <Bar className="h-96 w-full rounded-card" />
    </div>
  );
}

export function DashboardCardsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">
      {Array.from({ length: 4 }).map((_, index) => (
        <Bar key={index} className="h-28 w-full rounded-card" />
      ))}
    </div>
  );
}

export function OrderTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-2" aria-busy="true">
      {Array.from({ length: rows }).map((_, index) => (
        <Bar key={index} className="h-12 w-full" />
      ))}
    </div>
  );
}

export function OrderHistorySkeleton() {
  return (
    <div className="space-y-4" aria-busy="true">
      {Array.from({ length: 3 }).map((_, index) => (
        <Bar key={index} className="h-28 w-full rounded-card" />
      ))}
    </div>
  );
}
