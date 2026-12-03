"use client";

import { Minus, RotateCcw, X } from "lucide-react";
import { safeImageSrc } from "@/lib/images";
import type { ChatbotMode } from "@/lib/chatbot/types";

function statusFor(mode: ChatbotMode) {
  if (mode === "ai") return { label: "Online", dot: "bg-green-400" };
  if (mode === "faq") return { label: "FAQ assistance", dot: "bg-citrus-300" };
  return { label: "Temporarily unavailable", dot: "bg-ash-400" };
}

export function ChatbotHeader({
  businessName,
  logo,
  mode,
  onMinimize,
  onClose,
  onNewConversation,
}: {
  businessName: string;
  logo?: string | null;
  mode: ChatbotMode;
  onMinimize: () => void;
  onClose: () => void;
  onNewConversation: () => void;
}) {
  const logoSrc = safeImageSrc(logo);
  const status = statusFor(mode);

  return (
    <header className="flex items-center justify-between gap-3 bg-ash-800 px-4 py-3 text-white">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 ring-1 ring-white/20">
          {logoSrc ? (
            <img src={logoSrc} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="font-display text-lg text-white">L</span>
          )}
        </span>
        <div className="min-w-0">
          <p className="truncate font-display text-sm tracking-wide">{businessName.toUpperCase()}</p>
          <p className="flex items-center gap-1.5 text-[11px] text-ash-200">
            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${status.dot}`} />
            Virtual Assistant · {status.label}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={onNewConversation}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ash-200 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Start a new conversation"
          title="New conversation"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onMinimize}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ash-200 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Minimise chat"
          title="Minimise"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex h-8 w-8 items-center justify-center rounded-full text-ash-200 transition-colors hover:bg-white/10 hover:text-white"
          aria-label="Close chat"
          title="Close"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
