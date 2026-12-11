"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { Filtreler } from "./tanimlar/Filtreler";
import { Vergiler } from "./tanimlar/Vergiler";
import { TekrarlananGorevler } from "./tanimlar/TekrarlananGorevler";
import { YazdirmaSablonlari } from "./tanimlar/YazdirmaSablonlari";
import { TanimliNotlar } from "./tanimlar/TanimliNotlar";
import { ReklamVitrin } from "./tanimlar/ReklamVitrin";
import { SevkiyatTipleri } from "./tanimlar/SevkiyatTipleri";
import { VaryantTanimlari } from "./tanimlar/VaryantTanimlari";
import { ProjeTanimlari } from "./tanimlar/ProjeTanimlari";
import { EBelgeSeriNoTanimlari } from "./tanimlar/EBelgeSeriNoTanimlari";

const TABS = [
  { slug: "filtreler", label: "Filtreler" },
  { slug: "vergiler", label: "Vergiler" },
  { slug: "tekrarlanan-gorevler", label: "Tekrarlanan Görevler" },
  { slug: "yazdirma-sablonlari", label: "Yazdırma Şablonları" },
  { slug: "tanimli-notlar", label: "Tanımlı Notlar" },
  { slug: "reklam-vitrin", label: "Reklam - Vitrin" },
  { slug: "sevkiyat-tipleri", label: "Sevkiyat Tipleri" },
  { slug: "varyant-tanimlari", label: "Varyant Tanımları" },
  { slug: "proje-tanimlari", label: "Proje Tanımları" },
  { slug: "e-belge-seri-no-tanimlari", label: "E-Belge Seri No Tanımları" },
];

const SUBTITLES: Record<string, string> = {
  filtreler: "Modüllerinizde kullanılan renk kodlu filtre ve etiket tanımları.",
  vergiler: "Faturalarınızda kullanılacak vergi oranları ve GİB kodları.",
  "tekrarlanan-gorevler": "Belirli aralıklarla otomatik olarak tekrar eden görev tanımları.",
  "yazdirma-sablonlari": "Belgelerinizin yazdırma çıktısı için özelleştirilebilir şablonlar.",
  "tanimli-notlar": "Belge yazdırırken tek tıkla ekleyebileceğiniz hazır metinler.",
  "reklam-vitrin": "Panelde gösterilen kampanya ve vitrin görsellerinin yönetimi.",
  "sevkiyat-tipleri": "İrsaliye ve sevkiyat belgelerinde kullanılacak taşıma tanımları.",
  "varyant-tanimlari": "Ürünleriniz için renk, beden gibi varyant seçeneklerini tanımlayın.",
  "proje-tanimlari": "Fatura, gider ve görevleri ilişkilendirebileceğiniz proje etiketleri.",
  "e-belge-seri-no-tanimlari": "E-Fatura, e-Arşiv, e-İrsaliye ve e-İhracat belge serisi tanımları.",
};

export function TanimlarSection({ activeSlug = "filtreler" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Tanımlar" subtitle={SUBTITLES[activeSlug] ?? SUBTITLES.filtreler} />
      <SubNavTabs basePath="/mukellef/tanimlar" items={TABS} />

      {activeSlug === "vergiler" ? (
        <Vergiler />
      ) : activeSlug === "tekrarlanan-gorevler" ? (
        <TekrarlananGorevler />
      ) : activeSlug === "yazdirma-sablonlari" ? (
        <YazdirmaSablonlari />
      ) : activeSlug === "tanimli-notlar" ? (
        <TanimliNotlar />
      ) : activeSlug === "reklam-vitrin" ? (
        <ReklamVitrin />
      ) : activeSlug === "sevkiyat-tipleri" ? (
        <SevkiyatTipleri />
      ) : activeSlug === "varyant-tanimlari" ? (
        <VaryantTanimlari />
      ) : activeSlug === "proje-tanimlari" ? (
        <ProjeTanimlari />
      ) : activeSlug === "e-belge-seri-no-tanimlari" ? (
        <EBelgeSeriNoTanimlari />
      ) : (
        <Filtreler />
      )}
    </div>
  );
}
