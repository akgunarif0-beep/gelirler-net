import { Download } from "lucide-react";
import { PageHeading, Card } from "@/components/ui/Card";

const REPORTS = [
  { title: "Beyanname Takip Raporu", desc: "Bu ayki tüm beyanname durumları", period: "Eylül 2026" },
  { title: "Mükellef Bazlı Analiz", desc: "Vergi yükü ve ödeme performansı", period: "Eylül 2026" },
  { title: "SGK Prim Raporu", desc: "Aylık prim ve teşvik özetleri", period: "Eylül 2026" },
  { title: "Ekip Performans Raporu", desc: "Görev tamamlama ve iş yükü dağılımı", period: "Eylül 2026" },
];

export function RaporlarSection() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Raporlar" subtitle="Mükellef bazlı analiz ve aylık raporlar" />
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
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-[#0D9488] hover:text-[#0D9488]"
              aria-label={`${r.title} indir`}
            >
              <Download size={15} />
            </button>
          </Card>
        ))}
      </div>
    </div>
  );
}
