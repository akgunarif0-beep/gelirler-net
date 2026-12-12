"use client";

import { genericModuleRowsDemo } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";
import { ReportTable } from "./reportUtils";

const COLUMNS = [
  { key: "Tarih", label: "Tarih" },
  { key: "Ürün Adı", label: "Ürün Adı" },
  { key: "Hareket Tipi", label: "Hareket Tipi" },
  { key: "Miktar", label: "Miktar" },
  { key: "Depo", label: "Depo" },
  { key: "Belge No", label: "Belge No" },
];

export function StokHareketRaporu() {
  const demo = useDemoIcerik();
  const rows = genericModuleRowsDemo(demo, "rapor-stok-hareket", ["Tarih", "Ürün Adı", "Miktar", "Belge No"], 36).map((r, i) => ({
    ...r,
    "Hareket Tipi": ["Giriş", "Çıkış", "Transfer", "Sayım Düzeltmesi"][i % 4],
    Depo: ["Merkez Depo", "Şube Depo"][i % 2],
  }));

  return <ReportTable columns={COLUMNS} rows={rows} fileBaseName="stok-hareket-raporu" />;
}
