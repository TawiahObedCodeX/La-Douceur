"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function ChatbotInput({
  disabled,
  onSend,
  placeholder = "Ask about our menu, delivery or an order…",
}: {
  disabled: boolean;
  onSend: (value: string) => void;
  placeholder?: string;
}) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim().length > 0 && !disabled;

  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = "0px";
    element.style.height = `${Math.min(element.scrollHeight, 120)}px`;
  }, [value]);

  function submit() {
    if (!canSend) return;
    onSend(value.trim());
    setValue("");
    textareaRef.current?.focus();
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="border-t border-ash-100 bg-white p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-3"
    >
      <div className="flex items-end gap-2 rounded-2xl border border-ash-200 bg-ash-50 p-1.5 transition-colors focus-within:border-ash-400 focus-within:bg-white">
        <label htmlFor="chatbot-message" className="sr-only">
          Message La Douceur
        </label>
        <textarea
          id="chatbot-message"
          ref={textareaRef}
          rows={1}
          value={value}
          maxLength={2000}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={disabled ? "Chat is temporarily unavailable" : placeholder}
          className="max-h-[120px] min-h-9 flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-ash-800 outline-none placeholder:text-ash-400 disabled:cursor-not-allowed disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200",
            canSend
              ? "bg-ash-800 text-white hover:bg-ash-700"
              : "cursor-not-allowed bg-ash-200 text-ash-400",
          )}
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-2 px-1">
        <p className="text-[10px] text-ash-400">La Douceur topics only. Never share passwords or card details.</p>
        {value.length > 1800 && <p className="text-[10px] text-ash-400">{value.length}/2000</p>}
      </div>
    </form>
  );
}
