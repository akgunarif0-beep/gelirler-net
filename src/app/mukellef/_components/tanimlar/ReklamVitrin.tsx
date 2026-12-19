"use client";

import { useState } from "react";
import { Image as ImageIcon, Megaphone, Plus, Trash2, Upload } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore, useKaliciDurum } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "./shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const REKLAM_TIPI_OPTIONS = ["Ana Sayfa Slider", "Giriş Sayfası Banner", "Mobil Banner"];

interface ReklamOge {
  id: string;
  gorselAdi: string;
  reklamTipi: string;
  baslik1: string;
  bilgi1: string;
  link: string;
  sirasi: number;
  aktif: boolean;
}

const DEFAULT_REKLAMLAR: ReklamOge[] = [
  {
    id: "r1",
    gorselAdi: "yilbasi-kampanya.jpg",
    reklamTipi: "Ana Sayfa Slider",
    baslik1: "Yeni Yıla Özel %20 İndirim",
    bilgi1: "Tüm e-Belge kontör paketlerinde geçerlidir.",
    link: "https://gelirler.net/kampanya",
    sirasi: 1,
    aktif: true,
  },
];

function emptyDraft() {
  return {
    reklamTipi: REKLAM_TIPI_OPTIONS[0],
    gorselAdi: "",
    link: "",
    baslik1: "",
    bilgi1: "",
    baslik2: "",
    bilgi2: "",
    baslik3: "",
    bilgi3: "",
    baslik4: "",
    bilgi4: "",
    sirasi: "1",
    aktif: true,
  };
}

export function ReklamVitrin() {
  const store = useMukellefStore();
  const [reklamlar, setReklamlar] = useKaliciDurum<ReklamOge[]>("tanimlar/reklam-vitrin", DEFAULT_REKLAMLAR, []);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft());

  const set = <K extends keyof ReturnType<typeof emptyDraft>>(key: K, value: ReturnType<typeof emptyDraft>[K]) =>
    setDraft((p) => ({ ...p, [key]: value }));

  const sil = (id: string) => {
    setReklamlar((prev) => prev.filter((r) => r.id !== id));
    store?.pushToast("Reklam/Vitrin kaydı silindi.", "info");
  };

  const toggleAktif = (id: string) => {
    setReklamlar((prev) => prev.map((r) => (r.id === id ? { ...r, aktif: !r.aktif } : r)));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.baslik1.trim()) {
      store?.pushToast("Lütfen en az bir vitrin başlığı girin.", "destructive");
      return;
    }
    setReklamlar((prev) => [
      {
        id: `reklam-${Date.now()}`,
        gorselAdi: draft.gorselAdi.trim() || "gorsel-yok.jpg",
        reklamTipi: draft.reklamTipi,
        baslik1: draft.baslik1.trim(),
        bilgi1: draft.bilgi1.trim(),
        link: draft.link.trim() || "—",
        sirasi: Number(draft.sirasi) || 1,
        aktif: draft.aktif,
      },
      ...prev,
    ]);
    setFormOpen(false);
    setDraft(emptyDraft());
    store?.pushToast("Yeni reklam/vitrin kaydı eklendi.", "success");
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
              <Megaphone size={16} />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Reklam - Vitrin</h3>
              <p className="text-xs text-muted-text">Panelde gösterilen kampanya ve vitrin görsellerinin yönetimi.</p>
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
                <th className="px-5 py-2.5">Görsel</th>
                <th className="px-5 py-2.5">Reklam Tipi</th>
                <th className="px-5 py-2.5">Başlık</th>
                <th className="px-5 py-2.5">Bilgi</th>
                <th className="px-5 py-2.5">Link</th>
                <th className="px-5 py-2.5">Sırası</th>
                <th className="px-5 py-2.5">Durum</th>
                <th className="px-5 py-2.5 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody>
              {reklamlar.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-muted-text">
                    Tanımlı reklam/vitrin kaydı yok.
                  </td>
                </tr>
              ) : (
                reklamlar.map((r) => (
                  <tr key={r.id} className="border-t border-border">
                    <td className="px-5 py-2.5">
                      <div className="flex h-8 w-11 items-center justify-center rounded-lg bg-muted-bg text-muted-text" title={r.gorselAdi}>
                        <ImageIcon size={14} />
                      </div>
                    </td>
                    <td className="px-5 py-2.5">{r.reklamTipi}</td>
                    <td className="px-5 py-2.5 font-medium text-foreground">{r.baslik1}</td>
                    <td className="max-w-[220px] truncate px-5 py-2.5 text-muted-text">{r.bilgi1}</td>
                    <td className="max-w-[160px] truncate px-5 py-2.5 text-primary">{r.link}</td>
                    <td className="px-5 py-2.5">{r.sirasi}</td>
                    <td className="px-5 py-2.5">
                      <Toggle checked={r.aktif} onChange={() => toggleAktif(r.id)} label={`${r.baslik1} aktif/pasif`} />
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => sil(r.id)}
                        aria-label={`${r.baslik1} sil`}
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
          <h3 className="text-sm font-bold text-foreground">Yeni Reklam / Vitrin Ekle</h3>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Reklam Tipi</span>
                <select value={draft.reklamTipi} onChange={(e) => set("reklamTipi", e.target.value)} className={inputClass}>
                  {REKLAM_TIPI_OPTIONS.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Görsel</span>
                <div className="flex items-center gap-2">
                  <label className="flex flex-1 cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-border bg-background px-3 py-2 text-xs text-muted-text hover:border-primary hover:text-primary">
                    <Upload size={13} />
                    {draft.gorselAdi || "Görsel seçin..."}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => set("gorselAdi", e.target.files?.[0]?.name ?? "")}
                    />
                  </label>
                </div>
              </label>
              <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
                <span className="font-medium text-foreground">Link</span>
                <input value={draft.link} onChange={(e) => set("link", e.target.value)} placeholder="https://..." className={inputClass} />
              </label>
            </div>

            {[1, 2, 3, 4].map((i) => {
              const baslikKey = `baslik${i}` as keyof ReturnType<typeof emptyDraft>;
              const bilgiKey = `bilgi${i}` as keyof ReturnType<typeof emptyDraft>;
              return (
                <div key={i} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium text-foreground">
                      Vitrin Başlık {i}
                      {i === 1 ? " *" : ""}
                    </span>
                    <input
                      value={draft[baslikKey] as string}
                      onChange={(e) => set(baslikKey, e.target.value)}
                      required={i === 1}
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1.5 text-sm">
                    <span className="font-medium text-foreground">Vitrin Bilgi {i}</span>
                    <input value={draft[bilgiKey] as string} onChange={(e) => set(bilgiKey, e.target.value)} className={inputClass} />
                  </label>
                </div>
              );
            })}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Sırası</span>
                <input type="number" min={1} value={draft.sirasi} onChange={(e) => set("sirasi", e.target.value)} className={inputClass} />
              </label>
              <label className="flex items-center gap-2.5 pt-6 text-sm">
                <Toggle checked={draft.aktif} onChange={() => set("aktif", !draft.aktif)} label="Yeni kayıt aktif" />
                <span className="font-medium text-foreground">Durum: {draft.aktif ? "Aktif" : "Pasif"}</span>
              </label>
            </div>

            <div className="flex items-center gap-2">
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
