"use client";

import { useState } from "react";
import { Mail, Phone, Send } from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { mukellefDanisman } from "@/lib/mock-data";
import { useMukellefStore } from "@/lib/mukellef-store";

export function DanismanimSection() {
  const store = useMukellefStore();
  const mesajlar = store?.mesajlar ?? [];
  const [text, setText] = useState("");

  if (store && !store.demo) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeading title="Danışmanım" subtitle="Sorumlu SMMM'nizle doğrudan iletişime geçin" />
        <Card className="flex flex-col items-center gap-2 py-10 text-center">
          <span className="text-sm font-semibold text-foreground">Henüz bağlı bir mali müşaviriniz yok</span>
          <span className="max-w-md text-xs text-muted-text">
            Mali müşaviriniz gelirler.net üzerinden sizi mükellefi olarak eklediğinde iletişim bilgileri ve
            mesajlaşma bu sayfada görünecek.
          </span>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title="Danışmanım"
        subtitle="Sorumlu SMMM'nizle doğrudan iletişime geçin"
      />

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <Card className="flex w-full flex-col gap-3.5 lg:w-[300px] lg:shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-base font-bold text-white"
              style={{ background: "#3B82F6" }}
            >
              {mukellefDanisman.name
                .split(" ")
                .map((p) => p[0])
                .join("")}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-bold text-foreground">
                {mukellefDanisman.name}
              </span>
              <span className="text-xs text-muted-text">{mukellefDanisman.role}</span>
            </div>
          </div>
          <div className="flex flex-col gap-1 border-t border-border pt-3 text-sm">
            <span className="font-semibold text-foreground">{mukellefDanisman.office}</span>
          </div>
          <div className="flex flex-col gap-2 text-sm">
            <a
              href={`mailto:${mukellefDanisman.email}`}
              className="flex items-center gap-2 text-muted-text transition-colors hover:text-primary"
            >
              <Mail size={14} />
              {mukellefDanisman.email}
            </a>
            <a
              href={`tel:${mukellefDanisman.phone.replace(/\s/g, "")}`}
              className="flex items-center gap-2 text-muted-text transition-colors hover:text-primary"
            >
              <Phone size={14} />
              {mukellefDanisman.phone}
            </a>
          </div>
        </Card>

        <Card className="flex min-w-0 flex-1 flex-col gap-3.5">
          <SectionLabel>MESAJLAR</SectionLabel>
          <div className="flex max-h-[420px] flex-col gap-2.5 overflow-y-auto py-1">
            {mesajlar.map((m) => (
              <div
                key={m.id}
                className={cn(
                  "flex flex-col gap-0.5",
                  m.from === "ben" ? "items-end" : "items-start",
                )}
              >
                <div
                  className={cn(
                    "max-w-[80%] rounded-xl px-3.5 py-2.5 text-sm",
                    m.from === "ben"
                      ? "bg-primary text-white"
                      : "bg-muted-bg text-foreground",
                  )}
                >
                  {m.text}
                </div>
                <span className="text-[11px] text-muted-text">{m.time}</span>
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!text.trim()) return;
              store?.sendMessage(text.trim());
              setText("");
            }}
            className="flex items-center gap-2 border-t border-border pt-3.5"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Danışmanınıza mesaj yazın..."
              className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Gönder"
            >
              <Send size={15} />
            </button>
          </form>
        </Card>
      </div>
    </div>
  );
}
