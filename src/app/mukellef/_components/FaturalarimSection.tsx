"use client";

import { Download } from "lucide-react";
import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { downloadCsv } from "@/lib/utils";
import {
  mukellefFaturalarGelen,
  mukellefFaturalarGiden,
  mukellefEArsiv,
} from "@/lib/mock-data";
import { useMukellefStore } from "@/lib/mukellef-store";

const COLUMNS = [
  { key: "no", label: "Fatura No" },
  { key: "cari", label: "Cari" },
  { key: "tarih", label: "Tarih" },
  { key: "tutar", label: "Tutar" },
  { key: "durum", label: "Durum" },
];

const TABS = [
  { slug: "gelen-faturalar", label: "Gelen Faturalar", rows: mukellefFaturalarGelen, filename: "gelen-faturalar.csv" },
  { slug: "giden-faturalar", label: "Giden Faturalar", rows: mukellefFaturalarGiden, filename: "giden-faturalar.csv" },
  { slug: "e-arsiv-faturalari", label: "E-Arşiv Faturaları", rows: mukellefEArsiv, filename: "e-arsiv-faturalari.csv" },
];

export function FaturalarimSection({ activeSlug }: { activeSlug?: string }) {
  const store = useMukellefStore();
  const demo = store?.demo ?? true;
  const tabs = demo ? TABS : TABS.map((t) => ({ ...t, rows: [] as typeof t.rows }));
  const active = tabs.find((t) => t.slug === activeSlug) ?? tabs[0];

  return (
    <TabbedTablePage
      title="Faturalarım"
      subtitle="Gelen, giden ve e-arşiv faturalarınızı görüntüleyin"
      basePath="/mukellef/faturalarim"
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
        searchable: true,
        searchPlaceholder: "Fatura no veya cari ara...",
        emptyMessage: "Henüz fatura bulunmuyor.",
      }))}
    />
  );
}
