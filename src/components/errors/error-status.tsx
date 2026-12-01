import { AlertCircle, Clock, Lock, SearchX, UserCheck, WifiOff } from "lucide-react";
import type { ErrorKind } from "./types";

interface ErrorStatusProps {
  kind: ErrorKind;
  errorCode: string;
  statusLabel: string;
}

function StatusGlyph({ kind }: { kind: ErrorKind }) {
  const iconClass = "h-4 w-4 shrink-0 text-ash-800";
  switch (kind) {
    case "404":
      return <SearchX className={iconClass} aria-hidden="true" />;
    case "403":
      return <Lock className={iconClass} aria-hidden="true" />;
    case "401":
      return <UserCheck className={iconClass} aria-hidden="true" />;
    case "503":
      return <Clock className={iconClass} aria-hidden="true" />;
    case "network":
      return <WifiOff className={iconClass} aria-hidden="true" />;
    case "500":
    case "generic":
    default:
      return <AlertCircle className={iconClass} aria-hidden="true" />;
  }
}

export function ErrorStatus({ kind, errorCode, statusLabel }: ErrorStatusProps) {
  const isNumericCode = /^\d{3}$/.test(errorCode);

  return (
    <div className="ld-stagger-1 flex flex-col items-center gap-2.5 lg:items-start">
      <span
        className={`font-display leading-none tracking-[-0.04em] text-ash-800 tabular-nums ${
          isNumericCode
            ? "text-[3.5rem] font-light sm:text-[4.5rem] lg:text-[5.25rem]"
            : "text-[2.25rem] font-normal tracking-[0.06em] sm:text-[2.75rem] lg:text-[3.25rem]"
        }`}
        aria-label={`Error ${errorCode}`}
      >
        {errorCode}
      </span>

      <div
        className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.14em] text-ash-600 sm:text-[13px]"
        role="status"
      >
        <StatusGlyph kind={kind} />
        <span>{statusLabel}</span>
      </div>
    </div>
  );
}
