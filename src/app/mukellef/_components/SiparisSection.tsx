"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { SiparisOlustur } from "./siparis/SiparisOlustur";
import { SiparisListesi } from "./siparis/SiparisListesi";
import { EticaretSiparisleri } from "./siparis/EticaretSiparisleri";

const TABS = [
  { slug: "siparis-olustur", label: "Sipariş Oluştur" },
  { slug: "siparis-listesi", label: "Sipariş Listesi" },
  { slug: "eticaret-siparisleri", label: "E-Ticaret Siparişleri" },
];

const SUBTITLES: Record<string, string> = {
  "siparis-olustur": "Cari seçip ürün/hizmet kalemleriyle yeni bir sipariş oluşturun.",
  "siparis-listesi": "Oluşturduğunuz tüm siparişlerin dökümü.",
  "eticaret-siparisleri": "Bağlı e-ticaret entegrasyonlarından gelen siparişleri görüntüleyin ve toplu fatura kesin.",
};

export function SiparisSection({ activeSlug = "siparis-olustur" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Sipariş" subtitle={SUBTITLES[activeSlug] ?? SUBTITLES["siparis-olustur"]} />
      <SubNavTabs basePath="/mukellef/siparis" items={TABS} />

      {activeSlug === "siparis-listesi" ? (
        <SiparisListesi />
      ) : activeSlug === "eticaret-siparisleri" ? (
        <EticaretSiparisleri />
      ) : (
        <SiparisOlustur />
      )}
    </div>
  );
}
