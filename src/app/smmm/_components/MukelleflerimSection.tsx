"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import { PageHeading } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { useSmmmStore, type Mukellef } from "@/lib/smmm-store";
import { MukellefDuzenleModal } from "./mukellefler/MukellefDuzenleModal";

export function MukelleflerimSection() {
  const store = useSmmmStore();
  const mukellefler = store?.mukellefListesi ?? [];
  const [duzenlenen, setDuzenlenen] = useState<Mukellef | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Mükelleflerim" subtitle="Portföyündeki tüm mükellefler" />
      <DataTable
        columns={[
          { key: "name", label: "Mükellef" },
          { key: "vkn", label: "VKN / TCKN" },
          { key: "type", label: "Mükellefiyet Türü" },
          { key: "nextDue", label: "Sıradaki Son Tarih" },
          { key: "status", label: "Durum" },
        ]}
        rows={mukellefler.map((m) => ({ ...m }))}
        rowKey={(row) => row.id}
        renderRowActions={(row) => {
          const mukellef = mukellefler.find((m) => m.id === row.id);
          if (!mukellef) return null;
          return (
            <>
              <Link
                href={`/smmm/mukelleflerim/${mukellef.id}`}
                className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
              >
                <Eye size={12} />
                Görüntüle
              </Link>
              <button
                type="button"
                onClick={() => setDuzenlenen(mukellef)}
                className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-[#0D9488] hover:text-[#0D9488]"
              >
                <Pencil size={12} />
                Düzenle
              </button>
            </>
          );
        }}
      />

      {duzenlenen ? <MukellefDuzenleModal mukellef={duzenlenen} onClose={() => setDuzenlenen(null)} /> : null}
    </div>
  );
}
