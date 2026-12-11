"use client";

import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { GenelAyarlar } from "./settings/GenelAyarlar";
import { FirmaBilgileriTab } from "./settings/FirmaBilgileri";
import { EFaturaBasvurusuTab } from "./settings/EFaturaBasvurusu";
import { EFaturaEntegratorAyarlariTab } from "./settings/EFaturaEntegratorAyarlari";
import { EArsivEntegrasyonuTab } from "./settings/EArsivEntegrasyonu";
import { EticaretEntegrasyonlariTab } from "./settings/EticaretEntegrasyonlari";
import { KargoEntegrasyonlariTab } from "./settings/KargoEntegrasyonlari";
import { SmsAyarlariTab } from "./settings/SmsAyarlari";
import { MarketTab } from "./settings/Market";
import { IceriAktarmaTab } from "./settings/IceriAktarma";
import { DisariAktarmaTab } from "./settings/DisariAktarma";
import { SistemLoglariTab } from "./settings/SistemLoglari";

export function SettingsSection({ activeSlug = "genel" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Ayarlar" subtitle="Genel ayarlar, firma bilgileri, market, içeri/dışarı aktarma ve sistem logları" />
      <SubNavTabs
        basePath="/mukellef/ayarlar"
        items={[
          { slug: "genel", label: "Genel" },
          { slug: "firma-bilgileri", label: "Firma Bilgileri" },
          { slug: "e-fatura-basvurusu", label: "E-Fatura Başvurusu" },
          { slug: "e-fatura-entegrator-ayarlari", label: "E-Fatura Entegratör Ayarları" },
          { slug: "e-arsiv-entegrasyonu", label: "E-Arşiv Entegrasyonu" },
          { slug: "e-ticaret-entegrasyonlari", label: "E-Ticaret Entegrasyonları" },
          { slug: "kargo-entegrasyonu", label: "Kargo Entegrasyonu" },
          { slug: "sms-ayarlari", label: "SMS Ayarları" },
          { slug: "market", label: "Market" },
          { slug: "iceri-aktarma", label: "İçeri Aktarma" },
          { slug: "disari-aktarma", label: "Dışarı Aktarma" },
          { slug: "sistem-loglari", label: "Sistem Logları" },
        ]}
      />

      {activeSlug === "firma-bilgileri" ? (
        <FirmaBilgileriTab />
      ) : activeSlug === "e-fatura-basvurusu" ? (
        <EFaturaBasvurusuTab />
      ) : activeSlug === "e-fatura-entegrator-ayarlari" ? (
        <EFaturaEntegratorAyarlariTab />
      ) : activeSlug === "e-arsiv-entegrasyonu" ? (
        <EArsivEntegrasyonuTab />
      ) : activeSlug === "e-ticaret-entegrasyonlari" ? (
        <EticaretEntegrasyonlariTab />
      ) : activeSlug === "kargo-entegrasyonu" ? (
        <KargoEntegrasyonlariTab />
      ) : activeSlug === "sms-ayarlari" ? (
        <SmsAyarlariTab />
      ) : activeSlug === "market" ? (
        <MarketTab />
      ) : activeSlug === "iceri-aktarma" ? (
        <IceriAktarmaTab />
      ) : activeSlug === "disari-aktarma" ? (
        <DisariAktarmaTab />
      ) : activeSlug === "sistem-loglari" ? (
        <SistemLoglariTab />
      ) : (
        <GenelAyarlar />
      )}
    </div>
  );
}
