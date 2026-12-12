"use client";

import { useState } from "react";
import { Download, Upload, X } from "lucide-react";
import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { downloadStub } from "@/lib/utils";
import { mukellefBelgelerDanismandan } from "@/lib/mock-data";
import { useMukellefStore } from "@/lib/mukellef-store";

const COLUMNS = [
  { key: "ad", label: "Belge Adı" },
  { key: "tur", label: "Tür" },
  { key: "tarih", label: "Tarih" },
  { key: "boyut", label: "Boyut" },
];

const DOC_TYPES = ["Ekstre", "Sözleşme", "Fatura", "Resmi Yazı", "Diğer"];

export function BelgelerimSection({ activeSlug = "danismandan-gelenler" }: { activeSlug?: string }) {
  const store = useMukellefStore();
  const [modalOpen, setModalOpen] = useState(false);

  const yuklenenler = store?.belgelerYuklenen ?? [];

  const downloadAction = (row: Record<string, string>) => (
    <button
      type="button"
      onClick={() =>
        downloadStub(
          row.ad,
          row.ad,
          `Bu, "${row.ad}" belgesi için gelirler.net demo panelinde oluşturulmuş bir yer tutucu dosyadır.`,
        )
      }
      className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
    >
      <Download size={13} />
      İndir
    </button>
  );

  return (
    <>
      <TabbedTablePage
        title="Belgelerim"
        subtitle="Danışmanınızla aranızda paylaşılan tüm belgeler"
        basePath="/mukellef/belgelerim"
        activeSlug={activeSlug}
        headerActions={
          activeSlug === "yuklediklerim" ? (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <Upload size={14} />
              Evrak Yükle
            </button>
          ) : undefined
        }
        tabs={[
          {
            slug: "danismandan-gelenler",
            label: "Danışmanımdan Gelenler",
            columns: COLUMNS,
            rows: store?.demo === false ? [] : mukellefBelgelerDanismandan,
            searchable: true,
            renderRowActions: downloadAction,
            emptyMessage: "Danışmanınız henüz bir belge paylaşmadı.",
          },
          {
            slug: "yuklediklerim",
            label: "Yüklediklerim",
            columns: COLUMNS,
            rows: yuklenenler,
            searchable: true,
            renderRowActions: downloadAction,
            emptyMessage: "Henüz belge yüklemediniz.",
          },
        ]}
      />

      {modalOpen ? (
        <UploadModal onClose={() => setModalOpen(false)} />
      ) : null}
    </>
  );
}

function UploadModal({ onClose }: { onClose: () => void }) {
  const store = useMukellefStore();
  const [name, setName] = useState("");
  const [type, setType] = useState(DOC_TYPES[0]);

  const canSubmit = name.trim().length > 0;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0F172A]/50 px-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSubmit) return;
          const filename = /\.[a-z0-9]+$/i.test(name.trim()) ? name.trim() : `${name.trim()}.pdf`;
          store?.uploadDocument(filename, type);
          onClose();
        }}
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-[0_30px_70px_-24px_rgba(15,23,42,0.45)]"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">Evrak Yükle</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-foreground"
            aria-label="Kapat"
          >
            <X size={15} />
          </button>
        </div>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Belge Adı</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Örn. Eylül Banka Ekstresi.pdf"
            required
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Belge Türü</span>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            {DOC_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-1 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-muted-text hover:bg-muted-bg"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Yükle
          </button>
        </div>
      </form>
    </div>
  );
}
