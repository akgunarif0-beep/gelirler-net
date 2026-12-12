import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { SMMM_NAV, flattenNav } from "@/lib/nav-config";
import { getGenericModuleContent, GENERIC_CATEGORY_SLUGS } from "@/lib/module-content";
import { GenericModulePage } from "@/components/panel/GenericModulePage";
import { SmmmDashboard } from "../_components/SmmmDashboard";
import { MukelleflerimSection } from "../_components/MukelleflerimSection";
import { MukellefDetaySection } from "../_components/mukellefler/MukellefDetaySection";
import { GorevlerSection } from "../_components/GorevlerSection";
import { RaporlarSection } from "../_components/RaporlarSection";
import { EkipSection } from "../_components/EkipSection";
import { SettingsSection } from "../_components/SettingsSection";
import { DestekSection } from "../_components/DestekSection";
import { IletisimMerkeziSection } from "../_components/IletisimMerkeziSection";
import { AylikOdemeListesiSection } from "../_components/odeme/AylikOdemeListesiSection";
import { UzmanaSorSection } from "../_components/UzmanaSorSection";
import { OnerilerSection } from "../_components/OnerilerSection";
import { SikcaSorulanSorularSection } from "../_components/SikcaSorulanSorularSection";
import { YeniliklerSection } from "../_components/YeniliklerSection";
import { KontrolListesi } from "@/components/panel/KontrolListesi";

const smmmNavLookup = flattenNav(SMMM_NAV);

export default async function SmmmPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<{ talep?: string | string[] }>;
}) {
  const { slug = [] } = await params;
  const session = await getSession();
  if (!session) return null; // handled by layout redirect

  const [category, item] = slug;

  if (!category) return <SmmmDashboard session={session} />;

  // Kontrol Listesi / Aylık Ödeme Listesi gibi, GENERIC_CATEGORY_SLUGS
  // kapsamındaki kategoriler içinde özel bir bileşen gerektiren tekil
  // alt-sayfalar — generic tablo yedeğinden ÖNCE ele alınmalı.
  if (category === "vergi-beyanname" && item === "beyanname-kontrol") {
    return (
      <KontrolListesi
        title="Beyanname Kontrol"
        subtitle="Mükelleflerin beyanname gönderim durumunu kontrol edin."
        storageKeyPrefix="beyanname"
        types={["KDV", "Muhtasar ve Prim Hizmet", "Geçici Vergi", "Yıllık Gelir/Kurumlar", "Damga Vergisi"]}
      />
    );
  }
  if (category === "sgk" && item === "sgk-kontrol-listesi") {
    return (
      <KontrolListesi
        title="SGK Kontrol Listesi"
        subtitle="Mükelleflerin SGK aylık prim ve hizmet belgelerini (belge türü bazında) takip edin."
        storageKeyPrefix="sgk"
        types={["Aylık Prim ve Hizmet Belgesi", "İşe Giriş Bildirgesi", "İşten Çıkış Bildirgesi"]}
      />
    );
  }
  if (category === "odeme" && item === "aylik-odeme-listesi") {
    return <AylikOdemeListesiSection />;
  }

  switch (category) {
    case "mukelleflerim":
      return item ? <MukellefDetaySection mukellefId={item} /> : <MukelleflerimSection />;
    case "gorevler":
      return <GorevlerSection />;
    case "raporlar":
      return <RaporlarSection />;
    case "ekip":
      return <EkipSection />;
    case "ayarlar":
      return <SettingsSection activeSlug={item} />;
    case "iletisim-merkezi":
      return <IletisimMerkeziSection activeSlug={item} />;
    case "destek": {
      const { talep } = await searchParams;
      return <DestekSection session={session} talep={Array.isArray(talep) ? talep[0] : talep} />;
    }
    case "uzmana-sor":
      return <UzmanaSorSection />;
    case "oneriler":
      return <OnerilerSection />;
    case "sikca-sorulan-sorular":
      return <SikcaSorulanSorularSection />;
    case "yenilikler":
      return <YeniliklerSection />;
    default:
      break;
  }

  if (GENERIC_CATEGORY_SLUGS.includes(category)) {
    const categoryEntry = smmmNavLookup.get(category);
    if (!categoryEntry) notFound();
    const items = categoryEntry.category.items ?? [];

    if (!item) {
      const first = items[0];
      if (!first) notFound();
      redirect(`/smmm/${category}/${first.slug}`);
    }

    const entry = smmmNavLookup.get(`${category}/${item}`);
    if (!entry) notFound();

    const content = getGenericModuleContent(category, item);
    if (!content) notFound();

    return (
      <GenericModulePage
        key={`${category}/${item}`}
        title={entry.category.label}
        subtitle={entry.item?.label}
        basePath={`/smmm/${category}`}
        tabs={items.map((i) => ({ slug: i.slug, label: i.label }))}
        content={content}
      />
    );
  }

  notFound();
}
