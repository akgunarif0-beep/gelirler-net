"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { sectorBusinesses } from "@/lib/mock-data";
import { useKurucuStore, hesapDurumEtiketi } from "@/lib/kurucu-store";
import { formatNumber } from "@/lib/utils";
import { HesapYonetimModal, type HesapSekmesi } from "./hesap/HesapYonetimModal";
import { HesapIslemleri } from "./hesap/HesapIslemleri";
import { YeniHesapModal } from "./hesap/YeniHesapModal";
import { SEKTORLER, tarihGoster, telefonGoster } from "./hesap/hesap-ortak";

/** Kurucu menüsündeki sektör sekmeleri (nav-config ile aynı sıra). */
const MENU_SEKTORLERI = ["dovizci", "kuyumcu", "doktor", "avukat"];

const DEMO_COLUMNS = [
  { key: "business", label: "İşletme" },
  { key: "contact", label: "Yetkili" },
  { key: "email", label: "E-posta" },
  { key: "plan", label: "Plan" },
  { key: "status", label: "Durum" },
];

function simdi() {
  return Date.now();
}

export function SectorsSection({ activeSlug }: { activeSlug?: string }) {
  const store = useKurucuStore();
  const [acik, setAcik] = useState<{ email: string; sekme: HesapSekmesi } | null>(null);
  const [ekle, setEkle] = useState<string | null>(null);
  const [now] = useState(simdi);
  const gercek = store?.gercekVeri ?? false;
  const sektorler = SEKTORLER.filter((s) => MENU_SEKTORLERI.includes(s.slug)).sort(
    (a, b) => MENU_SEKTORLERI.indexOf(a.slug) - MENU_SEKTORLERI.indexOf(b.slug),
  );
  const aktif = sektorler.find((s) => s.slug === activeSlug) ?? sektorler[0];
  const ac = (email: string, sekme: HesapSekmesi) => setAcik({ email, sekme });

  return (
    <>
      <TabbedTablePage
        title="Sektörler"
        subtitle="Sektörel iş ortaklarını sektör bazında yönetin; elle firma ekleyip kullanıcı bilgilerini tanımlayın"
        basePath="/kurucu/sektorler"
        activeSlug={activeSlug}
        headerActions={
          gercek ? (
            <button type="button" onClick={() => setEkle(aktif.slug)} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B3696]">
              <Plus size={14} /> {aktif.label} Firması Ekle
            </button>
          ) : null
        }
        tabs={sektorler.map(({ slug, label, color }) => {
          if (!gercek) {
            const rows = sectorBusinesses[slug as keyof typeof sectorBusinesses] ?? [];
            return { slug, label, searchable: true, searchPlaceholder: "İşletme veya yetkili ara...", columns: DEMO_COLUMNS, rows };
          }
          const firmalar = (store?.hesaplar ?? []).filter((h) => h.sektor === slug);
          const aktifSayi = firmalar.filter((h) => h.durum === "aktif").length;
          const bekleyen = firmalar.filter((h) => h.durum === "onay_bekliyor").length;
          return {
            slug,
            label,
            badge: firmalar.length ? String(firmalar.length) : undefined,
            searchable: true,
            searchPlaceholder: "Firma, e-posta veya telefon ara...",
            emptyMessage: `${label} sektöründe henüz firma yok. “${label} Firması Ekle” ile ekleyebilir ya da mevcut bir mükellefi Düzenle > Sektör alanından bu sektöre taşıyabilirsiniz.`,
            extra: (
              <div className="flex items-center gap-2.5 text-xs text-muted-text">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
                <span>
                  <strong className="font-semibold text-foreground">{firmalar.length}</strong> firma ·{" "}
                  <strong className="font-semibold text-foreground">{aktifSayi}</strong> aktif
                  {bekleyen ? (
                    <>
                      {" "}· <strong className="font-semibold text-warning-text">{bekleyen}</strong> onay bekliyor
                    </>
                  ) : null}
                </span>
              </div>
            ),
            columns: [
              { key: "firma", label: "Firma" },
              { key: "email", label: "E-posta" },
              { key: "telefon", label: "Telefon" },
              { key: "vkn", label: "VKN / TCKN" },
              { key: "plan", label: "Plan" },
              { key: "eBelge", label: "E-Belge Kontörü" },
              { key: "kayit", label: "Kayıt" },
              { key: "Durum", label: "Durum" },
            ],
            rows: firmalar.map((h) => ({
              email: h.email,
              __durum: h.durum,
              firma: h.adSoyadUnvan,
              telefon: telefonGoster(h.telefon),
              vkn: h.vknTckn ?? "—",
              plan: h.plan ?? "Deneme",
              eBelge: formatNumber(h.kontor["efatura-kontor"]),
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
      {ekle ? <YeniHesapModal tur="sektorel" sektor={ekle} onClose={() => setEkle(null)} /> : null}
    </>
  );
}
