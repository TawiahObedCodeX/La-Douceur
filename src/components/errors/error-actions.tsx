"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Home, LogIn, RefreshCw, UtensilsCrossed } from "lucide-react";
import type { ErrorActionConfig, ErrorActionIntent } from "./types";

interface ErrorActionsProps {
  primaryAction: ErrorActionConfig;
  secondaryAction?: ErrorActionConfig;
  tertiaryAction?: ErrorActionConfig;
  isRetrying?: boolean;
  retryFeedback?: string | null;
  onRetry?: () => void;
}

function ActionIcon({ intent, spinning }: { intent: ErrorActionIntent; spinning?: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${spinning ? "animate-spin" : ""}`;
  switch (intent) {
    case "home":
      return <Home className={cls} aria-hidden="true" />;
    case "menu":
      return <UtensilsCrossed className={cls} aria-hidden="true" />;
    case "retry":
      return <RefreshCw className={cls} aria-hidden="true" />;
    case "signin":
      return <LogIn className={cls} aria-hidden="true" />;
    case "back":
      return <ArrowLeft className={cls} aria-hidden="true" />;
  }
}

const baseControl =
  "ld-btn inline-flex shrink-0 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60";

export function ErrorActions({
  primaryAction,
  secondaryAction,
  tertiaryAction,
  isRetrying = false,
  retryFeedback,
  onRetry,
}: ErrorActionsProps) {
  const router = useRouter();

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  };

  const runAction = (action: ErrorActionConfig) => {
    if (action.intent === "retry") {
      if (isRetrying) return;
      if (onRetry) {
        onRetry();
      } else if (typeof window !== "undefined") {
        window.location.reload();
      }
      return;
    }
    if (action.intent === "back") {
      goBack();
      return;
    }
    if (action.href) {
      router.push(action.href);
      return;
    }
    if (action.intent === "menu") {
      router.push("/menu");
      return;
    }
    if (action.intent === "signin") {
      router.push("/account/login");
      return;
    }
    router.push("/");
  };

  const renderControl = (
    action: ErrorActionConfig,
    variant: "primary" | "secondary" | "tertiary",
  ) => {
    const disabled = isRetrying && action.intent === "retry";
    const isLink = Boolean(action.href) && action.intent !== "retry" && action.intent !== "back";

    const classes =
      variant === "primary"
        ? `${baseControl} min-h-[46px] w-full rounded-full bg-ash-800 px-6 py-3 text-[14px] font-medium text-white hover:bg-ash-900 sm:w-auto`
        : variant === "secondary"
          ? `${baseControl} min-h-[46px] w-full rounded-full border border-ash-200 bg-white px-6 py-3 text-[14px] font-medium text-ash-800 hover:border-ash-500 hover:bg-ash-50 sm:w-auto`
          : `${baseControl} min-h-[40px] rounded-md px-2 py-1.5 text-[14px] font-medium text-ash-600 hover:text-ash-800`;

    const label = disabled && action.intent === "retry" ? "Trying again..." : action.label;

    if (isLink) {
      return (
        <Link href={action.href!} aria-label={action.ariaLabel || action.label} className={classes}>
          <ActionIcon intent={action.intent} />
          <span>{label}</span>
        </Link>
      );
    }

    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={action.ariaLabel || action.label}
        onClick={() => runAction(action)}
        className={classes}
      >
        <ActionIcon intent={action.intent} spinning={disabled} />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <div className="ld-stagger-4 mt-7 flex flex-col items-center gap-3.5 sm:mt-8 lg:items-start">
      <div className="flex w-full flex-col items-stretch gap-3 sm:w-auto sm:flex-row sm:items-center">
        {renderControl(primaryAction, "primary")}
        {secondaryAction && renderControl(secondaryAction, "secondary")}
      </div>

      {tertiaryAction && <div className="pt-0.5">{renderControl(tertiaryAction, "tertiary")}</div>}

      {retryFeedback && (
        <p role="status" aria-live="polite" className="pt-1 text-[13px] font-medium text-ash-600">
          {retryFeedback}
        </p>
      )}
    </div>
  );
}
