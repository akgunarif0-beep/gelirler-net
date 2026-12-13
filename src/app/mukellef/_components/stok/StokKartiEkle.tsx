"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { PRODUCT_CATALOG } from "@/lib/document-modules";
import { UrunKartiFormu } from "./UrunKartiFormu";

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

/** Stok > Stok Kartı Ekle — Ürün/Hizmet ekranındakiyle aynı kart formu. */
export function StokKartiEkle() {
  const [anahtar, setAnahtar] = useState(0);
  return (
    <Card className="mx-auto flex w-full max-w-3xl flex-col gap-3">
      <div>
        <h3 className="text-sm font-bold text-foreground">Yeni Ürün / Hizmet Kartı</h3>
        <p className="text-xs text-muted-text">
          Alış ve satış fiyatları, KDV oranları, ek maliyetler, kâr hesabı ve stok takibi tek ekranda.
        </p>
      </div>
      <UrunKartiFormu key={anahtar} onKaydedildi={() => setAnahtar((a) => a + 1)} />
    </Card>
  );
}
