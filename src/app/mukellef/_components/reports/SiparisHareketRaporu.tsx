"use client";

import { genericModuleRowsDemo } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";
import { ReportTable } from "./reportUtils";
import { SiparisHareketRaporuGercek } from "./GercekRaporlar";

const COLUMNS = [
  { key: "Sipariş No", label: "Sipariş No" },
  { key: "Müşteri", label: "Müşteri" },
  { key: "Tarih", label: "Tarih" },
  { key: "Kalem Adedi", label: "Kalem Adedi" },
  { key: "Tutar", label: "Tutar" },
  { key: "Durum", label: "Durum" },
];

function SiparisHareketRaporuDemo() {
  const demo = useDemoIcerik();
  const rows = genericModuleRowsDemo(demo, "rapor-siparis-hareket", ["Sipariş No", "Müşteri", "Tarih", "Tutar", "Durum"], 26).map(
    (r, i) => ({
      ...r,
      "Kalem Adedi": String(1 + (i % 6)),
    }),
  );

  return <ReportTable columns={COLUMNS} rows={rows} fileBaseName="siparis-hareket-raporu" />;
}

/** Yönetici önizlemesinde örnek rapor, gerçek hesaplarda yalnızca girilen kayıtlardan hesaplanan rapor. */
export function SiparisHareketRaporu() {
  const demo = useDemoIcerik();
  return demo ? <SiparisHareketRaporuDemo /> : <SiparisHareketRaporuGercek />;
}
