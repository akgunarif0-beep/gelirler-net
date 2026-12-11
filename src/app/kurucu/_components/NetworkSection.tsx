"use client";

import { Check, X } from "lucide-react";
import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { useKurucuStore } from "@/lib/kurucu-store";

export function NetworkSection({ activeSlug }: { activeSlug?: string }) {
  const store = useKurucuStore();
  const pendingApprovals = store?.pendingApprovals ?? [];
  const activeAdvisors = store?.activeAdvisors ?? [];

  return (
    <TabbedTablePage
      title="SMMM / YMM Ağı"
      subtitle="Ekosisteme katılan danışmanları onayla ve yönet"
      basePath="/kurucu/smmm-ymm-agi"
      activeSlug={activeSlug}
      tabs={[
        {
          slug: "onay-bekleyenler",
          label: "Onay Bekleyenler",
          badge: String(pendingApprovals.length),
          columns: [
            { key: "name", label: "Ad Soyad" },
            { key: "role", label: "Unvan" },
            { key: "office", label: "Ofis / Firma" },
            { key: "submitted", label: "Başvuru Tarihi" },
          ],
          rows: pendingApprovals,
          rowKey: (row) => row.name,
          emptyMessage: "Onay bekleyen başvuru yok.",
          renderRowActions: (row) => (
            <>
              <button
                type="button"
                onClick={() => store?.approveAdvisor(row.name)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#A7F3D0] bg-success-bg text-success-text transition-colors hover:bg-success hover:text-white"
                aria-label={`${row.name} onayla`}
                title="Onayla"
              >
                <Check size={14} strokeWidth={2.6} />
              </button>
              <button
                type="button"
                onClick={() => store?.rejectAdvisor(row.name)}
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#FECACA] bg-destructive-bg text-destructive-text transition-colors hover:bg-destructive hover:text-white"
                aria-label={`${row.name} reddet`}
                title="Reddet"
              >
                <X size={14} strokeWidth={2.6} />
              </button>
            </>
          ),
        },
        {
          slug: "aktif-danismanlar",
          label: "Aktif Danışmanlar",
          searchable: true,
          searchPlaceholder: "Danışman veya ofis ara...",
          columns: [
            { key: "name", label: "Ad Soyad" },
            { key: "office", label: "Ofis / Firma" },
            { key: "clients", label: "Mükellef Sayısı" },
            { key: "since", label: "Katılım Tarihi" },
          ],
          rows: activeAdvisors.map((a) => ({ ...a, clients: String(a.clients) })),
          rowKey: (row) => row.name,
        },
      ]}
    />
  );
}
