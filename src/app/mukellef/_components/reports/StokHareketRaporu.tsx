"use client";

import { genericModuleRowsDemo } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";
import { ReportTable } from "./reportUtils";
import { StokHareketRaporuGercek } from "./GercekRaporlar";

const COLUMNS = [
  { key: "Tarih", label: "Tarih" },
  { key: "Ürün Adı", label: "Ürün Adı" },
  { key: "Hareket Tipi", label: "Hareket Tipi" },
  { key: "Miktar", label: "Miktar" },
  { key: "Depo", label: "Depo" },
  { key: "Belge No", label: "Belge No" },
];

function StokHareketRaporuDemo() {
  const demo = useDemoIcerik();
  const rows = genericModuleRowsDemo(demo, "rapor-stok-hareket", ["Tarih", "Ürün Adı", "Miktar", "Belge No"], 36).map((r, i) => ({
    ...r,
    "Hareket Tipi": ["Giriş", "Çıkış", "Transfer", "Sayım Düzeltmesi"][i % 4],
    Depo: ["Merkez Depo", "Şube Depo"][i % 2],
  }));

  return <ReportTable columns={COLUMNS} rows={rows} fileBaseName="stok-hareket-raporu" />;
}

/** Yönetici önizlemesinde örnek rapor, gerçek hesaplarda yalnızca girilen kayıtlardan hesaplanan rapor. */
export function StokHareketRaporu() {
  const demo = useDemoIcerik();
  return demo ? <StokHareketRaporuDemo /> : <StokHareketRaporuGercek />;
}
