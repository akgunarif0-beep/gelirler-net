"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { StokKartiEkle } from "./stok/StokKartiEkle";
import { StokKartiListesi } from "./stok/StokKartiListesi";
import { LotPartiListesi } from "./stok/LotPartiListesi";
import { Birimler } from "./stok/Birimler";
import { Depolar } from "./stok/Depolar";
import { FiyatListesi } from "./stok/FiyatListesi";
import { Kategoriler } from "./stok/Kategoriler";
import { Markalar } from "./stok/Markalar";
import { DepoHareketleri } from "./stok/DepoHareketleri";

const TABS = [
  { slug: "stok-karti-ekle", label: "Stok Kartı Ekle" },
  { slug: "stok-karti-listesi", label: "Stok Kartı Listesi" },
  { slug: "lot-parti-listesi", label: "Lot / Parti Listesi" },
  { slug: "birimler", label: "Birimler" },
  { slug: "depolar", label: "Depolar" },
  { slug: "depo-hareketleri", label: "Depo Hareketleri" },
  { slug: "fiyat-listesi", label: "Fiyat Listesi" },
  { slug: "kategoriler", label: "Kategoriler" },
  { slug: "markalar", label: "Markalar" },
];

const SUBTITLES: Record<string, string> = {
  "stok-karti-ekle": "Yeni bir ürün/hizmet stok kartı tanımlayın.",
  "stok-karti-listesi": "Tüm stok kartlarınızın dökümü ve hızlı miktar güncelleme.",
  "lot-parti-listesi": "Lot/parti takipli stok kartlarının parti bazlı stok durumu.",
  birimler: "Stok kartlarında kullanılacak birim setlerini ve birimleri yönetin.",
  depolar: "Stoklarınızın takip edildiği depo/şube tanımları.",
  "depo-hareketleri": "Stok girişi, çıkışı, transfer ve sayım düzeltmelerini kaydedin.",
  "fiyat-listesi": "Satış ve alış işlemlerinde kullanılacak fiyat listelerini yönetin.",
  kategoriler: "Stok kartlarını sınıflandırmak için hiyerarşik kategori ağacı.",
  markalar: "Stok kartlarında kullanılacak marka tanımları.",
};

export function StokSection({ activeSlug = "stok-karti-ekle" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Stok" subtitle={SUBTITLES[activeSlug] ?? SUBTITLES["stok-karti-ekle"]} />
      <SubNavTabs basePath="/mukellef/stok" items={TABS} />

      {activeSlug === "stok-karti-listesi" ? (
        <StokKartiListesi />
      ) : activeSlug === "lot-parti-listesi" ? (
        <LotPartiListesi />
      ) : activeSlug === "birimler" ? (
        <Birimler />
      ) : activeSlug === "depolar" ? (
        <Depolar />
      ) : activeSlug === "depo-hareketleri" ? (
        <DepoHareketleri />
      ) : activeSlug === "fiyat-listesi" ? (
        <FiyatListesi />
      ) : activeSlug === "kategoriler" ? (
        <Kategoriler />
      ) : activeSlug === "markalar" ? (
        <Markalar />
      ) : (
        <StokKartiEkle />
      )}
    </div>
  );
}
