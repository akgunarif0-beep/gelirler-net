"use client";

import { DonutChart, StatTile } from "@/components/ui/Charts";
import { genericModuleRowsDemo } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";
import { ReportTable } from "./reportUtils";
import { SatisRaporuGercek } from "./GercekRaporlar";

const COLUMNS = [
  { key: "Fatura No", label: "Fatura No" },
  { key: "Müşteri", label: "Müşteri" },
  { key: "Tarih", label: "Tarih" },
  { key: "Kategori", label: "Kategori" },
  { key: "Tutar", label: "Tutar" },
  { key: "Durum", label: "Durum" },
];

const KATEGORI_DATA = [
  { label: "Hizmet Satışları", value: 42, color: "#1E40AF" },
  { label: "Ürün Satışları", value: 35, color: "#3B82F6" },
  { label: "Danışmanlık", value: 14, color: "#059669" },
  { label: "Diğer", value: 9, color: "#B45309" },
];

const ETIKET_DATA = [
  { label: "Yurt İçi", value: 68, color: "#1E40AF" },
  { label: "Yurt Dışı", value: 18, color: "#7C3AED" },
  { label: "İade Riski", value: 8, color: "#DC2626" },
  { label: "VIP Müşteri", value: 6, color: "#059669" },
];

const MUSTERI_DATA = [
  { label: "Kurumsal Müşteri", value: 54, color: "#1E40AF" },
  { label: "Bireysel Müşteri", value: 31, color: "#3B82F6" },
  { label: "Yeni Müşteri", value: 15, color: "#B45309" },
];

const KATEGORI_ROTATION = ["Hizmet Satışları", "Ürün Satışları", "Danışmanlık", "Diğer"];

function SatisRaporuDemo() {
  const demo = useDemoIcerik();
  const rows = genericModuleRowsDemo(demo, "rapor-satis", ["Fatura No", "Müşteri", "Tarih", "Tutar", "Durum"], 28).map((r, i) => ({
    ...r,
    Kategori: KATEGORI_ROTATION[i % KATEGORI_ROTATION.length],
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <StatTile label="Toplam Satış" value="₺1.284.600,00" tone="primary" />
        <StatTile label="Fatura Adedi" value="284" sub="Bu ay" />
        <StatTile label="Ortalama Fatura Tutarı" value="₺4.523,00" />
        <StatTile label="İade Oranı" value="%2,4" tone="destructive" />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
        <h3 className="text-sm font-bold text-foreground">Satışların Dağılımı</h3>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <DonutChart title="Fatura Kategorisi Bazında" data={KATEGORI_DATA} />
          <DonutChart title="Fatura Etiketi Bazında" data={ETIKET_DATA} />
          <DonutChart title="Müşteri Kategorisi/Etiketi Bazında" data={MUSTERI_DATA} />
        </div>
      </div>

      <ReportTable columns={COLUMNS} rows={rows} fileBaseName="satis-raporu" />
    </div>
  );
}

/** Yönetici önizlemesinde örnek rapor, gerçek hesaplarda yalnızca girilen kayıtlardan hesaplanan rapor. */
export function SatisRaporu() {
  const demo = useDemoIcerik();
  return demo ? <SatisRaporuDemo /> : <SatisRaporuGercek />;
}
