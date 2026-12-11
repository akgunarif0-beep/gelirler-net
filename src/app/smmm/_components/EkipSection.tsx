import { PageHeading } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { smmmTeam } from "@/lib/mock-data";

export function EkipSection() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Ekip" subtitle="Ofisteki ekip üyeleri ve mükellef dağılımı" />
      <DataTable
        columns={[
          { key: "name", label: "Ad Soyad" },
          { key: "role", label: "Rol" },
          { key: "clients", label: "Sorumlu Mükellef Sayısı" },
        ]}
        rows={smmmTeam.map((t) => ({ ...t, clients: String(t.clients) }))}
      />
    </div>
  );
}
