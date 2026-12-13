"use client";

import { StatTile } from "@/components/ui/Charts";
import { genericModuleRowsDemo } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";
import { ReportTable } from "./reportUtils";
import { KasaBankaRaporuGercek } from "./GercekRaporlar";

const COLUMNS = [
  { key: "Tarih", label: "Tarih" },
  { key: "Hesap", label: "Hesap" },
  { key: "İşlem Tipi", label: "İşlem Tipi" },
  { key: "Açıklama", label: "Açıklama" },
  { key: "Tutar", label: "Tutar" },
  { key: "Bakiye", label: "Bakiye" },
];

function KasaBankaRaporuDemo() {
  const demo = useDemoIcerik();
  const rows = genericModuleRowsDemo(demo, "rapor-kasa-banka", ["Tarih", "Hesap", "Tutar"], 32).map((r, i) => ({
    Tarih: r.Tarih,
    Hesap: ["Garanti BBVA Vadesiz", "İş Bankası Ticari", "Kasa"][i % 3],
    "İşlem Tipi": i % 2 === 0 ? "Tahsilat" : "Ödeme",
    Açıklama: i % 2 === 0 ? "Müşteri tahsilatı" : "Tedarikçi ödemesi",
    Tutar: r.Tutar,
    Bakiye: `₺${(120000 + i * 350).toLocaleString("tr-TR")}`,
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Toplam Kasa Bakiyesi" value="₺84.250,00" tone="primary" />
        <StatTile label="Toplam Banka Bakiyesi" value="₺612.480,00" tone="success" />
        <StatTile label="Bu Ay Net Hareket" value="+₺48.920,00" sub="Tahsilat - Ödeme" tone="success" />
      </div>
      <ReportTable columns={COLUMNS} rows={rows} fileBaseName="kasa-banka-raporu" />
    </div>
  );
}

/** Yönetici önizlemesinde örnek rapor, gerçek hesaplarda yalnızca girilen kayıtlardan hesaplanan rapor. */
export function KasaBankaRaporu() {
  const demo = useDemoIcerik();
  return demo ? <KasaBankaRaporuDemo /> : <KasaBankaRaporuGercek />;
}
