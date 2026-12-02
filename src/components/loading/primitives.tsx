import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type SkeletonTone = "default" | "inverse";
type SkeletonVariant = "block" | "text" | "circle";

/**
 * The single skeleton surface used across the app. Shapes are decorative and
 * intentionally hidden from assistive technology — the surrounding
 * <LoadingRegion> announces the loading state instead.
 */
export function Skeleton({
  className,
  tone = "default",
  variant = "block",
}: {
  className?: string;
  tone?: SkeletonTone;
  variant?: SkeletonVariant;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        tone === "inverse" ? "skeleton-inverse" : "skeleton-shine",
        variant === "circle" && "rounded-full",
        variant === "text" && "rounded-md",
        variant === "block" && "rounded-lg",
        className,
      )}
    />
  );
}

export function SkeletonText({
  lines = 3,
  className,
  lineClassName,
  tone = "default",
}: {
  lines?: number;
  className?: string;
  lineClassName?: string;
  tone?: SkeletonTone;
}) {
  return (
    <div className={cn("space-y-2.5", className)} aria-hidden="true">
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton
          key={index}
          tone={tone}
          variant="text"
          className={cn("h-3", index === lines - 1 ? "w-2/3" : "w-full", lineClassName)}
        />
      ))}
    </div>
  );
}

export function SkeletonButton({
  className,
  size = "md",
  tone = "default",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
  tone?: SkeletonTone;
}) {
  return (
    <Skeleton
      tone={tone}
      className={cn(
        "rounded-pill",
        size === "sm" && "h-8 w-24",
        size === "md" && "h-10 w-32",
        size === "lg" && "h-12 w-40",
        className,
      )}
    />
  );
}

/** Decorative spinner. Pair with text or an InlineLoading for announcements. */
export function Spinner({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("loading-spinner", className)} />;
}

/** Compact inline "busy" indicator for refreshes and background work. */
export function InlineLoading({
  label = "Loading",
  showText = true,
  className,
}: {
  label?: string;
  showText?: boolean;
  className?: string;
}) {
  return (
    <span role="status" aria-live="polite" className={cn("loading-inline", className)}>
      <Spinner />
      {showText ? <span>{label}</span> : <span className="sr-only">{label}</span>}
    </span>
  );
}

/**
 * Accessible wrapper for skeleton layouts. The visual skeleton tree is marked
 * aria-hidden so screen readers hear one concise, polite announcement.
 */
export function LoadingRegion({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

export function SectionHeadingSkeleton({
  withAction = false,
  className,
  tone = "default",
}: {
  withAction?: boolean;
  className?: string;
  tone?: SkeletonTone;
}) {
  return (
    <div className={cn("mb-10 flex flex-wrap items-end justify-between gap-4", className)} aria-hidden="true">
      <div className="space-y-3">
        <Skeleton variant="text" tone={tone} className="h-3 w-24" />
        <Skeleton tone={tone} className="h-8 w-64 max-w-full" />
      </div>
      {withAction && <Skeleton variant="text" tone={tone} className="h-4 w-24" />}
    </div>
  );
}

export function PageHeadingSkeleton({
  withAction = false,
  className,
  tone = "default",
}: {
  withAction?: boolean;
  className?: string;
  tone?: SkeletonTone;
}) {
  return (
    <div
      className={cn("mb-10 flex flex-wrap items-end justify-between gap-4", className)}
      aria-hidden="true"
    >
      <div className="space-y-3">
        <Skeleton variant="text" tone={tone} className="h-3 w-28" />
        <Skeleton tone={tone} className="h-10 w-72 max-w-full" />
        <Skeleton variant="text" tone={tone} className="h-4 w-80 max-w-full" />
      </div>
      {withAction && <SkeletonButton tone={tone} size="lg" />}
    </div>
  );
}
