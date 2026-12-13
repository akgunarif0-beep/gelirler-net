"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { KasaBankaRaporu } from "./reports/KasaBankaRaporu";
import { SatisRaporu } from "./reports/SatisRaporu";
import { StoktakiUrunlerRaporu } from "./reports/StoktakiUrunlerRaporu";
import { StokHareketRaporu } from "./reports/StokHareketRaporu";
import { SiparisHareketRaporu } from "./reports/SiparisHareketRaporu";
import { KdvRaporu } from "./reports/KdvRaporu";
import { ProjeRaporu } from "./reports/ProjeRaporu";
import { CariYaslandirmaRaporu } from "./reports/CariYaslandirmaRaporu";
import { GelirGiderRaporu } from "./reports/GelirGiderRaporu";

const TABS = [
  { slug: "kasa-banka-raporu", label: "Kasa Banka Raporu" },
  { slug: "satis-raporu", label: "Satış Raporu" },
  { slug: "stoktaki-urunler-raporu", label: "Stoktaki Ürünler Raporu" },
  { slug: "stok-hareket-raporu", label: "Stok Hareket Raporu" },
  { slug: "siparis-hareket-raporu", label: "Sipariş Hareket Raporu" },
  { slug: "kdv-raporu", label: "KDV Raporu" },
  { slug: "proje-raporu", label: "Proje Raporu" },
  { slug: "cari-yaslandirma-raporu", label: "Cari Yaşlandırma Raporu" },
  { slug: "gelir-gider-raporu", label: "Gelir-Gider Raporu" },
];

const SUBTITLES: Record<string, string> = {
  "kasa-banka-raporu": "Kasa ve banka hesaplarınızdaki hareketlerin özeti.",
  "satis-raporu": "Satış performansı, kategori ve müşteri dağılımı.",
  "stoktaki-urunler-raporu": "Envanterinizdeki ürünlerin güncel stok ve değer durumu.",
  "stok-hareket-raporu": "Tüm depo giriş/çıkış hareketleri.",
  "siparis-hareket-raporu": "Sipariş bazında hareket dökümü.",
  "kdv-raporu": "Dönemsel hesaplanan ve indirilecek KDV özeti.",
  "proje-raporu": "Seçili proje kapsamındaki tüm modüllerin özeti.",
  "cari-yaslandirma-raporu": "Cari bakiyelerin vade aralığına göre yaşlandırılması.",
  "gelir-gider-raporu": "Kategori bazında gelir ve gider, kredi faizleri, aylık kâr/zarar ve kredi sonrası nakit dengesi.",
};

export function ReportsSection({ activeSlug = "kasa-banka-raporu" }: { activeSlug?: string }) {
  const activeTab = TABS.find((t) => t.slug === activeSlug) ?? TABS[0];

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Raporlar" subtitle={SUBTITLES[activeTab.slug]} />
      <SubNavTabs basePath="/mukellef/raporlar" items={TABS} />

      {activeSlug === "satis-raporu" ? (
        <SatisRaporu />
      ) : activeSlug === "stoktaki-urunler-raporu" ? (
        <StoktakiUrunlerRaporu />
      ) : activeSlug === "stok-hareket-raporu" ? (
        <StokHareketRaporu />
      ) : activeSlug === "siparis-hareket-raporu" ? (
        <SiparisHareketRaporu />
      ) : activeSlug === "kdv-raporu" ? (
        <KdvRaporu />
      ) : activeSlug === "proje-raporu" ? (
        <ProjeRaporu />
      ) : activeSlug === "gelir-gider-raporu" ? (
        <GelirGiderRaporu />
      ) : activeSlug === "cari-yaslandirma-raporu" ? (
        <CariYaslandirmaRaporu />
      ) : (
        <KasaBankaRaporu />
      )}
    </div>
  );
}
