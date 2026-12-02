"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Shown when a client-side data source fails. Keeps failure visually distinct
 * from an empty state and always offers a retry so skeletons never persist.
 */
export function LoadError({
  message,
  onRetry,
  title = "Could not load this content",
}: {
  message: string;
  onRetry: () => void;
  title?: string;
}) {
  return (
    <div
      role="alert"
      className="rounded-card border border-red-200 bg-red-50 p-6 text-sm text-red-700"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">{title}</p>
          <p className="mt-1 leading-6">{message}</p>
          <Button variant="outline" size="sm" className="mt-4 bg-white" onClick={onRetry}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
          </Button>
        </div>
      </div>
    </div>
  );
}
