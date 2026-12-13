"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2, Truck } from "lucide-react";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { useMukellefStore } from "@/lib/mukellef-store";
import { TEDARIK_GIDERI_LISTESI_STORE_KEY } from "./TedarikGideriEkle";

export function TedarikGideriListesi() {
  const store = useMukellefStore();
  const seed = useMemo(() => [], []);
  const rows = store?.getExtraRows(TEDARIK_GIDERI_LISTESI_STORE_KEY, seed) ?? seed;
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <Truck size={16} />
          </div>
          <div className="flex flex-col">
            <h3 className="text-sm font-bold text-foreground">Tedarik Gideri Listesi</h3>
            <p className="text-xs text-muted-text">
              Alış faturalarına dağıtılmış nakliye, gümrük ve sigorta gibi maliyet giderleri.
            </p>
          </div>
        </div>
        <Link
          href="/mukellef/gider/tedarik-gideri-ekle"
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Plus size={13} />
          Tedarik Gideri Ekle
        </Link>
      </div>
      <div className="px-5 pb-4">
        <DataTable
          searchable
          searchPlaceholder="Tanım ara..."
          columns={["Tarih", "Tanım", "Tür", "Alış Faturası", "Tutar", "Dağıtım"]}
          rows={rows}
          rowKey={(r, i) => r.__rowId ?? String(i)}
          emptyMessage="Henüz tedarik gideri eklenmedi."
          renderRowActions={(row) => (
            <div className="flex justify-end gap-1">
              <button
                type="button"
                onClick={() => setDuzenlenen(row)}
                aria-label="Düzenle"
                title="Düzenle"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
              >
                <Pencil size={14} />
              </button>
              <button
                type="button"
                onClick={() => store?.deleteExtraRow(TEDARIK_GIDERI_LISTESI_STORE_KEY, row.__rowId, seed)}
                aria-label="Sil"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
              >
                <Trash2 size={14} />
              </button>
            </div>
          )}
        />
      </div>
      {duzenlenen ? (
        <SatirDuzenleModal
          baslik="Tedarik Giderini Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Tarih", label: "Tarih", tur: "tarih", zorunlu: true },
            { key: "Tanım", label: "Tanım", zorunlu: true },
            { key: "Tür", label: "Tür", tur: "secim", secenekler: ["Nakliye", "Gümrük", "Sigorta", "Diğer"] },
            { key: "Tutar", label: "Tutar", tur: "para", zorunlu: true },
            { key: "Alış Faturası", label: "Alış Faturası", genis: true },
            { key: "Dağıtım", label: "Dağıtım", genis: true },
          ]}
          onKaydet={(patch) => {
            store?.updateExtraRow(TEDARIK_GIDERI_LISTESI_STORE_KEY, duzenlenen.__rowId!, patch, seed);
            store?.pushToast("Tedarik gideri güncellendi.", "success");
            setDuzenlenen(null);
          }}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </Card>
  );
}
