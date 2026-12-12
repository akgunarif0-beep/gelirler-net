"use client";

import { Download } from "lucide-react";
import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { downloadCsv } from "@/lib/utils";
import {
  mukellefBeyannamelerKdv,
  mukellefBeyannamelerMuhtasar,
  mukellefBeyannamelerGeciciVergi,
  mukellefBeyannamelerYillik,
} from "@/lib/mock-data";
import { useMukellefStore } from "@/lib/mukellef-store";

const COLUMNS = [
  { key: "donem", label: "Dönem" },
  { key: "verilmeTarihi", label: "Verilme Tarihi" },
  { key: "tutar", label: "Tutar" },
  { key: "durum", label: "Durum" },
];

const TABS = [
  { slug: "kdv", label: "KDV Beyannameleri", rows: mukellefBeyannamelerKdv, filename: "kdv-beyannameleri.csv" },
  {
    slug: "muhtasar-prim-hizmet",
    label: "Muhtasar ve Prim Hizmet",
    rows: mukellefBeyannamelerMuhtasar,
    filename: "muhtasar-prim-hizmet.csv",
  },
  {
    slug: "gecici-vergi",
    label: "Geçici Vergi",
    rows: mukellefBeyannamelerGeciciVergi,
    filename: "gecici-vergi.csv",
  },
  {
    slug: "yillik-gelir-kurumlar-vergisi",
    label: "Yıllık Gelir/Kurumlar Vergisi",
    rows: mukellefBeyannamelerYillik,
    filename: "yillik-gelir-kurumlar-vergisi.csv",
  },
];

export function BeyannamelerimSection({ activeSlug }: { activeSlug?: string }) {
  const store = useMukellefStore();
  const demo = store?.demo ?? true;
  const tabs = demo ? TABS : TABS.map((t) => ({ ...t, rows: [] as typeof t.rows }));
  const active = tabs.find((t) => t.slug === activeSlug) ?? tabs[0];

  return (
    <TabbedTablePage
      title="Beyannamelerim"
      subtitle="Danışmanınızın sizin adınıza verdiği beyannamelerin durumu"
      basePath="/mukellef/beyannamelerim"
      activeSlug={activeSlug}
      headerActions={
        <button
          type="button"
          onClick={() => {
            downloadCsv(active.filename, active.rows, COLUMNS);
            store?.pushToast(`${active.label} CSV olarak indirildi.`, "success");
          }}
          className="flex items-center gap-2 rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          <Download size={14} />
          CSV İndir
        </button>
      }
      tabs={tabs.map((t) => ({
        slug: t.slug,
        label: t.label,
        columns: COLUMNS,
        rows: t.rows,
        emptyMessage: "Bu dönem için kayıt bulunamadı.",
      }))}
    />
  );
}
