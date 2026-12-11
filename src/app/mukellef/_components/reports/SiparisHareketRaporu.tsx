"use client";

import { genericModuleRows } from "@/lib/mock-data";
import { ReportTable } from "./reportUtils";

const COLUMNS = [
  { key: "Sipariş No", label: "Sipariş No" },
  { key: "Müşteri", label: "Müşteri" },
  { key: "Tarih", label: "Tarih" },
  { key: "Kalem Adedi", label: "Kalem Adedi" },
  { key: "Tutar", label: "Tutar" },
  { key: "Durum", label: "Durum" },
];

export function SiparisHareketRaporu() {
  const rows = genericModuleRows("rapor-siparis-hareket", ["Sipariş No", "Müşteri", "Tarih", "Tutar", "Durum"], 26).map(
    (r, i) => ({
      ...r,
      "Kalem Adedi": String(1 + (i % 6)),
    }),
  );

  return <ReportTable columns={COLUMNS} rows={rows} fileBaseName="siparis-hareket-raporu" />;
}
