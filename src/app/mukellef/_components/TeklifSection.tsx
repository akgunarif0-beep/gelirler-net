"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { TeklifOlustur } from "./teklif/TeklifOlustur";
import { TeklifListesi } from "./teklif/TeklifListesi";

const TABS = [
  { slug: "teklif-olustur", label: "Teklif Oluştur" },
  { slug: "teklif-listesi", label: "Teklif Listesi" },
];

const SUBTITLES: Record<string, string> = {
  "teklif-olustur": "Cari seçip ürün/hizmet kalemleriyle yeni bir teklif oluşturun.",
  "teklif-listesi": "Oluşturduğunuz tüm tekliflerin dökümü.",
};

export function TeklifSection({ activeSlug = "teklif-olustur" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Teklif" subtitle={SUBTITLES[activeSlug] ?? SUBTITLES["teklif-olustur"]} />
      <SubNavTabs basePath="/mukellef/teklif" items={TABS} />

      {activeSlug === "teklif-listesi" ? <TeklifListesi /> : <TeklifOlustur />}
    </div>
  );
}
