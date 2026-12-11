"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { useKurucuStore } from "@/lib/kurucu-store";

const STATUS_OPTIONS = ["Açık", "İşlemde", "Kapalı"];

const PRIORITY_TONE: Record<string, string> = {
  Yüksek: "text-destructive-text",
  Orta: "text-warning-text",
  Düşük: "text-muted-text",
};

export function SupportSection() {
  const store = useKurucuStore();
  const tickets = store?.supportTickets ?? [];
  const [selectedId, setSelectedId] = useState<string | undefined>(tickets[0]?.id);
  const [reply, setReply] = useState("");
  const [lastReplyAt, setLastReplyAt] = useState<string | null>(null);

  const selected = tickets.find((t) => t.id === selectedId) ?? tickets[0];

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title="Destek Talepleri"
        subtitle="Ofislerden gelen destek taleplerini görüntüle ve yönet"
      />
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <DataTable
            searchable
            searchPlaceholder="Talep no, konu veya ofis ara..."
            columns={[
              { key: "id", label: "Talep No" },
              { key: "subject", label: "Konu" },
              { key: "office", label: "Ofis / Firma" },
              { key: "priority", label: "Öncelik" },
              { key: "status", label: "Durum" },
            ]}
            rows={tickets}
            rowKey={(row) => row.id}
            activeRowKey={selected?.id}
            onRowClick={(row) => {
              setSelectedId(row.id);
              setReply("");
              setLastReplyAt(null);
            }}
          />
        </div>

        <div className="w-full shrink-0 lg:w-[340px]">
          {selected ? (
            <Card className="flex flex-col gap-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-semibold text-muted-text">
                    {selected.id}
                  </span>
                  <span className="text-sm font-bold text-foreground">
                    {selected.subject}
                  </span>
                </div>
                <StatusBadge status={selected.status} />
              </div>

              <div className="flex flex-col gap-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-text">Ofis / Firma</span>
                  <span className="font-medium text-foreground">{selected.office}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-text">Öncelik</span>
                  <span
                    className={`font-semibold ${PRIORITY_TONE[selected.priority] ?? "text-foreground"}`}
                  >
                    {selected.priority}
                  </span>
                </div>
              </div>

              <label className="flex flex-col gap-1.5 text-sm">
                <SectionLabel>DURUM</SectionLabel>
                <select
                  value={selected.status}
                  onChange={(e) => store?.updateTicketStatus(selected.id, e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5 text-sm">
                <SectionLabel>YANIT YAZ</SectionLabel>
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  rows={4}
                  placeholder={`${selected.office} ofisine yanıt yaz...`}
                  className="resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <button
                type="button"
                disabled={!reply.trim()}
                onClick={() => {
                  const sentAt = new Date().toLocaleTimeString("tr-TR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  setLastReplyAt(sentAt);
                  setReply("");
                  if (selected.status === "Açık") {
                    store?.updateTicketStatus(selected.id, "İşlemde");
                  } else {
                    store?.pushToast("Yanıt gönderildi.", "success");
                  }
                }}
                className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={14} />
                Yanıtla
              </button>
              {lastReplyAt ? (
                <p className="text-center text-xs text-muted-text">
                  Son yanıt {lastReplyAt} itibarıyla gönderildi.
                </p>
              ) : null}
            </Card>
          ) : (
            <Card className="text-center text-sm text-muted-text">
              Görüntülenecek talep yok.
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
