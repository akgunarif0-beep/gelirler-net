"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export function Modal({
  title,
  onClose,
  children,
  maxWidth = "max-w-md",
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0F172A]/50 px-3 sm:px-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`flex w-full ${maxWidth} max-h-[88dvh] flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-[0_30px_70px_-24px_rgba(15,23,42,0.45)]`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-foreground"
            aria-label="Kapat"
          >
            <X size={15} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
