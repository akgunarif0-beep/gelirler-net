"use client";

import { Download } from "lucide-react";
import { PageHeading, Card } from "@/components/ui/Card";
import { downloadCsv } from "@/lib/utils";
import { licenseSales, activeLicenses, plans } from "@/lib/mock-data";
import { useKurucuStore } from "@/lib/kurucu-store";

interface ReportDef {
  title: string;
  desc: string;
  period: string;
  build: () => { filename: string; rows: Record<string, string>[]; columns: { key: string; label: string }[] };
}

export function ReportsSection() {
  const store = useKurucuStore();

  const REPORTS: ReportDef[] = [
    {
      title: "Aylık Büyüme Raporu",
      desc: "Yeni kayıt, aktivasyon ve churn oranları",
      period: "Eylül 2026",
      build: () => ({
        filename: "aylik-buyume-raporu.csv",
        columns: [
          { key: "label", label: "Ay" },
          { key: "value", label: "Yeni Lisans Satışı" },
        ],
        rows: licenseSales.map((r) => ({ label: r.label, value: String(r.value) })),
      }),
    },
    {
      title: "Lisans Kullanım Raporu",
      desc: "Plan bazlı lisans ve koltuk kullanımı",
      period: "Eylül 2026",
      build: () => ({
        filename: "lisans-kullanim-raporu.csv",
        columns: [
          { key: "office", label: "Ofis / Firma" },
          { key: "plan", label: "Plan" },
          { key: "seats", label: "Kullanıcı" },
          { key: "renewal", label: "Yenileme Tarihi" },
          { key: "status", label: "Durum" },
        ],
        rows: activeLicenses.map((r) => ({ ...r, seats: String(r.seats) })),
      }),
    },
    {
      title: "Gelir Raporu (MRR)",
      desc: "Aylık yinelenen gelir ve plan dağılımı",
      period: "Eylül 2026",
      build: () => ({
        filename: "gelir-raporu-mrr.csv",
        columns: [
          { key: "plan", label: "Plan" },
          { key: "subscribers", label: "Abone Sayısı" },
          { key: "mrr", label: "Aylık Gelir (MRR)" },
        ],
        rows: plans.map((p) => ({ ...p, subscribers: String(p.subscribers) })),
      }),
    },
    {
      title: "Destek Performans Raporu",
      desc: "Açık, işlemde ve kapalı destek talepleri",
      period: "Güncel",
      build: () => ({
        filename: "destek-performans-raporu.csv",
        columns: [
          { key: "id", label: "Talep No" },
          { key: "subject", label: "Konu" },
          { key: "office", label: "Ofis / Firma" },
          { key: "priority", label: "Öncelik" },
          { key: "status", label: "Durum" },
        ],
        rows: store?.supportTickets ?? [],
      }),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Raporlar" subtitle="Aylık ve yıllık ekosistem raporlarını görüntüle ve indir" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {REPORTS.map((r) => (
          <Card key={r.title} className="flex items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-sm font-bold text-foreground">{r.title}</span>
              <span className="text-xs text-muted-text">{r.desc}</span>
              <span className="text-[11px] text-muted-text">{r.period}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                const { filename, rows, columns } = r.build();
                downloadCsv(filename, rows, columns);
                store?.pushToast(`${r.title} indirildi.`, "success");
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-primary hover:text-primary"
              aria-label={`${r.title} indir`}
              title="CSV olarak indir"
            >
              <Download size={15} />
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
