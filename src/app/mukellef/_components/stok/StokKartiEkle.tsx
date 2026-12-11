"use client";

import { useMemo, useState } from "react";
import { Barcode } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { PRODUCT_CATALOG, KDV_OPTIONS } from "@/lib/document-modules";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { KATEGORILER_STORE_KEY, buildSeedKategorilerRows } from "./Kategoriler";
import { MARKALAR_STORE_KEY, buildSeedMarkalarRows } from "./Markalar";
import { BIRIMLER_STORE_KEY, buildSeedBirimRows } from "./Birimler";
import { DEPOLAR_STOK_STORE_KEY, buildSeedDepolarRows } from "./Depolar";

export const STOK_LISTESI_STORE_KEY = "stok/stok-karti-listesi";

const KATEGORI_MAP: Record<string, string> = {
  "A4 Fotokopi Kağıdı": "Kırtasiye",
  "Ofis Sandalyesi": "Mobilya",
  "Dizüstü Bilgisayar": "Bilgisayar",
  "Yazıcı Kartuşu": "Kırtasiye",
  "Masaüstü Monitör": "Bilgisayar",
  "USB Bellek 64GB": "Bilgisayar",
  "Danışmanlık Hizmeti": "Hizmetler",
  "Nakliye Hizmeti": "Hizmetler",
};

export function buildSeedStokRows(): Record<string, string>[] {
  return PRODUCT_CATALOG.map((p, i) => {
    const satis = p.fiyat;
    const alis = Math.round(p.fiyat * 0.78);
    return {
      __rowId: `stok-seed-${i}`,
      "Stok Kodu": `STK${String(1 + i).padStart(5, "0")}`,
      "Stok Adı": p.name,
      Barkod: `869${String(1000000 + i * 137).slice(0, 10)}`,
      Kategori: KATEGORI_MAP[p.name] ?? "—",
      Marka: "—",
      Birim: p.birim,
      "KDV Oranı": "%20",
      "Alış Fiyatı": `${alis.toLocaleString("tr-TR")} ₺`,
      "Satış Fiyatı": `${satis.toLocaleString("tr-TR")} ₺`,
      "Kritik Stok": "10",
      "Stok Miktarı": String(20 + i * 5),
      Depo: "Merkez Depo",
      Durum: "Aktif",
    };
  });
}

function nowLocalInput() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function StokKartiEkle() {
  const store = useMukellefStore();

  const stokSeed = useMemo(() => buildSeedStokRows(), []);
  const stokRows = store?.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed) ?? stokSeed;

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

  const stokKodu = useMemo(() => `STK${String(1 + stokRows.length).padStart(5, "0")}`, [stokRows.length]);

  const [ad, setAd] = useState("");
  const [barkod, setBarkod] = useState("");
  const [kategori, setKategori] = useState("—");
  const [marka, setMarka] = useState("—");
  const [birim, setBirim] = useState(birimOptions[0] ?? "Adet");
  const [kdvIdx, setKdvIdx] = useState(0);
  const [alisFiyati, setAlisFiyati] = useState("0");
  const [satisFiyati, setSatisFiyati] = useState("0");
  const [kritikStok, setKritikStok] = useState("10");
  const [baslangicStok, setBaslangicStok] = useState("0");
  const [depo, setDepo] = useState(depoOptions[0] ?? "Merkez Depo");
  const [durumAktif, setDurumAktif] = useState(true);
  const [olusturmaTarihi] = useState(nowLocalInput());

  const resetForm = () => {
    setAd("");
    setBarkod("");
    setKategori("—");
    setMarka("—");
    setBirim(birimOptions[0] ?? "Adet");
    setKdvIdx(0);
    setAlisFiyati("0");
    setSatisFiyati("0");
    setKritikStok("10");
    setBaslangicStok("0");
    setDepo(depoOptions[0] ?? "Merkez Depo");
    setDurumAktif(true);
  };

  const kaydet = () => {
    if (!ad.trim()) {
      store?.pushToast("Lütfen stok adı giriniz.", "destructive");
      return;
    }
    store?.addExtraRow(
      STOK_LISTESI_STORE_KEY,
      {
        __rowId: `stok-${Date.now()}`,
        "Stok Kodu": stokKodu,
        "Stok Adı": ad.trim(),
        Barkod: barkod.trim() || "—",
        Kategori: kategori,
        Marka: marka,
        Birim: birim,
        "KDV Oranı": `%${KDV_OPTIONS[kdvIdx] ? KDV_OPTIONS[kdvIdx].rate * 100 : 20}`,
        "Alış Fiyatı": `${Number(alisFiyati || 0).toLocaleString("tr-TR")} ₺`,
        "Satış Fiyatı": `${Number(satisFiyati || 0).toLocaleString("tr-TR")} ₺`,
        "Kritik Stok": kritikStok || "0",
        "Stok Miktarı": baslangicStok || "0",
        Depo: depo,
        Durum: durumAktif ? "Aktif" : "Pasif",
      },
      stokSeed,
    );
    store?.pushToast(`${ad.trim()} stok kartı oluşturuldu.`, "success");
    resetForm();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Genel Bilgiler</h3>
          <div className="flex items-center gap-2 rounded-lg bg-muted-bg px-3 py-2 text-xs text-muted-text">
            <Barcode size={14} />
            Stok Kodu (otomatik): <span className="font-semibold text-foreground">{stokKodu}</span>
          </div>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Stok Adı
            <input value={ad} onChange={(e) => setAd(e.target.value)} placeholder="Örn. Kablosuz Klavye" className={inputClass} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Barkod
            <input value={barkod} onChange={(e) => setBarkod(e.target.value)} placeholder="Barkod numarası" className={inputClass} />
          </label>
          <div className="grid grid-cols-2 gap-3">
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
          </div>
          <div className="grid grid-cols-2 gap-3">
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
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
            <span className="text-xs font-semibold text-muted-text">Durum (Aktif)</span>
            <Toggle checked={durumAktif} onChange={() => setDurumAktif((v) => !v)} label="Durum" />
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Fiyat &amp; Stok Bilgileri</h3>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Alış Fiyatı (₺)
              <input type="number" value={alisFiyati} onChange={(e) => setAlisFiyati(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Satış Fiyatı (₺)
              <input type="number" value={satisFiyati} onChange={(e) => setSatisFiyati(e.target.value)} className={inputClass} />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Başlangıç Stok Miktarı
              <input type="number" value={baslangicStok} onChange={(e) => setBaslangicStok(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Kritik Stok Miktarı
              <input type="number" value={kritikStok} onChange={(e) => setKritikStok(e.target.value)} className={inputClass} />
            </label>
          </div>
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
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Oluşturma Tarihi
            <input type="datetime-local" value={olusturmaTarihi} readOnly className={`${inputClass} bg-muted-bg`} />
          </label>

          <div className="mt-2 flex justify-end gap-2">
            <button type="button" onClick={resetForm} className={secondaryButtonClass}>
              Temizle
            </button>
            <button type="button" onClick={kaydet} className={primaryButtonClass}>
              Stok Kartı Oluştur
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
