import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { firmaSayfasiBySlug } from "@/lib/firma-sayfasi-store";
import { getPanelVerisi } from "@/lib/panel-veri-store";
import { SLUG_DESENI } from "@/lib/firma-sayfasi";
import { waNumara } from "@/lib/whatsapp";
import type { FirmaBilgileriData } from "@/lib/mukellef-store";
import { FirmaSayfasiGorunum } from "./FirmaSayfasiGorunum";

/**
 * Herkese açık firma tanıtım sayfası. Mükellef, Ayarlar > Firma Bilgileri'nde
 * sayfayı yayına aldığında bu adreste firma bilgileri (panelde kayıtlı
 * güncel haliyle) gösterilir. Yayında değilse 404 döner.
 */

export const dynamic = "force-dynamic";

async function veriGetir(slug: string) {
  if (!SLUG_DESENI.test(slug)) return null;
  const ayar = await firmaSayfasiBySlug(slug).catch(() => null);
  if (!ayar?.yayinda) return null;
  const panel = await getPanelVerisi(ayar.email, "mukellef").catch(() => null);
  const firma = (panel?.veri?.firmaBilgileri ?? null) as Partial<FirmaBilgileriData> | null;
  if (!firma?.unvan) return null;
  const genel = (panel?.veri?.genelAyarlar ?? {}) as { logoDataUrl?: string; whatsapp?: { numara?: string; firmaSayfasindaGoster?: boolean } };
  const wa = genel.whatsapp?.firmaSayfasindaGoster === false ? null : waNumara(genel.whatsapp?.numara);
  return {
    ayar,
    firma,
    logo: typeof genel.logoDataUrl === "string" && genel.logoDataUrl.startsWith("data:image/") ? genel.logoDataUrl : "",
    whatsapp: wa ?? "",
  };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const v = await veriGetir(slug);
  if (!v) return { title: "Firma bulunamadı" };
  return {
    title: `${v.firma.unvan} | Firma Tanıtım`,
    description: v.ayar.hakkimizda?.slice(0, 160) || `${v.firma.unvan} iletişim ve firma bilgileri.`,
  };
}

export default async function FirmaTanitimSayfasi({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const v = await veriGetir(slug);
  if (!v) notFound();
  return <FirmaSayfasiGorunum ayar={v.ayar} firma={v.firma} logo={v.logo} whatsapp={v.whatsapp} />;
}
