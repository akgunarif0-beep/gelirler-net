"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { useKurucuStore, hesapDurumEtiketi, hesapKovasi, type KurucuUserBucket } from "@/lib/kurucu-store";
import { formatNumber } from "@/lib/utils";
import { HesapYonetimModal, type HesapSekmesi } from "./hesap/HesapYonetimModal";
import { YeniHesapModal, type YeniHesapTuru } from "./hesap/YeniHesapModal";
import { HesapIslemleri } from "./hesap/HesapIslemleri";
import { sektorAdi, tarihGoster, telefonGoster } from "./hesap/hesap-ortak";

const BUCKETS: { slug: KurucuUserBucket; label: string; tur: YeniHesapTuru }[] = [
  { slug: "smmm-hesaplari", label: "SMMM Hesapları", tur: "smmm" },
  { slug: "ymm-hesaplari", label: "YMM Hesapları", tur: "ymm" },
  { slug: "mukellef-hesaplari", label: "Mükellef Hesapları", tur: "mukellef" },
  { slug: "sektorel-hesaplar", label: "Sektörel Hesaplar", tur: "sektorel" },
];

/* Veritabanı bağlı değilken (yerel geliştirme) gösterilen eski demo tablo kolonları */
const DEMO_COLUMNS = [
  { key: "name", label: "Ad Soyad" },
  { key: "office", label: "Ofis / Firma" },
  { key: "email", label: "E-posta" },
  { key: "plan", label: "Plan" },
  { key: "eFaturaKontor", label: "E-Fatura Kontörü" },
  { key: "smsKontor", label: "SMS Kontörü" },
  { key: "Durum", label: "Durum" },
];

function bugun() {
  return Date.now();
}

export function UsersSection({ activeSlug }: { activeSlug?: string }) {
  const store = useKurucuStore();
  const [acik, setAcik] = useState<{ email: string; sekme: HesapSekmesi } | null>(null);
  const [yeni, setYeni] = useState<YeniHesapTuru | null>(null);
  const aktifKova = BUCKETS.find((b) => b.slug === activeSlug) ?? BUCKETS[0];
  const gercek = store?.gercekVeri ?? false;
  const [now] = useState(bugun);

  const ac = (email: string, sekme: HesapSekmesi) => setAcik({ email, sekme });

  return (
    <>
      <TabbedTablePage
        title="Kullanıcılar"
        subtitle={
          gercek
            ? "Kayıtlı tüm hesaplar — bilgileri görün, düzenleyin, şifre linki gönderin, lisans ve kontör tanımlayın"
            : "Ekosistemdeki tüm hesap türlerini görüntüle ve yönet (demo veri — veritabanı bağlı değil)"
        }
        basePath="/kurucu/kullanicilar"
        activeSlug={activeSlug}
        headerActions={
          gercek ? (
            <button
              type="button"
              onClick={() => setYeni(aktifKova.tur)}
              className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B3696]"
            >
              <UserPlus size={14} /> Yeni Hesap
            </button>
          ) : null
        }
        tabs={BUCKETS.map(({ slug, label }) => {
          if (!gercek) {
            const rows = (store?.kurucuUsers[slug] ?? []).map((row) => {
              const kontor = store?.firmaKontorleri.find((f) => f.office === row.office);
              return {
                ...row,
                eFaturaKontor: kontor ? `${formatNumber(kontor.eFaturaKalan)} / ${formatNumber(kontor.eFaturaToplam)}` : "—",
                smsKontor: kontor ? `${formatNumber(kontor.smsKalan)} / ${formatNumber(kontor.smsToplam)}` : "—",
                Durum: row.status,
              };
            });
            return { slug, label, searchable: true, searchPlaceholder: "Ad, ofis veya e-posta ara...", columns: DEMO_COLUMNS, rows, rowKey: (r: Record<string, string>) => r.email };
          }
          const hesaplar = (store?.hesaplar ?? []).filter((h) => hesapKovasi(h) === slug);
          const kontorlu = slug === "mukellef-hesaplari" || slug === "sektorel-hesaplar";
          const bekleyen = hesaplar.filter((h) => h.durum === "onay_bekliyor").length;
          return {
            slug,
            label,
            badge: bekleyen ? String(bekleyen) : undefined,
            searchable: true,
            searchPlaceholder: "Unvan, e-posta, telefon veya VKN ara...",
            emptyMessage: store?.hesaplarYuklendi ? "Bu grupta kayıtlı hesap yok. Sağ üstten yeni hesap ekleyebilirsiniz." : "Yükleniyor…",
            columns: [
              { key: "unvan", label: "Ad Soyad / Unvan" },
              ...(slug === "sektorel-hesaplar" ? [{ key: "sektor", label: "Sektör" }] : []),
              { key: "email", label: "E-posta" },
              { key: "telefon", label: "Telefon" },
              { key: "vkn", label: "VKN / TCKN" },
              { key: "plan", label: "Plan" },
              { key: "lisans", label: "Lisans Bitişi" },
              ...(kontorlu
                ? [
                    { key: "eBelge", label: "E-Belge Kontörü" },
                    { key: "sms", label: "SMS Kontörü" },
                  ]
                : []),
              { key: "kayit", label: "Kayıt" },
              { key: "Durum", label: "Durum" },
            ],
            rows: hesaplar.map((h) => ({
              email: h.email,
              __durum: h.durum,
              unvan: h.adSoyadUnvan,
              sektor: sektorAdi(h.sektor),
              telefon: telefonGoster(h.telefon),
              vkn: h.vknTckn ?? "—",
              plan: h.plan ?? "Deneme",
              lisans: h.licenseUntil ? tarihGoster(h.licenseUntil) : "—",
              eBelge: formatNumber(h.kontor["efatura-kontor"]),
              sms: formatNumber(h.kontor["sms-kontor"]),
              kayit: tarihGoster(h.createdAt),
              Durum: hesapDurumEtiketi(h, now),
            })),
            rowKey: (r: Record<string, string>) => r.email,
            onRowClick: (r: Record<string, string>) => ac(r.email, "genel"),
            renderRowActions: (r: Record<string, string>) => <HesapIslemleri email={r.email} durum={r.__durum} onAc={ac} />,
          };
        })}
      />
      {acik ? <HesapYonetimModal key={acik.email} email={acik.email} sekme={acik.sekme} onClose={() => setAcik(null)} /> : null}
      {yeni ? <YeniHesapModal tur={yeni} onClose={() => setYeni(null)} /> : null}
    </>
  );
}
