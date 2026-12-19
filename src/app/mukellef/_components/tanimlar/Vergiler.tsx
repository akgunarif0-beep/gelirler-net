"use client";

import { useState } from "react";
import { Percent, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { GIB_VERGI_KODLARI, inputClass, primaryButtonClass, secondaryButtonClass } from "./shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

function formatOran(oran: number) {
  return `%${oran.toLocaleString("tr-TR", { maximumFractionDigits: 3 })}`;
}

export function Vergiler() {
  const store = useMukellefStore();
  const vergiler = store?.vergiTanimlari ?? [];
  const [formOpen, setFormOpen] = useState(false);
  // GİB Vergi Kodu seçimi index ile tutuluyor: Konaklama Vergisi gibi bazı
  // vergiler aynı GİB kodunu (9944) farklı oranlarla (%0 Diplomatik İstisna,
  // %1, %2) birden fazla kez listeler, bu yüzden kod tek başına benzersiz
  // bir seçim anahtarı değildir.
  const [gibIndex, setGibIndex] = useState(0);
  const [ad, setAd] = useState("");
  const [oran, setOran] = useState(String(GIB_VERGI_KODLARI[0].oran));
  const [aktif, setAktif] = useState(true);

  const selectGibKod = (idxRaw: string) => {
    const idx = Number(idxRaw);
    setGibIndex(idx);
    const found = GIB_VERGI_KODLARI[idx];
    if (found) {
      setAd((prev) => (prev.trim() === "" || GIB_VERGI_KODLARI.some((g) => g.ad === prev) ? found.ad : prev));
      setOran(String(found.oran));
    }
  };

  const toggleAktif = (id: string) => {
    const current = vergiler.find((v) => v.id === id);
    if (current) store?.updateVergiTanimi(id, { aktif: !current.aktif });
  };

  const sil = (id: string) => store?.deleteVergiTanimi(id);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(oran);
    if (!ad.trim() || Number.isNaN(n) || n < 0) {
      store?.pushToast("Lütfen geçerli bir vergi adı ve oran girin.", "destructive");
      return;
    }
    store?.addVergiTanimi({
      id: `vergi-${Date.now()}`,
      ad: ad.trim(),
      kod: GIB_VERGI_KODLARI[gibIndex]?.kod ?? GIB_VERGI_KODLARI[0].kod,
      oran: n,
      aktif,
    });
    setFormOpen(false);
    setAd("");
    setOran(String(GIB_VERGI_KODLARI[0].oran));
    setGibIndex(0);
    setAktif(true);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3 p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
              <Percent size={16} />
            </div>
            <div className="flex flex-col">
              <h3 className="text-sm font-bold text-foreground">Vergiler</h3>
              <p className="text-xs text-muted-text">
                Faturalarınızda kullanılacak vergi oranları ve GİB kodları. Burada aktif olan vergiler, fatura satırlarında KDV&apos;nin
                yanındaki &quot;Özel Vergi&quot; listesinde otomatik olarak görünür.
              </p>
            </div>
          </div>
          <button type="button" onClick={() => setFormOpen((v) => !v)} className={primaryButtonClass}>
            <Plus size={13} />
            Yeni Vergi Ekle
          </button>
        </div>

        <YatayKaydirma>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="px-5 py-2.5">Vergi Adı</th>
                <th className="px-5 py-2.5">GİB Vergi Kodu</th>
                <th className="px-5 py-2.5">Oran</th>
                <th className="px-5 py-2.5">Aktif</th>
                <th className="px-5 py-2.5 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody>
              {vergiler.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-muted-text">
                    Tanımlı vergi yok.
                  </td>
                </tr>
              ) : (
                vergiler.map((v) => (
                  <tr key={v.id} className="border-t border-border">
                    <td className="px-5 py-2.5 font-medium text-foreground">{v.ad}</td>
                    <td className="px-5 py-2.5 text-muted-text">{v.kod}</td>
                    <td className="px-5 py-2.5 text-foreground">{formatOran(v.oran)}</td>
                    <td className="px-5 py-2.5">
                      <Toggle checked={v.aktif} onChange={() => toggleAktif(v.id)} label={`${v.ad} aktif/pasif`} />
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => sil(v.id)}
                        aria-label={`${v.ad} sil`}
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
          <h3 className="text-sm font-bold text-foreground">Yeni Vergi Ekle</h3>
          <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">GİB Vergi Kodu</span>
              <select value={gibIndex} onChange={(e) => selectGibKod(e.target.value)} className={inputClass}>
                {GIB_VERGI_KODLARI.map((g, idx) => (
                  <option key={`${g.kod}-${idx}`} value={idx}>
                    {g.kod} — {g.ad}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Vergi Adı</span>
              <input value={ad} onChange={(e) => setAd(e.target.value)} required className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Oran (%)</span>
              <input type="number" min={0} step={0.01} value={oran} onChange={(e) => setOran(e.target.value)} required className={inputClass} />
            </label>
            <label className="flex items-center gap-2.5 pt-6 text-sm">
              <Toggle checked={aktif} onChange={() => setAktif((v) => !v)} label="Yeni vergi aktif" />
              <span className="font-medium text-foreground">Aktif</span>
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
