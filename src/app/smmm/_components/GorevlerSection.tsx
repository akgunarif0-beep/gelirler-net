import { PageHeading } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { smmmTasks } from "@/lib/mock-data";

export function GorevlerSection() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Görevler" subtitle="Ekibin açık ve devam eden görevleri" />
      <DataTable
        columns={[
          { key: "title", label: "Görev" },
          { key: "due", label: "Son Tarih" },
          { key: "status", label: "Durum" },
        ]}
        rows={smmmTasks}
      />
    </div>
  );
}
