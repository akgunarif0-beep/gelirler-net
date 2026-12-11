"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { CariEkle } from "./cari/CariEkle";
import { CariListesi } from "./cari/CariListesi";

const TABS = [
  { slug: "cari-ekle", label: "Cari Ekle" },
  { slug: "musteriler", label: "Müşteriler" },
  { slug: "tedarikciler", label: "Tedarikçiler" },
];

const SUBTITLES: Record<string, string> = {
  "cari-ekle": "Yeni bir müşteri veya tedarikçi kartı oluşturun.",
  musteriler: "Cari kart tipi Müşteri olan carilerin listesi.",
  tedarikciler: "Cari kart tipi Tedarikçi olan carilerin listesi.",
};

export function MusteriTedarikciSection({ activeSlug = "cari-ekle" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Müşteri/Tedarikçi" subtitle={SUBTITLES[activeSlug] ?? SUBTITLES["cari-ekle"]} />
      <SubNavTabs basePath="/mukellef/musteri-tedarikci" items={TABS} />

      {activeSlug === "musteriler" ? (
        <CariListesi activeSlug="musteriler" />
      ) : activeSlug === "tedarikciler" ? (
        <CariListesi activeSlug="tedarikciler" />
      ) : (
        <CariEkle />
      )}
    </div>
  );
}
