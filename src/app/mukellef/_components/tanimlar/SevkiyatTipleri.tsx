"use client";

import { useState } from "react";
import { Plus, Trash2, Truck } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useMukellefStore, useKaliciDurum } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "./shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const SEVKIYAT_TIPI_OPTIONS = ["Kendi Aracım", "Kargo Firması", "Nakliye Firması", "Alıcı Kendi Aracıyla Alacak"];
const ULKE_OPTIONS = ["Türkiye", "Almanya", "Hollanda", "Bulgaristan", "Diğer"];
const EVET_HAYIR = ["Hayır", "Evet"];

interface SevkiyatTipi {
  id: string;
  sevkiyatTipi: string;
  kayitBaslik: string;
  surucu: string;
  aracPlaka: string;
  durum: "Aktif" | "Pasif";
}

const DEFAULT_SEVKIYATLAR: SevkiyatTipi[] = [
  { id: "sv1", sevkiyatTipi: "Kendi Aracım", kayitBaslik: "Merkez Depo Sevkiyatı", surucu: "Mehmet Yıldız", aracPlaka: "34 ABC 123", durum: "Aktif" },
  { id: "sv2", sevkiyatTipi: "Kargo Firması", kayitBaslik: "Standart Kargo Gönderimi", surucu: "—", aracPlaka: "—", durum: "Aktif" },
];

function emptyDraft() {
  return {
    sevkiyatTipi: SEVKIYAT_TIPI_OPTIONS[0],
    kayitBaslik: "",
    yurtDisinda: EVET_HAYIR[0],
    surucuIsim: "",
    surucuSoyisim: "",
    aracPlaka: "",
    aracUlke: ULKE_OPTIONS[0],
    dorsePlaka: "",
    dorseUlke: ULKE_OPTIONS[0],
    vergiTcNo: "",
    gsmNo: "",
    ePosta: "",
    kayitNot: "",
  };
}

export function SevkiyatTipleri() {
  const store = useMukellefStore();
  const [sevkiyatlar, setSevkiyatlar] = useKaliciDurum<SevkiyatTipi[]>("tanimlar/sevkiyat-tipleri", DEFAULT_SEVKIYATLAR, []);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft());

  const set = <K extends keyof ReturnType<typeof emptyDraft>>(key: K, value: ReturnType<typeof emptyDraft>[K]) =>
    setDraft((p) => ({ ...p, [key]: value }));

  const sil = (id: string) => {
    setSevkiyatlar((prev) => prev.filter((s) => s.id !== id));
    store?.pushToast("Sevkiyat tipi silindi.", "info");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.kayitBaslik.trim()) {
      store?.pushToast("Lütfen kayıt başlığı girin.", "destructive");
      return;
    }
    const surucuAdi = [draft.surucuIsim.trim(), draft.surucuSoyisim.trim()].filter(Boolean).join(" ") || "—";
    setSevkiyatlar((prev) => [
      {
        id: `sevkiyat-${Date.now()}`,
        sevkiyatTipi: draft.sevkiyatTipi,
        kayitBaslik: draft.kayitBaslik.trim(),
        surucu: surucuAdi,
        aracPlaka: draft.aracPlaka.trim() || "—",
        durum: "Aktif",
      },
      ...prev,
    ]);
    setFormOpen(false);
    setDraft(emptyDraft());
    store?.pushToast("Yeni sevkiyat tipi tanımlandı.", "success");
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
              <Truck size={16} />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Sevkiyat Tipleri</h3>
              <p className="text-xs text-muted-text">İrsaliye ve sevkiyat belgelerinde kullanılacak taşıma tanımları.</p>
            </div>
          </div>
          <button type="button" onClick={() => setFormOpen((v) => !v)} className={primaryButtonClass}>
            <Plus size={13} />
            Yeni Ekle
          </button>
        </div>
        <YatayKaydirma>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="px-5 py-2.5">Sevkiyat Tipi</th>
                <th className="px-5 py-2.5">Kayıt Başlık</th>
                <th className="px-5 py-2.5">Sürücü</th>
                <th className="px-5 py-2.5">Araç Plaka</th>
                <th className="px-5 py-2.5">Durum</th>
                <th className="px-5 py-2.5 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody>
              {sevkiyatlar.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-muted-text">
                    Tanımlı sevkiyat tipi yok.
                  </td>
                </tr>
              ) : (
                sevkiyatlar.map((s) => (
                  <tr key={s.id} className="border-t border-border">
                    <td className="px-5 py-2.5 font-medium text-foreground">{s.sevkiyatTipi}</td>
                    <td className="px-5 py-2.5">{s.kayitBaslik}</td>
                    <td className="px-5 py-2.5 text-muted-text">{s.surucu}</td>
                    <td className="px-5 py-2.5 text-muted-text">{s.aracPlaka}</td>
                    <td className="px-5 py-2.5">
                      <Badge tone={s.durum === "Aktif" ? "success" : "muted"}>{s.durum}</Badge>
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => sil(s.id)}
                        aria-label={`${s.kayitBaslik} sil`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </YatayKaydirma>
        <div className="h-1" />
      </Card>

      {formOpen ? (
        <Card className="flex flex-col gap-3.5">
          <h3 className="text-sm font-bold text-foreground">Yeni Sevkiyat Tipi</h3>
          <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Sevkiyat Tipi</span>
              <select value={draft.sevkiyatTipi} onChange={(e) => set("sevkiyatTipi", e.target.value)} className={inputClass}>
                {SEVKIYAT_TIPI_OPTIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Kayıt Başlık</span>
              <input value={draft.kayitBaslik} onChange={(e) => set("kayitBaslik", e.target.value)} required className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Adres Yurt Dışında Mı</span>
              <select value={draft.yurtDisinda} onChange={(e) => set("yurtDisinda", e.target.value)} className={inputClass}>
                {EVET_HAYIR.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <div />
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Sürücü İsim</span>
              <input value={draft.surucuIsim} onChange={(e) => set("surucuIsim", e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Sürücü Soyisim</span>
              <input value={draft.surucuSoyisim} onChange={(e) => set("surucuSoyisim", e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Araç Plaka</span>
              <input value={draft.aracPlaka} onChange={(e) => set("aracPlaka", e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Araç Plaka Ülke</span>
              <select value={draft.aracUlke} onChange={(e) => set("aracUlke", e.target.value)} className={inputClass}>
                {ULKE_OPTIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Dorse Plaka</span>
              <input value={draft.dorsePlaka} onChange={(e) => set("dorsePlaka", e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Dorse Plaka Ülke</span>
              <select value={draft.dorseUlke} onChange={(e) => set("dorseUlke", e.target.value)} className={inputClass}>
                {ULKE_OPTIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Vergi/TC No</span>
              <input value={draft.vergiTcNo} onChange={(e) => set("vergiTcNo", e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Gsm No</span>
              <input value={draft.gsmNo} onChange={(e) => set("gsmNo", e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">E-Posta</span>
              <input type="email" value={draft.ePosta} onChange={(e) => set("ePosta", e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
              <span className="font-medium text-foreground">Kayıt Not Alanı</span>
              <textarea value={draft.kayitNot} onChange={(e) => set("kayitNot", e.target.value)} rows={2} className={inputClass} />
            </label>
            <div className="flex items-center gap-2 sm:col-span-2">
              <button type="submit" className={primaryButtonClass}>
                <Plus size={13} />
                Kaydet
              </button>
              <button type="button" onClick={() => setFormOpen(false)} className={secondaryButtonClass}>
                Vazgeç
              </button>
            </div>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
