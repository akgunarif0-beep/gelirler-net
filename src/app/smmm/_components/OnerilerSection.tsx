"use client";

import { useState } from "react";
import { ArrowBigUp, Lightbulb, Plus } from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useSmmmStore } from "@/lib/smmm-store";
import { trUpper } from "@/lib/utils";

/**
 * "Öneriler" — Mükellef Portal'daki eşdeğerini model alan ürün öneri/geri
 * bildirim panosu. Kullanıcılar öneri gönderebilir, mevcut önerileri
 * oylayabilir; durum (İnceleniyor/Planlandı/Tamamlandı) gelirler.net ekibi
 * tarafından (bu demoda sabit) belirlenir.
 */

type OneriDurumu = "İnceleniyor" | "Planlandı" | "Tamamlandı";

interface Oneri {
  id: string;
  baslik: string;
  aciklama: string;
  kategori: string;
  durum: OneriDurumu;
  oy: number;
  oyVerildi: boolean;
}

const DURUM_TONU: Record<OneriDurumu, string> = {
  İnceleniyor: "bg-warning-bg-strong text-warning-text",
  Planlandı: "bg-[#EFF6FF] text-primary",
  Tamamlandı: "bg-success-bg text-success-text",
};

const BASLANGIC_ONERILER: Oneri[] = [
  {
    id: "on-1",
    baslik: "SGK E-Rapor için otomatik teyit hatırlatması",
    aciklama: "Teyit bekleyen e-Raporlar için 3 gün önce otomatik bildirim gönderilsin.",
    kategori: "SGK",
    durum: "Planlandı",
    oy: 24,
    oyVerildi: false,
  },
  {
    id: "on-2",
    baslik: "Mükellef bazlı toplu KEP gönderim raporu",
    aciklama: "Bordro KEP gönderimlerinin mükellef bazlı özet raporu dışa aktarılabilsin.",
    kategori: "Bordro",
    durum: "İnceleniyor",
    oy: 11,
    oyVerildi: false,
  },
  {
    id: "on-3",
    baslik: "Karanlık tema",
    aciklama: "Panelin tamamında karanlık tema seçeneği olsun.",
    kategori: "Arayüz",
    durum: "Tamamlandı",
    oy: 38,
    oyVerildi: true,
  },
  {
    id: "on-4",
    baslik: "Mobil uygulama bildirimleri",
    aciklama: "Yaklaşan son tarihler için mobil push bildirimi gönderilsin.",
    kategori: "Bildirim",
    durum: "İnceleniyor",
    oy: 7,
    oyVerildi: false,
  },
];

export function OnerilerSection() {
  const store = useSmmmStore();
  const [oneriler, setOneriler] = useState<Oneri[]>(BASLANGIC_ONERILER);
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState({ baslik: "", aciklama: "", kategori: "Genel" });

  const oyVer = (id: string) => {
    setOneriler((prev) =>
      prev.map((o) => (o.id === id ? { ...o, oy: o.oyVerildi ? o.oy - 1 : o.oy + 1, oyVerildi: !o.oyVerildi } : o)),
    );
  };

  const submitOneri = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.baslik.trim()) return;
    const yeni: Oneri = {
      id: `on-${Date.now()}`,
      baslik: draft.baslik.trim(),
      aciklama: draft.aciklama.trim() || "—",
      kategori: draft.kategori,
      durum: "İnceleniyor",
      oy: 1,
      oyVerildi: true,
    };
    setOneriler((prev) => [yeni, ...prev]);
    store?.pushToast("Öneriniz gönderildi, teşekkürler!", "success");
    setAddOpen(false);
    setDraft({ baslik: "", aciklama: "", kategori: "Genel" });
  };

  const siraliOneriler = [...oneriler].sort((a, b) => b.oy - a.oy);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading title="Öneriler" subtitle="Panelde görmek istediğiniz geliştirmeleri paylaşın, diğer önerilere oy verin" />
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B7A70]"
        >
          <Plus size={13} />
          Yeni Öneri
        </button>
      </div>

      <div className="flex flex-col gap-2.5">
        {siraliOneriler.map((o) => (
          <Card key={o.id} className="flex flex-row items-start gap-3.5">
            <button
              type="button"
              onClick={() => oyVer(o.id)}
              className={`flex w-14 shrink-0 flex-col items-center gap-0.5 rounded-xl border px-2 py-2 transition-colors ${
                o.oyVerildi
                  ? "border-[#0D9488] bg-[#0D9488]/10 text-[#0D9488]"
                  : "border-border bg-background text-muted-text hover:border-[#0D9488] hover:text-[#0D9488]"
              }`}
            >
              <ArrowBigUp size={16} fill={o.oyVerildi ? "currentColor" : "none"} />
              <span className="text-xs font-bold">{o.oy}</span>
            </button>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-foreground">{o.baslik}</h3>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${DURUM_TONU[o.durum]}`}>
                  {o.durum}
                </span>
              </div>
              <p className="text-xs text-muted-text">{o.aciklama}</p>
              <SectionLabel>{trUpper(o.kategori)}</SectionLabel>
            </div>
          </Card>
        ))}
      </div>

      {addOpen ? (
        <Modal title="Yeni Öneri Gönder" onClose={() => setAddOpen(false)}>
          <form onSubmit={submitOneri} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Başlık</span>
              <input
                value={draft.baslik}
                onChange={(e) => setDraft((p) => ({ ...p, baslik: e.target.value }))}
                required
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Açıklama</span>
              <textarea
                value={draft.aciklama}
                onChange={(e) => setDraft((p) => ({ ...p, aciklama: e.target.value }))}
                rows={3}
                className="resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Kategori</span>
              <select
                value={draft.kategori}
                onChange={(e) => setDraft((p) => ({ ...p, kategori: e.target.value }))}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              >
                {["Genel", "SGK", "Bordro", "e-Fatura", "Arayüz", "Bildirim", "Raporlama"].map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B7A70]"
            >
              <Lightbulb size={14} />
              Gönder
            </button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
