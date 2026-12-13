"use client";

import { Info } from "lucide-react";
import { StatTile } from "@/components/ui/Charts";
import { genericModuleRowsDemo } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";
import { ReportTable } from "./reportUtils";
import { StoktakiUrunlerRaporuGercek } from "./GercekRaporlar";

const COLUMNS = [
  { key: "Ürün Kodu", label: "Ürün Kodu" },
  { key: "Ürün Adı", label: "Ürün Adı" },
  { key: "Depo", label: "Depo" },
  { key: "Stok", label: "Stok" },
  { key: "Birim Maliyet", label: "Birim Maliyet" },
  { key: "Toplam Değer", label: "Toplam Değer" },
];

function StoktakiUrunlerRaporuDemo() {
  const demo = useDemoIcerik();
  const rows = genericModuleRowsDemo(demo, "rapor-stok-urunler", ["Ürün Kodu", "Ürün Adı", "Stok"], 30).map((r, i) => {
    const birimMaliyet = 45 + (i % 12) * 37;
    const stok = Number(r.Stok);
    return {
      "Ürün Kodu": r["Ürün Kodu"],
      "Ürün Adı": r["Ürün Adı"],
      Depo: ["Merkez Depo", "Şube Depo"][i % 2],
      Stok: r.Stok,
      "Birim Maliyet": `₺${birimMaliyet.toLocaleString("tr-TR")}`,
      "Toplam Değer": `₺${(birimMaliyet * stok).toLocaleString("tr-TR")}`,
    };
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-2 rounded-lg bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-medium text-primary">
        <Info size={14} className="mt-0.5 shrink-0" />
        Bu rapor, envanterinizdeki tüm ürünlerin güncel stok miktarını ve maliyet değerini gösterir. Veriler mock stok hareketlerinden hesaplanmıştır.
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatTile label="Toplam Ürün Çeşidi" value="30" />
        <StatTile label="Toplam Stok Adedi" value="6.410" />
        <StatTile label="Toplam Envanter Değeri" value="₺1.048.230,00" tone="primary" />
        <StatTile label="Kritik Stok Altında" value="4 ürün" tone="destructive" />
        <StatTile label="Stok Dışı Kalan" value="0 ürün" tone="success" />
      </div>
      <div className="rounded-2xl border border-border bg-card p-5">
        <h3 className="mb-3 text-sm font-bold text-foreground">Envanter</h3>
        <ReportTable columns={COLUMNS} rows={rows} fileBaseName="stoktaki-urunler-raporu" />
      </div>
    </div>
  );
}

/** Yönetici önizlemesinde örnek rapor, gerçek hesaplarda yalnızca girilen kayıtlardan hesaplanan rapor. */
export function StoktakiUrunlerRaporu() {
  const demo = useDemoIcerik();
  return demo ? <StoktakiUrunlerRaporuDemo /> : <StoktakiUrunlerRaporuGercek />;
}
