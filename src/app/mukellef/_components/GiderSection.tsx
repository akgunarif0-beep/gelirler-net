"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { GiderEkle } from "./gider/GiderEkle";
import { GiderListesi } from "./gider/GiderListesi";
import { TedarikGideriEkle } from "./gider/TedarikGideriEkle";
import { TedarikGideriListesi } from "./gider/TedarikGideriListesi";
import { TopluGiderGirisi } from "./gider/TopluGiderGirisi";
import { Kategoriler } from "./stok/Kategoriler";

const TABS = [
  { slug: "gider-ekle", label: "Gider Ekle" },
  { slug: "toplu-gider-girisi", label: "Toplu Gider Girişi (AI)" },
  { slug: "gider-listesi", label: "Gider Listesi" },
  { slug: "tedarik-gideri-ekle", label: "Tedarik Gideri Ekle" },
  { slug: "tedarik-gideri-listesi", label: "Tedarik Gideri Listesi" },
  { slug: "gider-kategorileri", label: "Gider Kategorileri" },
];

const SUBTITLES: Record<string, string> = {
  "gider-ekle": "Ödeme, tutar, kategori ve proje bilgileriyle yeni bir gider kaydı oluşturun.",
  "toplu-gider-girisi": "Fiş/fatura fotoğraflarını yükleyin, yapay zeka tutar ve tedarikçi bilgisini önersin.",
  "gider-listesi": "Kaydettiğiniz tüm giderlerin dökümü.",
  "tedarik-gideri-ekle": "Nakliye, gümrük ve sigorta gibi mal maliyetine eklenecek giderleri alış faturalarına dağıtın.",
  "tedarik-gideri-listesi": "Alış faturalarına dağıtılmış tedarik giderlerinin listesi.",
  "gider-kategorileri": "Gider kategori ağacı: Gelir-Gider raporu giderleri bu kategorilere göre gruplar.",
};

export function GiderSection({ activeSlug = "gider-ekle" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Gider" subtitle={SUBTITLES[activeSlug] ?? SUBTITLES["gider-ekle"]} />
      <SubNavTabs basePath="/mukellef/gider" items={TABS} />

      {activeSlug === "toplu-gider-girisi" ? (
        <TopluGiderGirisi />
      ) : activeSlug === "gider-listesi" ? (
        <GiderListesi />
      ) : activeSlug === "tedarik-gideri-ekle" ? (
        <TedarikGideriEkle />
      ) : activeSlug === "tedarik-gideri-listesi" ? (
        <TedarikGideriListesi />
      ) : activeSlug === "gider-kategorileri" ? (
        <Kategoriler varsayilanTur="Gider" />
      ) : (
        <GiderEkle />
      )}
    </div>
  );
}
