"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="fixed bottom-auto left-1/2 right-auto top-1/2 m-0 max-h-[90vh] w-[min(94vw,640px)] -translate-x-1/2 -translate-y-1/2 rounded-card border border-ash-100 bg-white p-0 text-ash-800 shadow-lift backdrop:bg-ash-900/60"
    >
      <div className="flex items-center justify-between gap-4 border-b border-ash-100 px-6 py-4">
        <h2 id={titleId} className="font-display text-xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close dialog" className="shrink-0 rounded-full p-1 text-ash-400 hover:bg-ash-100">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="max-h-[calc(90vh-4.5rem)] overflow-y-auto px-6 py-5">{children}</div>
    </dialog>
  );
}
