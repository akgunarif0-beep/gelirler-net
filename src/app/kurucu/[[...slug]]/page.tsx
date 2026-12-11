import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { KURUCU_NAV } from "@/lib/nav-config";
import { KurucuDashboard } from "../_components/KurucuDashboard";
import { UsersSection } from "../_components/UsersSection";
import { LicensesSection } from "../_components/LicensesSection";
import { BillingSection } from "../_components/BillingSection";
import { NetworkSection } from "../_components/NetworkSection";
import { SectorsSection } from "../_components/SectorsSection";
import { SupportSection } from "../_components/SupportSection";
import { ReportsSection } from "../_components/ReportsSection";
import { SettingsSection } from "../_components/SettingsSection";
import { MarketManagementSection } from "../_components/MarketManagementSection";

const TABBED_CATEGORIES = new Set([
  "kullanicilar",
  "lisanslar",
  "abonelik-faturalama",
  "smmm-ymm-agi",
  "sektorler",
  "ayarlar",
]);

const FIRST_ITEM: Record<string, string> = Object.fromEntries(
  KURUCU_NAV.categories
    .filter((c) => c.slug && TABBED_CATEGORIES.has(c.slug) && (c.items?.length ?? 0) > 0)
    .map((c) => [c.slug, c.items![0].slug]),
);

export default async function KurucuPage({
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

  if (!category) return <KurucuDashboard session={session} />;

  if (!item && FIRST_ITEM[category]) {
    redirect(`/kurucu/${category}/${FIRST_ITEM[category]}`);
  }

  switch (category) {
    case "kullanicilar":
      return <UsersSection activeSlug={item} />;
    case "lisanslar":
      return <LicensesSection activeSlug={item} />;
    case "abonelik-faturalama":
      return <BillingSection activeSlug={item} />;
    case "smmm-ymm-agi":
      return <NetworkSection activeSlug={item} />;
    case "sektorler":
      return <SectorsSection activeSlug={item} />;
    case "market-yonetimi":
      return <MarketManagementSection />;
    case "destek": {
      const { talep } = await searchParams;
      return <SupportSection talep={Array.isArray(talep) ? talep[0] : talep} />;
    }
    case "raporlar":
      return <ReportsSection />;
    case "ayarlar":
      return <SettingsSection activeSlug={item ?? "genel"} />;
    default:
      notFound();
  }
}
