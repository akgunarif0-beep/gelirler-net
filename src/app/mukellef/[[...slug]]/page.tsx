import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { readPlanPricing } from "@/lib/plan-pricing-store";
import { getKayitByEmail } from "@/lib/kullanicilar-store";
import { MUKELLEF_NAV, flattenNav } from "@/lib/nav-config";
import { getGenericModuleContent, GENERIC_CATEGORY_SLUGS } from "@/lib/module-content";
import { getDocumentModule } from "@/lib/document-modules";
import { GenericModulePage } from "@/components/panel/GenericModulePage";
import { DocumentListPage } from "@/components/panel/DocumentListPage";
import { DocumentCreateForm } from "@/components/panel/DocumentCreateForm";
import { MukellefDashboard } from "../_components/MukellefDashboard";
import { SettingsSection } from "../_components/SettingsSection";
import { DestekSection } from "../_components/DestekSection";
import { PaketlerSection } from "../_components/PaketlerSection";
import { ReportsSection } from "../_components/ReportsSection";
import { KullaniciSection } from "../_components/KullaniciSection";
import { PersonelSection } from "../_components/PersonelSection";
import { BordroSection } from "../_components/bordro/BordroSection";
import { EBelgeKontorPage } from "../_components/EBelgeKontorPage";
import { TanimlarSection } from "../_components/TanimlarSection";
import { GiderSection } from "../_components/GiderSection";
import { NakitSection } from "../_components/NakitSection";
import { UretimSection } from "../_components/UretimSection";
import { URETIM_SLUGLARI } from "@/lib/uretim";
import { CekSenetSection } from "../_components/CekSenetSection";
import { SiparisSection } from "../_components/SiparisSection";
import { TeklifSection } from "../_components/TeklifSection";
import { MusteriTedarikciSection } from "../_components/MusteriTedarikciSection";
import { StokSection } from "../_components/StokSection";
import { UrunHizmetSection, DepoSection } from "../_components/UrunHizmetSection";
import { BelgelerimSection } from "../_components/BelgelerimSection";
import { BeyannamelerimSection } from "../_components/BeyannamelerimSection";
import { OdemelerSection } from "../_components/OdemelerSection";
import { DanismanimSection } from "../_components/DanismanimSection";
import { SgkSection } from "../_components/SgkSection";

const mukellefNavLookup = flattenNav(MUKELLEF_NAV);
const MUKELLEF_GENERIC_SLUGS = new Set(GENERIC_CATEGORY_SLUGS);

