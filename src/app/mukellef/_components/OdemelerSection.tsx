"use client";

import { Check } from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { useMukellefStore } from "@/lib/mukellef-store";

export function OdemelerSection() {
  const store = useMukellefStore();
  const borclar = store?.borclar ?? [];
  const odemeGecmisi = store?.odemeGecmisi ?? [];

  const acikBorclar = borclar.filter((b) => b.durum === "Ödenmedi");
  const odenmisBorclar = borclar.filter((b) => b.durum === "Ödendi");

  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title="Ödemelerim & Borçlarım"
        subtitle="Açık vergi ve SGK borçlarınızı görüntüleyin, tek tıkla ödeyin"
      />

      <Card className="flex flex-col gap-3">
        <SectionLabel>AÇIK BORÇLAR</SectionLabel>
        {acikBorclar.length === 0 ? (
          <p className="py-2 text-sm text-muted-text">Açık borcunuz bulunmuyor.</p>
        ) : (
          <DataTable
            columns={[
              { key: "id", label: "Referans" },
              { key: "tur", label: "Tür" },
              { key: "donem", label: "Dönem" },
              { key: "tutar", label: "Tutar" },
              { key: "sonOdemeTarihi", label: "Son Ödeme Tarihi" },
              { key: "durum", label: "Durum" },
            ]}
            rows={acikBorclar}
            rowKey={(row) => row.id}
            renderRowActions={(row) => (
              <button
                type="button"
                onClick={() => store?.payDebt(row.id)}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
              >
                <Check size={13} />
                Öde
              </button>
            )}
          />
        )}
      </Card>

      {odenmisBorclar.length > 0 ? (
        <Card className="flex flex-col gap-3">
          <SectionLabel>BU DÖNEM ÖDENENLER</SectionLabel>
          <DataTable
            columns={[
              { key: "id", label: "Referans" },
              { key: "tur", label: "Tür" },
              { key: "donem", label: "Dönem" },
              { key: "tutar", label: "Tutar" },
              { key: "durum", label: "Durum" },
            ]}
            rows={odenmisBorclar}
            rowKey={(row) => row.id}
          />
        </Card>
      ) : null}

      <Card className="flex flex-col gap-3">
        <SectionLabel>ÖDEME GEÇMİŞİ</SectionLabel>
        <DataTable
          searchable
          searchPlaceholder="Ödeme referansı veya tür ara..."
          columns={[
            { key: "id", label: "Referans" },
            { key: "tarih", label: "Tarih" },
            { key: "tur", label: "Tür" },
            { key: "tutar", label: "Tutar" },
            { key: "yontem", label: "Yöntem" },
          ]}
          rows={odemeGecmisi}
          rowKey={(row) => row.id}
          emptyMessage="Henüz ödeme kaydı yok."
        />
      </Card>
    </div>
  );
}
