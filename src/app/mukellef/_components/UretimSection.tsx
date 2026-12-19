"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { MaliyetAnalizi } from "./uretim/MaliyetAnalizi";
import { Receteler } from "./uretim/Receteler";
import { IsEmirleri } from "./uretim/IsEmirleri";
import { IsMerkezleri } from "./uretim/IsMerkezleri";
import { UretimRaporu } from "./uretim/UretimRaporu";

export const URETIM_SLUGLARI = ["maliyet-analizi", "receteler", "is-emirleri", "is-merkezleri", "uretim-raporu"] as const;

const TABS = [
  { slug: "maliyet-analizi", label: "Maliyet Analizi" },
  { slug: "receteler", label: "Reçeteler" },
  { slug: "is-emirleri", label: "İş Emirleri" },
  { slug: "is-merkezleri", label: "İş Merkezleri" },
  { slug: "uretim-raporu", label: "Üretim Raporu" },
];

const SUBTITLES: Record<string, string> = {
  "maliyet-analizi": "Ürünlerinizin güncel üretim maliyeti, kâr marjı ve fiyat değişimlerinin etkisi.",
  receteler: "Ürün ağacı (reçete): hammadde, fire, operasyon süreleri, ek giderler ve genel üretim gideri dağıtımı.",
  "is-emirleri": "Üretim planı, malzeme ihtiyacı (MRP), otomatik stok düşümü ve planlanan–gerçekleşen maliyet.",
  "is-merkezleri": "Tezgâh, makine ve hatlarınızın saatlik işçilik ve makine maliyetleri.",
  "uretim-raporu": "Dönemsel üretim maliyeti, sapmalar, fire ve iş merkezi doluluğu.",
};

export function UretimSection({ activeSlug = "maliyet-analizi" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Üretim" subtitle={SUBTITLES[activeSlug] ?? SUBTITLES["maliyet-analizi"]} />
      <SubNavTabs basePath="/mukellef/uretim" items={TABS} />
      {activeSlug === "receteler" ? (
        <Receteler />
      ) : activeSlug === "is-emirleri" ? (
        <IsEmirleri />
      ) : activeSlug === "is-merkezleri" ? (
        <IsMerkezleri />
      ) : activeSlug === "uretim-raporu" ? (
        <UretimRaporu />
      ) : (
        <MaliyetAnalizi />
      )}
    </div>
  );
}
