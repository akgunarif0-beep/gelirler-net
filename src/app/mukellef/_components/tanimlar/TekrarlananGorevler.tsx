"use client";

import { useMemo, useState } from "react";
import { Plus, Repeat, Search, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore, useKaliciDurum } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass } from "./shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

interface TekrarGorev {
  id: string;
  baslik: string;
  siklik: string;
  sonrakiCalisma: string;
  atanan: string;
  durum: "Aktif" | "Duraklatıldı";
}

const SIKLIK_OPTIONS = ["Günlük", "Haftalık", "Aylık", "3 Aylık", "Yıllık"];
const ATANAN_OPTIONS = ["Arif Akgün", "Muhasebe Ekibi", "Ofis Yöneticisi"];

const DEFAULT_GOREVLER: TekrarGorev[] = [
  { id: "g1", baslik: "Aylık KDV Beyannamesi Hazırlığı", siklik: "Aylık", sonrakiCalisma: "26.10.2026", atanan: "Muhasebe Ekibi", durum: "Aktif" },
  { id: "g2", baslik: "Haftalık Cari Mutabakat Kontrolü", siklik: "Haftalık", sonrakiCalisma: "28.09.2026", atanan: "Arif Akgün", durum: "Aktif" },
];

export function TekrarlananGorevler() {
  const store = useMukellefStore();
  const [gorevler, setGorevler] = useKaliciDurum<TekrarGorev[]>("tanimlar/tekrarlanan-gorevler", DEFAULT_GOREVLER, []);
  const [query, setQuery] = useState("");
  const [siklikFiltre, setSiklikFiltre] = useState("Tümü");
  const [createOpen, setCreateOpen] = useState(false);

  const [baslik, setBaslik] = useState("");
  const [siklik, setSiklik] = useState(SIKLIK_OPTIONS[0]);
  const [baslangic, setBaslangic] = useState("2026-09-23");
  const [atanan, setAtanan] = useState(ATANAN_OPTIONS[0]);
  const [aciklama, setAciklama] = useState("");

  const filtered = useMemo(() => {
    return gorevler.filter((g) => {
      if (siklikFiltre !== "Tümü" && g.siklik !== siklikFiltre) return false;
      if (query.trim() && !g.baslik.toLowerCase().includes(query.trim().toLowerCase())) return false;
      return true;
    });
  }, [gorevler, query, siklikFiltre]);

  const sil = (id: string) => {
    setGorevler((prev) => prev.filter((g) => g.id !== id));
    store?.pushToast("Tekrarlanan görev silindi.", "info");
  };

  const toggleDurum = (id: string) => {
    setGorevler((prev) =>
      prev.map((g) => (g.id === id ? { ...g, durum: g.durum === "Aktif" ? "Duraklatıldı" : "Aktif" } : g)),
    );
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!baslik.trim()) return;
    const tarih = new Date(baslangic);
    setGorevler((prev) => [
      {
        id: `gorev-${Date.now()}`,
        baslik: baslik.trim(),
        siklik,
        sonrakiCalisma: Number.isNaN(tarih.getTime()) ? "—" : tarih.toLocaleDateString("tr-TR"),
        atanan,
        durum: "Aktif",
      },
      ...prev,
    ]);
    setCreateOpen(false);
    setBaslik("");
    setAciklama("");
    store?.pushToast("Tekrarlanan görev oluşturuldu.", "success");
  };

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <Repeat size={16} />
          </div>
          <div className="flex flex-col">
            <h3 className="text-sm font-bold text-foreground">Tekrarlanan Görevler</h3>
            <p className="text-xs text-muted-text">Belirli aralıklarla otomatik olarak tekrar eden görev tanımları.</p>
          </div>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className={primaryButtonClass}>
          <Plus size={13} />
          Yeni Görev
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3 px-5">
        <div className="relative w-full max-w-[280px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Görev ara..."
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Sıklık</span>
          <select value={siklikFiltre} onChange={(e) => setSiklikFiltre(e.target.value)} className={inputClass}>
            <option>Tümü</option>
            {SIKLIK_OPTIONS.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      <YatayKaydirma>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              <th className="px-5 py-2.5">Görev</th>
              <th className="px-5 py-2.5">Sıklık</th>
              <th className="px-5 py-2.5">Sonraki Çalışma</th>
              <th className="px-5 py-2.5">Atanan</th>
              <th className="px-5 py-2.5">Durum</th>
              <th className="px-5 py-2.5 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-muted-text">
                  Kriterlere uygun tekrarlanan görev bulunamadı.
                </td>
              </tr>
            ) : (
              filtered.map((g) => (
                <tr key={g.id} className="border-t border-border">
                  <td className="px-5 py-2.5 font-medium text-foreground">{g.baslik}</td>
                  <td className="px-5 py-2.5">{g.siklik}</td>
                  <td className="px-5 py-2.5 text-muted-text">{g.sonrakiCalisma}</td>
                  <td className="px-5 py-2.5">{g.atanan}</td>
                  <td className="px-5 py-2.5">
                    <button type="button" onClick={() => toggleDurum(g.id)}>
                      <Badge tone={g.durum === "Aktif" ? "success" : "muted"}>{g.durum}</Badge>
                    </button>
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => sil(g.id)}
                      aria-label={`${g.baslik} sil`}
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

      {createOpen ? (
        <Modal title="Yeni Tekrarlanan Görev" onClose={() => setCreateOpen(false)}>
          <form onSubmit={submit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Görev Başlığı</span>
              <input value={baslik} onChange={(e) => setBaslik(e.target.value)} required className={inputClass} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Tekrar Sıklığı</span>
                <select value={siklik} onChange={(e) => setSiklik(e.target.value)} className={inputClass}>
                  {SIKLIK_OPTIONS.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Başlangıç Tarihi</span>
                <input type="date" value={baslangic} onChange={(e) => setBaslangic(e.target.value)} className={inputClass} />
              </label>
            </div>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Atanan Kişi</span>
              <select value={atanan} onChange={(e) => setAtanan(e.target.value)} className={inputClass}>
                {ATANAN_OPTIONS.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Açıklama</span>
              <textarea value={aciklama} onChange={(e) => setAciklama(e.target.value)} rows={2} className={inputClass} />
            </label>
            <button type="submit" className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]">
              <Plus size={14} />
              Görevi Kaydet
            </button>
          </form>
        </Modal>
      ) : null}
    </Card>
  );
}
