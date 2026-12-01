export type ErrorKind = "404" | "500" | "403" | "401" | "503" | "network" | "generic";

export type ErrorIllustrationType =
  | "missing-smoothie"
  | "server-trouble"
  | "access-lock"
  | "auth-welcome"
  | "kitchen-break"
  | "network-offline"
  | "unexpected-generic";

export type ErrorActionIntent = "home" | "menu" | "retry" | "signin" | "back";

export interface ErrorActionConfig {
  label: string;
  intent: ErrorActionIntent;
  href?: string;
  ariaLabel?: string;
}

export interface ErrorPageProps {
  kind: ErrorKind;
  errorCode: string;
  statusLabel: string;
  heading: string;
  description: string;
  illustrationType: ErrorIllustrationType;
  primaryAction: ErrorActionConfig;
  secondaryAction?: ErrorActionConfig;
  tertiaryAction?: ErrorActionConfig;
  supportInfo?: string;
  isRetrying?: boolean;
  retryFeedback?: string | null;
  onRetry?: () => void;
}
