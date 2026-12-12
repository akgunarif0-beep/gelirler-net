"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Plus, Download, Eye, Trash2, CheckCircle2, Info, X } from "lucide-react";
import { PageHeading } from "@/components/ui/Card";
import { DataTable, type TableColumn } from "@/components/ui/Table";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { Modal } from "@/components/ui/Modal";
import { downloadCsv } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { ModuleContent } from "@/lib/module-content";
import { useKaliciDurum } from "@/lib/mukellef-store";

interface ToastMsg {
  id: number;
  message: string;
  tone: "success" | "info";
}

export function GenericModulePage({
  title,
  subtitle,
  basePath,
  tabs,
  content,
  kayitAnahtari,
}: {
  /** Mükellef panelinde kayıtların saklandığı anahtar (ör. "gelirler/satislar") */
  kayitAnahtari?: string;
  title: string;
  subtitle?: string;
  basePath: string;
  tabs: { slug: string; label: string }[];
  content: ModuleContent;
}) {
  const cols: TableColumn[] = useMemo(
    () => content.columns.map((c) => (typeof c === "string" ? { key: c, label: c } : c)),
    [content.columns],
  );

  const [rows, setRows] = useKaliciDurum<Record<string, string>[]>(
    `generic/${kayitAnahtari ?? basePath}`,
    content.rows,
    [],
  );
  const [viewRow, setViewRow] = useState<Record<string, string> | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});

  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastId = useRef(0);

  const pushToast = useCallback((message: string, tone: ToastMsg["tone"] = "success") => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const openAdd = () => {
    setDraft({});
    setAddOpen(true);
  };

  const submitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const newRow: Record<string, string> = {};
    for (const col of cols) {
      newRow[col.key] = draft[col.key]?.trim() || "—";
    }
    setRows((prev) => [newRow, ...prev]);
    setAddOpen(false);
    pushToast("Kayıt eklendi.", "success");
  };

  const deleteRow = (index: number) => {
    setRows((prev) => prev.filter((_, i) => i !== index));
    pushToast("Kayıt silindi.", "info");
  };

  const exportCsv = () => {
    downloadCsv(`${title.toLowerCase().replace(/\s+/g, "-")}.csv`, rows, cols);
    pushToast("CSV dosyası indirildi.", "success");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading title={title} subtitle={subtitle} />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
          >
            <Download size={13} />
            Dışa Aktar
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            <Plus size={13} />
            Yeni Kayıt
          </button>
        </div>
      </div>
      {tabs.length > 1 ? (
        <SubNavTabs basePath={basePath} items={tabs} />
      ) : null}
      {content.integrationNote ? (
        <p className="rounded-lg bg-warning-bg-strong px-3 py-2 text-xs font-medium text-warning-text">
          {content.integrationNote}
        </p>
      ) : null}
      <DataTable
        searchable
        searchPlaceholder="Kayıtlarda ara..."
        columns={cols}
        rows={rows}
        rowKey={(_, i) => String(i)}
        renderRowActions={(row, i) => (
          <>
            <button
              type="button"
              onClick={() => setViewRow(row)}
              aria-label="Görüntüle"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
            >
              <Eye size={14} />
            </button>
            <button
              type="button"
              onClick={() => deleteRow(i)}
              aria-label="Sil"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
            >
              <Trash2 size={14} />
            </button>
          </>
        )}
      />

      {viewRow ? (
        <Modal title="Kayıt Detayı" onClose={() => setViewRow(null)}>
          <div className="flex flex-col gap-2.5">
            {cols.map((col) => (
              <div key={col.key} className="flex items-center justify-between gap-4 border-b border-border pb-2 text-sm last:border-0">
                <span className="text-muted-text">{col.label}</span>
                <span className="font-semibold text-foreground">{viewRow[col.key] ?? "—"}</span>
              </div>
            ))}
          </div>
        </Modal>
      ) : null}

      {addOpen ? (
        <Modal title="Yeni Kayıt Ekle" onClose={() => setAddOpen(false)}>
          <form onSubmit={submitAdd} className="flex flex-col gap-3.5">
            {cols.map((col) => (
              <label key={col.key} className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">{col.label}</span>
                <input
                  value={draft[col.key] ?? ""}
                  onChange={(e) => setDraft((prev) => ({ ...prev, [col.key]: e.target.value }))}
                  placeholder={`${col.label} girin`}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            ))}
            <button
              type="submit"
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <Plus size={14} />
              Kaydet
            </button>
          </form>
        </Modal>
      ) : null}

      {toasts.length > 0 ? (
        <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
          {toasts.map((t) => {
            const Icon = t.tone === "success" ? CheckCircle2 : Info;
            return (
              <div
                key={t.id}
                className={cn(
                  "pointer-events-auto flex w-[320px] items-start gap-2.5 rounded-xl border-l-4 bg-card px-3.5 py-3 text-sm font-medium shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]",
                  t.tone === "success" ? "border-l-success text-success-text" : "border-l-primary text-primary",
                )}
              >
                <Icon size={17} className="mt-0.5 shrink-0" />
                <span className="flex-1 text-foreground">{t.message}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  className="shrink-0 text-muted-text hover:text-foreground"
                  aria-label="Kapat"
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
