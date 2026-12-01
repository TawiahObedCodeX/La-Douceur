"use client";

import { useEffect } from "react";
import { ErrorPage } from "@/components/errors/error-page";
import { ERROR_PRESETS } from "@/components/errors/error-presets";

export default function RouteErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const preset = ERROR_PRESETS["500"];

  useEffect(() => {
    // Safe client-side telemetry: never surface stack traces or internals to customers.
    console.error("[La Douceur RouteError]", error.name, error.digest ?? "");
  }, [error]);

  return (
    <ErrorPage
      kind={preset.kind}
      errorCode={preset.errorCode}
      statusLabel={preset.statusLabel}
      heading={preset.heading}
      description={preset.description}
      illustrationType={preset.illustrationType}
      supportInfo={preset.supportInfo}
      onRetry={reset}
      primaryAction={{ label: "Try Again", intent: "retry" }}
      secondaryAction={{ label: "Back to Home", intent: "home", href: "/" }}
      tertiaryAction={{ label: "Go Back", intent: "back" }}
    />
  );
}
