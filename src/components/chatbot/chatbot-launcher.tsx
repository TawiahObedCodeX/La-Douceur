"use client";

import { MessageCircle } from "lucide-react";

export function ChatbotLauncher({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Chat with the La Douceur virtual assistant"
      className="group fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-[calc(1rem+env(safe-area-inset-right))] z-40 flex h-14 w-14 items-center justify-center rounded-full bg-ash-800 text-white shadow-lift transition-all duration-200 hover:-translate-y-0.5 hover:bg-ash-700 focus:outline-none focus:ring-2 focus:ring-ash-300 focus:ring-offset-2 sm:bottom-6 sm:right-6"
    >
      <span
        aria-hidden="true"
        className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-citrus-300"
      />
      <MessageCircle className="h-6 w-6 transition-transform duration-200 group-hover:scale-105" />
      <span className="pointer-events-none absolute bottom-full right-0 mb-3 hidden whitespace-nowrap rounded-lg bg-ash-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-soft transition-opacity duration-200 group-hover:opacity-100 sm:block">
        Chat with us
      </span>
    </button>
  );
}
