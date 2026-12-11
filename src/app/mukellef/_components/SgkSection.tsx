import { PageHeading } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { mukellefSgkBildirgeleri } from "@/lib/mock-data";

export function SgkSection() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title="SGK Bildirgelerim"
        subtitle="Çalışanlarınız adına verilen SGK bildirgelerinin durumu"
      />
      <DataTable
        searchable
        searchPlaceholder="Bildirge türü veya dönem ara..."
        columns={[
          { key: "tur", label: "Bildirge Türü" },
          { key: "donem", label: "Dönem" },
          { key: "calisanSayisi", label: "Çalışan Sayısı" },
          { key: "durum", label: "Durum" },
          { key: "tarih", label: "Verilme Tarihi" },
        ]}
        rows={mukellefSgkBildirgeleri}
      />
    </div>
  );
}
