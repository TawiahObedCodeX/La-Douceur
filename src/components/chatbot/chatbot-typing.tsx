export function ChatbotTyping({ label = "Assistant is typing" }: { label?: string }) {
  return (
    <div className="flex items-end gap-2" aria-label={label} role="status">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ash-800 text-[11px] font-semibold text-white">
        L
      </span>
      <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-ash-100 bg-white px-4 py-3 shadow-soft">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ash-400 [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ash-400 [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ash-400" />
      </div>
    </div>
  );
}
