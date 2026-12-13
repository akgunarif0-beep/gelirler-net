"use client";

import { useState } from "react";
import { Check, CircleCheck, CircleX, Package, Wallet, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { BIRIM_OPTIONS } from "@/lib/document-modules";
import { GIDER_LISTESI_STORE_KEY, SEED_GIDERLER } from "../gider/GiderEkle";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "../stok/StokKartiEkle";

/** Gelen e-Faturalar > kayıt detayında (bkz. DocumentListPage.tsx'in
 * `incomingInvoiceWorkflow` dalı) gösterilen "Kabul Et / Reddet" iş akışı.
 *
 * "Kabul Et" seçildiğinde kullanıcıya faturanın Gider olarak mı yoksa
 * Mal/Ürün olarak mı işleneceği sorulur:
 *  - Gider: doğrudan Gider Listesi'ne (bkz. GiderEkle.tsx) yeni bir satır
 *    eklenir — tutar, tarih ve cari faturadan alınır.
 *  - Mal/Ürün: bu demo ortamında gelen e-Fatura satırları (buildDocRows)
 *    kalem bazlı (ürün/miktar) veri İÇERMEZ — yalnızca fatura toplamı
 *    vardır. Bu yüzden kullanıcıdan ürün adı/miktar/birim/fiyat bilgisini
 *    onaylaması istenir (tutar faturadan ön-doldurulur). Girilen ürün adı
 *    Stok Kartı Listesi'nde (STOK_LISTESI_STORE_KEY) aranır: eşleşen bir
 *    kart varsa miktarı artırılır, yoksa yeni bir stok kartı oluşturulur.
 *
 * Her iki durumda da fatura satırına (`documentRows`) kalıcı olmayan bir
 * `kabulDurumu` alanı yazılır (config.listColumns'da YOK, dolayısıyla tabloda
 * sütun olarak görünmez — yalnızca bu panel ve kayıt detay modalı okur).
 */

function paraToSayi(deger: string): number {
  const temiz = (deger ?? "").replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(temiz);
  return Number.isFinite(n) ? n : 0;
}

function bugunTr() {
  return new Date().toLocaleDateString("tr-TR");
}

type Asama = "durum" | "secim" | "mal-urun-form";

export function GelenFaturaKabulPaneli({
  row,
  onRowPatched,
}: {
  row: Record<string, string>;
  onRowPatched: (patch: Record<string, string>) => void;
}) {
  const store = useMukellefStore();
  const kabulDurumu = row.kabulDurumu ?? "Bekliyor";

  const [asama, setAsama] = useState<Asama>("durum");

  const stokSeed = buildSeedStokRows();

  const [urunAdi, setUrunAdi] = useState("");
  const [miktar, setMiktar] = useState("1");
  const [birim, setBirim] = useState(BIRIM_OPTIONS[0]);
  const [birimFiyat, setBirimFiyat] = useState(String(paraToSayi(row.odenecekTutar ?? "0")));

  const reddet = () => {
    onRowPatched({ kabulDurumu: "Reddedildi" });
    store?.pushToast(`"${row.faturaNo}" numaralı fatura reddedildi.`, "destructive");
  };

  const giderOlarakIsle = () => {
    const tutar = paraToSayi(row.odenecekTutar ?? "0");
    store?.addExtraRow(
      GIDER_LISTESI_STORE_KEY,
      {
        __rowId: `gider-${Date.now()}`,
        Tarih: row.tarih || bugunTr(),
        "Fiş No": row.faturaNo || "—",
        Cari: row.musteri || "—",
        Açıklama: `${row.faturaNo} numaralı gelen e-fatura — gider olarak içeri alındı`,
        Ödeme: "Ödenecek",
        Tutar: `${tutar.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺`,
        Bakiye: `${tutar.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺`,
        "Ödeme Tarihi": bugunTr(),
        // Kategori Gider Listesi'nden atanır; KDV, Gelir-Gider raporunda giderden ayrılır.
        Kategori: "—",
        "KDV Tutarı": row.kdvTutari && row.kdvTutari !== "—" ? row.kdvTutari : "—",
      },
      SEED_GIDERLER,
    );
    onRowPatched({ kabulDurumu: "Kabul Edildi (Gider)" });
    store?.pushToast(
      `"${row.faturaNo}" numaralı fatura kabul edildi ve Gider Listesi'ne işlendi.`,
      "success",
    );
    setAsama("durum");
  };

  const malUrunKaydet = () => {
    if (!urunAdi.trim()) {
      store?.pushToast("Lütfen ürün/hizmet adını girin.", "destructive");
      return;
    }
    const miktarSayi = Number(miktar) || 0;
    if (miktarSayi <= 0) {
      store?.pushToast("Lütfen geçerli bir miktar girin.", "destructive");
      return;
    }
    const fiyatSayi = Number(birimFiyat) || 0;

    const mevcutStok = store?.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed) ?? stokSeed;
    const eslesen = mevcutStok.find(
      (s) => (s["Stok Adı"] ?? "").trim().toLowerCase() === urunAdi.trim().toLowerCase(),
    );

    if (eslesen) {
      const oncekiMiktar = Number(eslesen["Stok Miktarı"]) || 0;
      store?.updateExtraRow(
        STOK_LISTESI_STORE_KEY,
        eslesen.__rowId!,
        { "Stok Miktarı": String(oncekiMiktar + miktarSayi) },
        stokSeed,
      );
      store?.pushToast(
        `"${urunAdi.trim()}" stoğu zaten kayıtlıydı — miktarı ${oncekiMiktar} → ${oncekiMiktar + miktarSayi} olarak güncellendi.`,
        "success",
      );
    } else {
      const stokKodu = `STK${String(1 + mevcutStok.length).padStart(5, "0")}`;
      store?.addExtraRow(
        STOK_LISTESI_STORE_KEY,
        {
          __rowId: `stok-${Date.now()}`,
          "Stok Kodu": stokKodu,
          "Stok Adı": urunAdi.trim(),
          Barkod: "—",
          Kategori: "—",
          Marka: "—",
          Birim: birim,
          "KDV Oranı": "%20",
          "Alış Fiyatı": `${fiyatSayi.toLocaleString("tr-TR")} ₺`,
          "Satış Fiyatı": `${fiyatSayi.toLocaleString("tr-TR")} ₺`,
          "Kritik Stok": "10",
          "Stok Miktarı": String(miktarSayi),
          Depo: "Merkez Depo",
          Durum: "Aktif",
        },
        stokSeed,
      );
      store?.pushToast(`"${urunAdi.trim()}" için yeni bir stok kartı oluşturuldu (${miktarSayi} ${birim}).`, "success");
    }

    onRowPatched({ kabulDurumu: "Kabul Edildi (Mal/Ürün)" });
    setAsama("durum");
  };

  if (kabulDurumu === "Kabul Edildi (Gider)" || kabulDurumu === "Kabul Edildi (Mal/Ürün)") {
    return (
      <Card className="flex items-center gap-2.5 border-success/30 bg-[#ECFDF5] text-success">
        <CircleCheck size={16} className="shrink-0" />
        <span className="text-xs font-semibold">
          Bu fatura kabul edildi —{" "}
          {kabulDurumu === "Kabul Edildi (Gider)" ? "Gider Listesi'ne işlendi." : "Mal/Ürün olarak stoğa işlendi."}
        </span>
      </Card>
    );
  }

  if (kabulDurumu === "Reddedildi") {
    return (
      <Card className="flex items-center gap-2.5 border-destructive-text/30 bg-destructive-bg text-destructive-text">
        <CircleX size={16} className="shrink-0" />
        <span className="text-xs font-semibold">Bu fatura reddedildi.</span>
      </Card>
    );
  }

  if (asama === "secim") {
    return (
      <Card className="flex flex-col gap-3">
        <div>
          <h3 className="text-sm font-bold text-foreground">Bu fatura nasıl içeri alınsın?</h3>
          <p className="text-xs text-muted-text">
            Bu demo ortamında gerçek bir muhasebe kaydı OLUŞTURULMAZ — seçiminize göre Gider Listesi&apos;ne veya
            Stok Kartı Listesi&apos;ne (mock/demo) bir satır eklenir.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={giderOlarakIsle}
            className="flex flex-col items-start gap-1.5 rounded-xl border border-border bg-card px-3.5 py-3 text-left transition-colors hover:border-primary"
          >
            <span className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <Wallet size={14} className="text-primary" />
              Gider Olarak İşle
            </span>
            <span className="text-[11px] text-muted-text">Gider Listesi&apos;ne, faturadaki tutarla yeni bir gider kaydı ekler.</span>
          </button>
          <button
            type="button"
            onClick={() => setAsama("mal-urun-form")}
            className="flex flex-col items-start gap-1.5 rounded-xl border border-border bg-card px-3.5 py-3 text-left transition-colors hover:border-primary"
          >
            <span className="flex items-center gap-1.5 text-sm font-bold text-foreground">
              <Package size={14} className="text-primary" />
              Mal/Ürün Olarak İşle
            </span>
            <span className="text-[11px] text-muted-text">Aynı üründen varsa stoğuna ekler, yoksa yeni stok kartı oluşturur.</span>
          </button>
        </div>
        <button
          type="button"
          onClick={() => setAsama("durum")}
          className="flex w-fit items-center gap-1 text-xs font-semibold text-muted-text hover:text-foreground"
        >
          Vazgeç
        </button>
      </Card>
    );
  }

  if (asama === "mal-urun-form") {
    return (
      <Card className="flex flex-col gap-3">
        <div>
          <h3 className="text-sm font-bold text-foreground">Mal/Ürün Bilgileri</h3>
          <p className="text-xs text-muted-text">
            Bu demo ortamındaki gelen e-Faturalar kalem (ürün/miktar) bilgisi içermez — lütfen bu faturaya karşılık
            gelen ürün/hizmeti onaylayın. Aynı isimde bir stok kartı varsa miktarı artırılır.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text sm:col-span-2">
            Ürün/Hizmet Adı
            <input
              value={urunAdi}
              onChange={(e) => setUrunAdi(e.target.value)}
              placeholder="Örn. A4 Fotokopi Kağıdı"
              autoFocus
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Miktar
            <input
              type="number"
              min={1}
              value={miktar}
              onChange={(e) => setMiktar(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
            Birim
            <select value={birim} onChange={(e) => setBirim(e.target.value)} className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary">
              {BIRIM_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text sm:col-span-2">
            Birim Fiyat (₺) — faturadan ön dolduruldu
            <input
              type="number"
              min={0}
              value={birimFiyat}
              onChange={(e) => setBirimFiyat(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setAsama("secim")}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted-bg"
          >
            <X size={13} />
            Geri
          </button>
          <button
            type="button"
            onClick={malUrunKaydet}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            <Check size={13} />
            Kaydet
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-3">
      <h3 className="text-sm font-bold text-foreground">Fatura Durumu</h3>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setAsama("secim")}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-success px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
        >
          <Check size={14} />
          Kabul Et
        </button>
        <button
          type="button"
          onClick={reddet}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-destructive px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C]"
        >
          <X size={14} />
          Reddet
        </button>
      </div>
    </Card>
  );
}
