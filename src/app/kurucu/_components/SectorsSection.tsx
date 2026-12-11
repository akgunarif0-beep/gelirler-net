import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { sectorBusinesses } from "@/lib/mock-data";

const SECTORS: { slug: keyof typeof sectorBusinesses; label: string; color: string }[] = [
  { slug: "dovizci", label: "Dövizci", color: "#1E40AF" },
  { slug: "kuyumcu", label: "Kuyumcu", color: "#EA580C" },
  { slug: "doktor", label: "Doktor", color: "#059669" },
  { slug: "avukat", label: "Avukat", color: "#7C3AED" },
];

const COLUMNS = [
  { key: "business", label: "İşletme" },
  { key: "contact", label: "Yetkili" },
  { key: "email", label: "E-posta" },
  { key: "plan", label: "Plan" },
  { key: "status", label: "Durum" },
];

export function SectorsSection({ activeSlug }: { activeSlug?: string }) {
  return (
    <TabbedTablePage
      title="Sektörler"
      subtitle="Ekosisteme bağlı sektörel iş ortaklarını sektör bazında yönet"
      basePath="/kurucu/sektorler"
      activeSlug={activeSlug}
      tabs={SECTORS.map(({ slug, label, color }) => {
        const rows = sectorBusinesses[slug];
        const activeCount = rows.filter((r) => r.status === "Aktif").length;
        const pendingCount = rows.filter((r) => r.status === "Onay Bekliyor").length;
        return {
          slug,
          label,
          searchable: true,
          searchPlaceholder: "İşletme veya yetkili ara...",
          columns: COLUMNS,
          rows,
          extra: (
            <div className="flex items-center gap-2.5 text-xs text-muted-text">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: color }}
              />
              <span>
                <strong className="font-semibold text-foreground">{rows.length}</strong>{" "}
                işletme · <strong className="font-semibold text-foreground">{activeCount}</strong>{" "}
                aktif
                {pendingCount > 0 ? (
                  <>
                    {" "}
                    · <strong className="font-semibold text-warning-text">{pendingCount}</strong>{" "}
                    onay bekliyor
                  </>
                ) : null}
              </span>
            </div>
          ),
        };
      })}
    />
  );
}
