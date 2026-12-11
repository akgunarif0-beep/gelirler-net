"use client";

import { useMemo, useState } from "react";
import { Save } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { KDV_OPTIONS } from "@/lib/document-modules";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "./StokKartiEkle";
import { KATEGORILER_STORE_KEY, buildSeedKategorilerRows } from "./Kategoriler";
import { MARKALAR_STORE_KEY, buildSeedMarkalarRows } from "./Markalar";
import { BIRIMLER_STORE_KEY, buildSeedBirimRows } from "./Birimler";
import { DEPOLAR_STOK_STORE_KEY, buildSeedDepolarRows } from "./Depolar";

function parseTutar(deger: string) {
  const temiz = (deger ?? "").replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(temiz);
  return Number.isFinite(n) ? n : 0;
}

function kdvIndexFromLabel(label: string) {
  const idx = KDV_OPTIONS.findIndex((k) => `%${k.rate * 100}` === label);
  return idx >= 0 ? idx : 3;
}

/** Stok > Stok Kartı Listesi > "Düzenle" modalı. StokKartiEkle.tsx ile aynı
 * alan setini kullanır, ancak mevcut bir kartın tüm alanlarını günceller
 * (store.updateExtraRow ile) — yeni kart oluşturmaz. */
export function StokKartiDuzenleModal({
  row,
  onClose,
}: {
  row: Record<string, string>;
  onClose: () => void;
}) {
  const store = useMukellefStore();
  const stokSeed = useMemo(() => buildSeedStokRows(), []);

  const katSeed = useMemo(() => buildSeedKategorilerRows(), []);
  const kategoriOptions = useMemo(() => {
    const rows = store?.getExtraRows(KATEGORILER_STORE_KEY, katSeed) ?? katSeed;
    return ["—", ...rows.map((r) => r["Kategori Adı"])];
  }, [store, katSeed]);

  const markaSeed = useMemo(() => buildSeedMarkalarRows(), []);
  const markaOptions = useMemo(() => {
    const rows = store?.getExtraRows(MARKALAR_STORE_KEY, markaSeed) ?? markaSeed;
    return ["—", ...rows.map((r) => r["Marka Adı"])];
  }, [store, markaSeed]);

  const birimSeed = useMemo(() => buildSeedBirimRows(), []);
  const birimOptions = useMemo(() => {
    const rows = store?.getExtraRows(BIRIMLER_STORE_KEY, birimSeed) ?? birimSeed;
    return rows.map((r) => r["Birim Adı"]);
  }, [store, birimSeed]);

  const depoSeed = useMemo(() => buildSeedDepolarRows(), []);
  const depoOptions = useMemo(() => {
    const rows = store?.getExtraRows(DEPOLAR_STOK_STORE_KEY, depoSeed) ?? depoSeed;
    return rows.map((r) => r["Depo Adı"]);
  }, [store, depoSeed]);

  const [ad, setAd] = useState(row["Stok Adı"] ?? "");
  const [barkod, setBarkod] = useState(row["Barkod"] ?? "");
  const [kategori, setKategori] = useState(row["Kategori"] || "—");
  const [marka, setMarka] = useState(row["Marka"] || "—");
  const [birim, setBirim] = useState(row["Birim"] || birimOptions[0] || "Adet");
  const [kdvIdx, setKdvIdx] = useState(kdvIndexFromLabel(row["KDV Oranı"] ?? ""));
  const [alisFiyati, setAlisFiyati] = useState(String(parseTutar(row["Alış Fiyatı"] ?? "0")));
  const [satisFiyati, setSatisFiyati] = useState(String(parseTutar(row["Satış Fiyatı"] ?? "0")));
  const [kritikStok, setKritikStok] = useState(row["Kritik Stok"] ?? "10");
  const [stokMiktari, setStokMiktari] = useState(row["Stok Miktarı"] ?? "0");
  const [depo, setDepo] = useState(row["Depo"] || depoOptions[0] || "Merkez Depo");
  const [durumAktif, setDurumAktif] = useState((row["Durum"] ?? "Aktif") === "Aktif");

  const kaydet = () => {
    if (!ad.trim()) {
      store?.pushToast("Lütfen stok adı giriniz.", "destructive");
      return;
    }
    store?.updateExtraRow(
      STOK_LISTESI_STORE_KEY,
      row.__rowId!,
      {
        "Stok Adı": ad.trim(),
        Barkod: barkod.trim() || "—",
        Kategori: kategori,
        Marka: marka,
        Birim: birim,
        "KDV Oranı": `%${KDV_OPTIONS[kdvIdx] ? KDV_OPTIONS[kdvIdx].rate * 100 : 20}`,
        "Alış Fiyatı": `${Number(alisFiyati || 0).toLocaleString("tr-TR")} ₺`,
        "Satış Fiyatı": `${Number(satisFiyati || 0).toLocaleString("tr-TR")} ₺`,
        "Kritik Stok": kritikStok || "0",
        "Stok Miktarı": stokMiktari || "0",
        Depo: depo,
        Durum: durumAktif ? "Aktif" : "Pasif",
      },
      stokSeed,
    );
    store?.pushToast(`"${ad.trim()}" stok kartı güncellendi.`, "success");
    onClose();
  };

  return (
    <Modal title={`Stok Kartını Düzenle — ${row["Stok Adı"]}`} onClose={onClose} maxWidth="max-w-2xl">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Stok Adı
            <input value={ad} onChange={(e) => setAd(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Barkod
            <input value={barkod} onChange={(e) => setBarkod(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Kategori
            <select value={kategori} onChange={(e) => setKategori(e.target.value)} className={inputClass}>
              {kategoriOptions.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Marka
            <select value={marka} onChange={(e) => setMarka(e.target.value)} className={inputClass}>
              {markaOptions.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Birim
            <select value={birim} onChange={(e) => setBirim(e.target.value)} className={inputClass}>
              {birimOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            KDV Oranı
            <select value={kdvIdx} onChange={(e) => setKdvIdx(Number(e.target.value))} className={inputClass}>
              {KDV_OPTIONS.map((k, i) => (
                <option key={k.label} value={i}>
                  {k.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Alış Fiyatı (₺)
            <input type="number" value={alisFiyati} onChange={(e) => setAlisFiyati(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Satış Fiyatı (₺)
            <input type="number" value={satisFiyati} onChange={(e) => setSatisFiyati(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Stok Miktarı
            <input type="number" value={stokMiktari} onChange={(e) => setStokMiktari(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Kritik Stok Miktarı
            <input type="number" value={kritikStok} onChange={(e) => setKritikStok(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Depo
            <select value={depo} onChange={(e) => setDepo(e.target.value)} className={inputClass}>
              {depoOptions.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
            <span className="text-xs font-semibold text-muted-text">Durum (Aktif)</span>
            <Toggle checked={durumAktif} onChange={() => setDurumAktif((v) => !v)} label="Durum" />
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-3.5">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Vazgeç
          </button>
          <button type="button" onClick={kaydet} className={primaryButtonClass}>
            <Save size={13} />
            Kaydet
          </button>
        </div>
      </div>
    </Modal>
  );
}
