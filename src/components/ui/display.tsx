import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ORDER_FLOW, STATUS_LABELS, orderStatusTone as toneFor } from "@/lib/order-status";
import type { OrderStatus } from "@prisma/client";

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("card-surface", className)}>{children}</div>;
}

const badgeStyles: Record<string, string> = {
  neutral: "bg-ash-100 text-ash-700",
  success: "bg-green-100 text-green-800",
  warning: "bg-amber-100 text-amber-800",
  danger: "bg-red-100 text-red-700",
  citrus: "bg-citrus-100 text-citrus-500",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof badgeStyles;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-pill px-2.5 py-1 text-[11px] font-semibold tracking-wide",
        badgeStyles[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={toneFor(status)}>{STATUS_LABELS[status]}</Badge>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-card border border-dashed border-ash-200 bg-white px-6 py-16 text-center">
      <div className="mb-4 rounded-full bg-ash-100 p-4 text-ash-400">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M3 7h18M6 7v13h12V7M9 7V4h6v3M10 11v6M14 11v6" strokeLinecap="round" />
        </svg>
      </div>
      <h3 className="font-display text-xl">{title}</h3>
      <p className="mt-2 max-w-md text-sm text-ash-500">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-card border border-red-200 bg-red-50 p-6 text-sm text-red-700" role="alert">
      <p className="font-medium">Something went wrong</p>
      <p className="mt-1">{message}</p>
    </div>
  );
}

export function DataTable({
  headers,
  children,
  className,
}: {
  headers: string[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full overflow-x-auto", className)}>
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-ash-100 bg-ash-50/60 text-xs uppercase tracking-wider text-ash-500">
            {headers.map((header) => (
              <th key={header} className="whitespace-nowrap px-4 py-3 font-semibold">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-ash-100">{children}</tbody>
      </table>
    </div>
  );
}

export function OrderStepper({ status }: { status: OrderStatus }) {
  if (status === "CANCELLED") {
    return (
      <div className="rounded-card border border-red-200 bg-red-50 p-5">
        <p className="font-semibold text-red-800">This order was cancelled.</p>
        <p className="mt-1 text-sm text-red-700">It is not part of the normal delivery progress.</p>
      </div>
    );
  }

  const currentIndex = ORDER_FLOW.findIndex((step) => step.status === status);
  return (
    <ol className="space-y-0" aria-label="Order progress">
      {ORDER_FLOW.map((step, index) => {
        const complete = index < currentIndex;
        const current = index === currentIndex;
        return (
          <li key={step.status} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                  complete && "border-ash-800 bg-ash-800 text-white",
                  current && "border-ash-800 bg-citrus-300 text-ash-800",
                  !complete && !current && "border-ash-200 bg-white text-ash-300",
                )}
                aria-current={current ? "step" : undefined}
              >
                {complete ? "✓" : index + 1}
              </span>
              {index < ORDER_FLOW.length - 1 && (
                <span className={cn("h-10 w-px", complete ? "bg-ash-800" : "bg-ash-200")} />
              )}
            </div>
            <div className="pb-6 pt-1">
              <p className={cn("text-sm font-semibold", current ? "text-ash-800" : "text-ash-500")}>
                {step.label}
              </p>
              <p className="mt-0.5 text-xs text-ash-400">
                {complete ? "Completed" : current ? step.description : "Upcoming"}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
