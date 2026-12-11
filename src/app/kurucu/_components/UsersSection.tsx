"use client";

import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { useKurucuStore, type KurucuUserBucket } from "@/lib/kurucu-store";
import { formatNumber } from "@/lib/utils";

const BASE_COLUMNS = [
  { key: "name", label: "Ad Soyad" },
  { key: "office", label: "Ofis / Firma" },
  { key: "email", label: "E-posta" },
  { key: "plan", label: "Plan" },
];

/** Her satıra firmaKontorleri'nden (ofis bazlı) eklenen kontör kolonları —
 * bkz. kurucu-store.tsx'teki firmaKontorleri state'i. Eşleşme yoksa (örn.
 * sektörel hesaplar e-Fatura/SMS kontörü takip etmez) "—" gösterilir. */
const KONTOR_COLUMNS = [
  { key: "eFaturaKontor", label: "E-Fatura Kontörü" },
  { key: "smsKontor", label: "SMS Kontörü" },
];

const STATUS_COLUMN = { key: "Durum", label: "Durum" };

const BUCKETS: { slug: KurucuUserBucket; label: string }[] = [
  { slug: "smmm-hesaplari", label: "SMMM Hesapları" },
  { slug: "ymm-hesaplari", label: "YMM Hesapları" },
  { slug: "mukellef-hesaplari", label: "Mükellef Hesapları" },
  { slug: "sektorel-hesaplar", label: "Sektörel Hesaplar" },
];

/** SMMM/YMM hesapları için, o ofise bağlı kaç gelirler.net mükellef kullanıcısı
 * olduğunu gösterir — veri kaynağı store.activeAdvisors'daki "clients" alanı
 * (bkz. SMMM/YMM Ağı > Aktif Danışmanlar sekmesinde de kullanılan aynı alan). */
const BAGLI_KULLANICI_COLUMN = { key: "bagliKullanici", label: "Bağlı Kullanıcı" };

export function UsersSection({ activeSlug }: { activeSlug?: string }) {
  const store = useKurucuStore();
  const firmaKontorleri = store?.firmaKontorleri ?? [];
  const activeAdvisors = store?.activeAdvisors ?? [];

  return (
    <TabbedTablePage
      title="Kullanıcılar"
      subtitle="Ekosistemdeki tüm hesap türlerini görüntüle ve yönet"
      basePath="/kurucu/kullanicilar"
      activeSlug={activeSlug}
      tabs={BUCKETS.map(({ slug, label }) => {
        const rows = store?.kurucuUsers[slug] ?? [];
        const gosterBagliKullanici = slug === "smmm-hesaplari" || slug === "ymm-hesaplari";
        const columns = [
          ...BASE_COLUMNS,
          ...(gosterBagliKullanici ? [BAGLI_KULLANICI_COLUMN] : []),
          ...KONTOR_COLUMNS,
          STATUS_COLUMN,
        ];
        const enrichedRows = rows.map((row) => {
          const kontor = firmaKontorleri.find((f) => f.office === row.office);
          const danisman = activeAdvisors.find((a) => a.office === row.office);
          return {
            ...row,
            eFaturaKontor: kontor ? `${formatNumber(kontor.eFaturaKalan)} / ${formatNumber(kontor.eFaturaToplam)}` : "—",
            smsKontor: kontor ? `${formatNumber(kontor.smsKalan)} / ${formatNumber(kontor.smsToplam)}` : "—",
            bagliKullanici: danisman ? `${formatNumber(danisman.clients)} kullanıcı` : "—",
            Durum: row.status,
          };
        });
        return {
          slug,
          label,
          searchable: true,
          searchPlaceholder: "Ad, ofis veya e-posta ara...",
          columns,
          rows: enrichedRows,
          rowKey: (row: Record<string, string>) => row.email,
          renderRowActions: (row: Record<string, string>) =>
            row.status === "Onay Bekliyor" ? (
              <button
                type="button"
                onClick={() => store?.approveUser(slug, row.email)}
                className="rounded-lg border border-[#A7F3D0] bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text transition-colors hover:bg-success hover:text-white"
              >
                Onayla
              </button>
            ) : (
              <button
                type="button"
                onClick={() => store?.toggleUserStatus(slug, row.email)}
                className={
                  row.status === "Aktif"
                    ? "rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-muted-text transition-colors hover:border-destructive hover:text-destructive-text"
                    : "rounded-lg border border-[#A7F3D0] bg-success-bg px-2.5 py-1 text-xs font-semibold text-success-text transition-colors hover:bg-success hover:text-white"
                }
              >
                {row.status === "Aktif" ? "Pasifleştir" : "Aktifleştir"}
              </button>
            ),
        };
      })}
    />
  );
}
