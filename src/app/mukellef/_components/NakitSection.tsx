"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { KasaVeBankalar } from "./nakit/KasaVeBankalar";
import { BankaBorclari } from "./nakit/BankaBorclari";
import { BankaEntegrasyonlari } from "./nakit/BankaEntegrasyonlari";
import { SanalPosEntegrasyonlari } from "./nakit/SanalPosEntegrasyonlari";

const TABS = [
  { slug: "kasa-ve-bankalar", label: "Kasa ve Bankalar" },
  { slug: "banka-borclari", label: "Banka Borçları" },
  { slug: "banka-entegrasyonlari", label: "Banka Entegrasyonları" },
  { slug: "sanal-pos-entegrasyonlari", label: "Sanal Pos Entegrasyonları" },
];

const SUBTITLES: Record<string, string> = {
  "kasa-ve-bankalar": "Kasalarınızı ve banka hesaplarınızı yönetin.",
  "banka-borclari": "Kredi, kredi kartı taksiti ve leasing borçlarınız; taksit planı, ödemeler ve gecikmeler.",
  "banka-entegrasyonlari": "Banka hesap hareketlerinizin otomatik çekilmesi için entegrasyon kurun.",
  "sanal-pos-entegrasyonlari": "Online tahsilat ve banka POS entegrasyonlarınızı yönetin.",
};

export function NakitSection({ activeSlug = "kasa-ve-bankalar" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Nakit" subtitle={SUBTITLES[activeSlug] ?? SUBTITLES["kasa-ve-bankalar"]} />
      <SubNavTabs basePath="/mukellef/nakit" items={TABS} />

      {activeSlug === "banka-borclari" ? (
        <BankaBorclari />
      ) : activeSlug === "banka-entegrasyonlari" ? (
        <BankaEntegrasyonlari />
      ) : activeSlug === "sanal-pos-entegrasyonlari" ? (
        <SanalPosEntegrasyonlari />
      ) : (
        <KasaVeBankalar />
      )}
    </div>
  );
}