export default async function MukellefPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<{ talep?: string | string[] }>;
}) {
  const { slug = [] } = await params;
  const session = await getSession();
  if (!session) return null; // handled by layout redirect

  const [category, item, sub] = slug;

  if (!category) return <MukellefDashboard session={session} />;

  switch (category) {
    case "ayarlar":
      if (item) {
        const validAyarlarSlugs = new Set([
          "genel",
          "firma-bilgileri",
          "e-fatura-basvurusu",
          "e-fatura-entegrator-ayarlari",
          "e-arsiv-entegrasyonu",
          "e-ticaret-entegrasyonlari",
          "kargo-entegrasyonu",
          "sms-ayarlari",
          "market",
          "iceri-aktarma",
          "disari-aktarma",
          "sistem-loglari",
        ]);
        if (!validAyarlarSlugs.has(item)) notFound();
      }
      return <SettingsSection activeSlug={item ?? "genel"} />;
    case "raporlar":
      if (item) {
        const validRaporSlugs = new Set([
          "kasa-banka-raporu",
          "satis-raporu",
          "stoktaki-urunler-raporu",
          "stok-hareket-raporu",
          "siparis-hareket-raporu",
          "kdv-raporu",
          "proje-raporu",
          "cari-yaslandirma-raporu",
          "gelir-gider-raporu",
        ]);
        if (!validRaporSlugs.has(item)) notFound();
      }
      return <ReportsSection activeSlug={item ?? "kasa-banka-raporu"} />;
    case "kullanici":
      if (item) {
        const validKullaniciSlugs = new Set(["kullanici-ekle", "kullanici-listesi", "bayilik-basvurulari"]);
        if (!validKullaniciSlugs.has(item)) notFound();
      }
      return <KullaniciSection activeSlug={item ?? "kullanici-ekle"} />;
    case "personel":
      if (item) {
        const validPersonelSlugs = new Set(["personel-ekle", "personel-listesi"]);
        if (!validPersonelSlugs.has(item)) notFound();
      }
      return <PersonelSection activeSlug={item ?? "personel-ekle"} />;
    case "bordro":
      if (item) {
        const validBordroSlugs = new Set(["bordrolar", "ucret-hesap-pusulasi", "kep-ile-gonderim"]);
        if (!validBordroSlugs.has(item)) notFound();
      }
      return <BordroSection activeSlug={item ?? "bordrolar"} />;
    case "tanimlar":
      if (item) {
        const validTanimlarSlugs = new Set([
          "filtreler",
          "vergiler",
          "tekrarlanan-gorevler",
          "yazdirma-sablonlari",
          "tanimli-notlar",
          "reklam-vitrin",
          "sevkiyat-tipleri",
          "varyant-tanimlari",
          "proje-tanimlari",
          "e-belge-seri-no-tanimlari",
        ]);
        if (!validTanimlarSlugs.has(item)) notFound();
      }
      return <TanimlarSection activeSlug={item ?? "filtreler"} />;
    case "gider":
      if (item) {
        const validGiderSlugs = new Set([
          "gider-ekle",
          "toplu-gider-girisi",
          "gider-listesi",
          "tedarik-gideri-ekle",
          "tedarik-gideri-listesi",
          "gider-kategorileri",
        ]);
        if (!validGiderSlugs.has(item)) notFound();
      }
      return <GiderSection activeSlug={item ?? "gider-ekle"} />;
    case "uretim":
      if (item && !(URETIM_SLUGLARI as readonly string[]).includes(item)) notFound();
      if (sub) notFound();
      return <UretimSection activeSlug={item ?? "maliyet-analizi"} />;
    case "nakit":
      if (item) {
        const validNakitSlugs = new Set(["kasa-ve-bankalar", "banka-borclari", "banka-entegrasyonlari", "sanal-pos-entegrasyonlari"]);
        if (!validNakitSlugs.has(item)) notFound();
      }
      return <NakitSection activeSlug={item ?? "kasa-ve-bankalar"} />;
    case "cek-senet":
      if (item) {
        const validCekSenetSlugs = new Set(["cekler", "senetler"]);
        if (!validCekSenetSlugs.has(item)) notFound();
      }
      return <CekSenetSection activeSlug={item ?? "cekler"} />;
    case "siparis":
      if (item) {
        const validSiparisSlugs = new Set(["siparis-olustur", "siparis-listesi", "eticaret-siparisleri"]);
        if (!validSiparisSlugs.has(item)) notFound();
      }
      return <SiparisSection activeSlug={item ?? "siparis-olustur"} />;
    case "teklif":
      if (item) {
        const validTeklifSlugs = new Set(["teklif-olustur", "teklif-listesi"]);
        if (!validTeklifSlugs.has(item)) notFound();
      }
      return <TeklifSection activeSlug={item ?? "teklif-olustur"} />;
    case "musteri-tedarikci":
      if (item) {
        const validMusteriTedarikciSlugs = new Set(["cari-ekle", "musteriler", "tedarikciler"]);
        if (!validMusteriTedarikciSlugs.has(item)) notFound();
      }
      return <MusteriTedarikciSection activeSlug={item ?? "cari-ekle"} />;
    case "stok":
      if (item) {
        const validStokSlugs = new Set([
          "stok-karti-ekle",
          "stok-karti-listesi",
          "lot-parti-listesi",
          "birimler",
          "depolar",
          "depo-hareketleri",
          "fiyat-listesi",
          "kategoriler",
          "markalar",
        ]);
        if (!validStokSlugs.has(item)) notFound();
      }
      return <StokSection activeSlug={item ?? "stok-karti-ekle"} />;
    case "urun-hizmet":
      if (item && !new Set(["urunler", "hizmetler", "urun-hareketleri", "kategoriler"]).has(item)) notFound();
      if (sub) notFound();
      return <UrunHizmetSection activeSlug={item ?? "urunler"} />;
    case "depo":
      if (item && !new Set(["depolar", "depo-hareketleri"]).has(item)) notFound();
      if (sub) notFound();
      return <DepoSection activeSlug={item ?? "depolar"} />;
    case "belgelerim":
      if (item) {
        const validBelgelerimSlugs = new Set(["danismandan-gelenler", "yuklediklerim"]);
        if (!validBelgelerimSlugs.has(item)) notFound();
      }
      return <BelgelerimSection activeSlug={item ?? "danismandan-gelenler"} />;
    case "beyannamelerim":
      if (item) {
        const validBeyannamelerimSlugs = new Set([
          "kdv",
          "muhtasar-prim-hizmet",
          "gecici-vergi",
          "yillik-gelir-kurumlar-vergisi",
        ]);
        if (!validBeyannamelerimSlugs.has(item)) notFound();
      }
      return <BeyannamelerimSection activeSlug={item ?? "kdv"} />;
    case "faturalarim":
      // Eski "Faturalarım" menüsü kaldırıldı; e-Fatura / e-Arşiv sayfaları ile
      // aynı işi gördüğü için eski bağlantılar oraya yönlendirilir.
      redirect(
        item === "giden-faturalar"
          ? "/mukellef/e-faturalar/giden-e-faturalar"
          : item === "e-arsiv-faturalari"
            ? "/mukellef/e-arsiv-faturalari/giden-e-arsiv-faturalari"
            : "/mukellef/e-faturalar/gelen-e-faturalar",
      );
    case "odemelerim":
      return <OdemelerSection />;
    case "danismanim":
      return <DanismanimSection />;
    case "sgk-bildirgelerim":
      return <SgkSection />;
    case "destek": {
      const { talep } = await searchParams;
      return <DestekSection session={session} talep={Array.isArray(talep) ? talep[0] : talep} />;
    }
    case "paketler": {
      const [fiyatlar, kayit] = await Promise.all([
        readPlanPricing(),
        session.isKurucu ? Promise.resolve(null) : getKayitByEmail(session.email).catch(() => null),
      ]);
      return (
        <PaketlerSection
          fiyatlar={fiyatlar}
          aktifPlan={kayit?.plan ?? null}
          lisansBitis={kayit?.licenseUntil ?? session.licenseUntil ?? null}
          denemeBaslangic={kayit?.trialStartedAt ?? session.trialStartedAt ?? null}
        />
      );
    }
    case "e-belge-kontor":
      return <EBelgeKontorPage />;
    default:
      break;
  }

  if (MUKELLEF_GENERIC_SLUGS.has(category)) {
    const categoryEntry = mukellefNavLookup.get(category);
    if (!categoryEntry) notFound();
    const items = categoryEntry.category.items ?? [];

    if (!item) {
      const first = items[0];
      if (!first) notFound();
      redirect(`/mukellef/${category}/${first.slug}`);
    }

    const entry = mukellefNavLookup.get(`${category}/${item}`);
    if (!entry) notFound();

    const docModule = getDocumentModule(category, item);
    if (docModule) {
      if (sub === "yeni" || sub === "duzenle") {
        if (!docModule.createForm) notFound();
        const duzenleId = sub === "duzenle" ? slug[3] : undefined;
        if (sub === "duzenle" && !duzenleId) notFound();
        return (
          <DocumentCreateForm
            key={duzenleId ?? "yeni"}
            config={docModule}
            listTitle={entry.item?.label ?? entry.category.label}
            listHref={`/mukellef/${category}/${item}`}
            duzenleId={duzenleId}
          />
        );
      }
      if (sub) notFound();
      return (
        <DocumentListPage
          key={`${category}/${item}`}
          config={docModule}
          title={entry.category.label}
          subtitle={entry.item?.label}
          basePath={`/mukellef/${category}`}
          itemSlug={item}
          tabs={items.map((i) => ({ slug: i.slug, label: i.label }))}
        />
      );
    }

    if (sub) notFound();

    const content = getGenericModuleContent(category, item);
    if (!content) notFound();

    return (
      <GenericModulePage
        key={`${category}/${item}`}
        kayitAnahtari={`${category}/${item}`}
        title={entry.category.label}
        subtitle={entry.item?.label}
        basePath={`/mukellef/${category}`}
        tabs={items.map((i) => ({ slug: i.slug, label: i.label }))}
        content={content}
      />
    );
  }

  notFound();
}
