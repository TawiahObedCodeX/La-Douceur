import type { ErrorIllustrationType, ErrorKind } from "./types";

export interface ErrorPreset {
  kind: ErrorKind;
  errorCode: string;
  statusLabel: string;
  heading: string;
  description: string;
  illustrationType: ErrorIllustrationType;
  supportInfo?: string;
}

export const ERROR_PRESETS: Record<ErrorKind, ErrorPreset> = {
  "404": {
    kind: "404",
    errorCode: "404",
    statusLabel: "Page Not Found",
    heading: "Oops! This page has gone missing.",
    description:
      "Looks like this little treat isn't on our menu. The page you're looking for may have moved, or the link may be incorrect.",
    illustrationType: "missing-smoothie",
  },
  "500": {
    kind: "500",
    errorCode: "500",
    statusLabel: "Internal Server Error",
    heading: "Something went wrong.",
    description:
      "We're experiencing a little trouble behind the scenes. Our team will work to get things back on track.",
    illustrationType: "server-trouble",
    supportInfo: "If this keeps happening, please refresh shortly or return to the homepage.",
  },
  "403": {
    kind: "403",
    errorCode: "403",
    statusLabel: "Access Denied",
    heading: "This area is reserved.",
    description:
      "You don't have permission to access this page. Please sign in with an account that has the required access.",
    illustrationType: "access-lock",
  },
  "401": {
    kind: "401",
    errorCode: "401",
    statusLabel: "Authentication Required",
    heading: "Welcome back!",
    description: "Please sign in to continue where you left off.",
    illustrationType: "auth-welcome",
  },
  "503": {
    kind: "503",
    errorCode: "503",
    statusLabel: "Service Unavailable",
    heading: "We'll be back shortly.",
    description: "Our kitchen is taking a short break. Please try again in a little while.",
    illustrationType: "kitchen-break",
    supportInfo: "Your saved bag items will remain ready as soon as service resumes.",
  },
  network: {
    kind: "network",
    errorCode: "OFFLINE",
    statusLabel: "Connection Interrupted",
    heading: "Looks like we've lost connection.",
    description:
      "We couldn't connect right now. Please check your internet connection and try again.",
    illustrationType: "network-offline",
    supportInfo: "Check Wi-Fi or mobile data, then select Try Again to reconnect.",
  },
  generic: {
    kind: "generic",
    errorCode: "ERROR",
    statusLabel: "Unexpected Error",
    heading: "Something unexpected happened.",
    description: "Sorry about that. Please try again or return to our store.",
    illustrationType: "unexpected-generic",
  },
};
