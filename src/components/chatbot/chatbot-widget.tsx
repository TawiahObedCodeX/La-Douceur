"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChatbotLauncher } from "@/components/chatbot/chatbot-launcher";

const ChatbotWindow = dynamic(
  () => import("@/components/chatbot/chatbot-window").then((module) => module.ChatbotWindow),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-x-0 bottom-0 z-[70] flex h-[min(88dvh,720px)] w-full flex-col overflow-hidden rounded-t-2xl border border-ash-200 bg-white shadow-lift sm:inset-x-auto sm:bottom-6 sm:right-6 sm:h-[min(640px,calc(100vh-3rem))] sm:w-[min(420px,calc(100vw-3rem))] sm:rounded-2xl">
        <div className="bg-ash-800 px-4 py-4">
          <p className="font-display text-sm tracking-wide text-white">LA DOUCEUR</p>
          <p className="text-[11px] text-ash-200">Virtual Assistant</p>
        </div>
        <div className="flex flex-1 items-center justify-center gap-2 text-xs text-ash-400">
          <span className="loading-spinner h-4 w-4" />
          Opening chat…
        </div>
      </div>
    ),
  },
);

export function ChatbotWidget({
  businessName,
  logo,
}: {
  businessName: string;
  logo?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Keep the launcher away from the final checkout controls, where an overlap
  // could block order submission, especially on small screens.
  if (pathname === "/checkout" || pathname.startsWith("/orders/confirmation")) {
    return null;
  }

  return (
    <>
      {!open && <ChatbotLauncher onClick={() => setOpen(true)} />}
      {open && <ChatbotWindow businessName={businessName} logo={logo} onClose={() => setOpen(false)} />}
    </>
  );
}
