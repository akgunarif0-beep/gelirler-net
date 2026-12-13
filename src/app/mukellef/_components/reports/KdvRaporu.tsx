"use client";

import { useState } from "react";
import { genericModuleRowsDemo } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";
import { ReportTable } from "./reportUtils";
import { KdvRaporuGercek } from "./GercekRaporlar";

const COLUMNS = [
  { key: "Dönem", label: "Dönem" },
  { key: "Belge Türü", label: "Belge Türü" },
  { key: "Matrah", label: "Matrah" },
  { key: "KDV Oranı", label: "KDV Oranı" },
  { key: "Hesaplanan KDV", label: "Hesaplanan KDV" },
  { key: "İndirilecek KDV", label: "İndirilecek KDV" },
];

function KdvRaporuDemo() {
  const demo = useDemoIcerik();
  const [showAll, setShowAll] = useState(false);
  const all = genericModuleRowsDemo(demo, "rapor-kdv", ["Dönem", "Matrah"], 24).map((r, i) => {
    const matrah = Number(r.Matrah.replace(/[^\d]/g, "")) || 10000 + i * 500;
    const oran = [0.2, 0.1, 0.01][i % 3];
    const kdv = Math.round(matrah * oran);
    return {
      Dönem: `2026-${String(1 + (i % 9)).padStart(2, "0")}`,
      "Belge Türü": i % 2 === 0 ? "Satış Faturası" : "Alış Faturası",
      Matrah: `₺${matrah.toLocaleString("tr-TR")}`,
      "KDV Oranı": `%${Math.round(oran * 100)}`,
      "Hesaplanan KDV": i % 2 === 0 ? `₺${kdv.toLocaleString("tr-TR")}` : "—",
      "İndirilecek KDV": i % 2 !== 0 ? `₺${kdv.toLocaleString("tr-TR")}` : "—",
    };
  });
  const rows = showAll ? all : all.slice(0, 8);

  return (
    <div className="flex flex-col gap-3">
      <ReportTable columns={COLUMNS} rows={rows} fileBaseName="kdv-raporu" pageSize={showAll ? 25 : 8} />
      {!showAll ? (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="w-fit rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
        >
          Tümünü Göster
        </button>
      ) : null}
    </div>
  );
}

/** Yönetici önizlemesinde örnek rapor, gerçek hesaplarda yalnızca girilen kayıtlardan hesaplanan rapor. */
export function KdvRaporu() {
  const demo = useDemoIcerik();
  return demo ? <KdvRaporuDemo /> : <KdvRaporuGercek />;
}
