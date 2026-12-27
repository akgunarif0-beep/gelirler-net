import { unstable_cache } from "next/cache";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

/**
 * ETBİS (Elektronik Ticaret Bilgi Sistemi) kaydı — sitenin alt bilgisinde gösterilen QR kodlu doğrulama logosu.
 * Kurucu Paneli > Ayarlar > Genel'den yüklenir; görsel veritabanında (sistem_ayarlari.etbis) tutulur ve
 * /api/etbis-logo adresinden sunulur. Alt bilgi okumaları önbelleklidir; kaydedince "etbis" etiketi tazelenir.
 */

export const ETBIS_ETIKET = "etbis";
const ANAHTAR = "etbis";
export const ETBIS_AZAMI_BAYT = 300 * 1024;

export interface EtbisKaydi {
  aktif: boolean;
  /** ETBİS doğrulama bağlantısı, ör. https://etbis.eticaret.gov.tr/sitedogrulama/XXXXXXXX */
  link: string;
  /** data:image/...;base64,... */
  gorsel: string;
  guncelleme: string;
}

export interface EtbisGorunum {
  aktif: boolean;
  link: string;
  gorselVar: boolean;
  surum: string;
}

async function hamOku(): Promise<EtbisKaydi | null> {
  if (!isSupabaseAdminConfigured) return null;
  try {
    const { data, error } = await createAdminClient().from("sistem_ayarlari").select("deger, updated_at").eq("anahtar", ANAHTAR).maybeSingle();
    if (error || !data) return null;
    const d = (data.deger ?? {}) as Partial<EtbisKaydi>;
    return { aktif: Boolean(d.aktif), link: String(d.link ?? ""), gorsel: String(d.gorsel ?? ""), guncelleme: String(data.updated_at ?? "") };
  } catch {
    return null;
  }
}

/** Alt bilgi için (görsel hariç) — önbellekli. */
export const etbisGorunum = unstable_cache(
  async (): Promise<EtbisGorunum | null> => {
    const k = await hamOku();
    if (!k) return null;
    return { aktif: k.aktif, link: k.link, gorselVar: Boolean(k.gorsel), surum: String(new Date(k.guncelleme).getTime() || 0) };
  },
  ["etbis-gorunum"],
  { tags: [ETBIS_ETIKET], revalidate: 3600 },
);

/** /api/etbis-logo için görsel — önbellekli. */
export const etbisGorsel = unstable_cache(
  async (): Promise<{ mime: string; base64: string } | null> => {
    const k = await hamOku();
    const m = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(k?.gorsel ?? "");
    return m ? { mime: m[1], base64: m[2] } : null;
  },
  ["etbis-gorsel"],
  { tags: [ETBIS_ETIKET], revalidate: 3600 },
);

/** Kurucu ekranı için tam kayıt (önbelleksiz). */
export async function etbisKaydiOku(): Promise<EtbisKaydi | null> {
  return hamOku();
}

export function etbisLinkGecerli(link: string): boolean {
  try {
    const u = new URL(link);
    return u.protocol === "https:" && (u.hostname === "eticaret.gov.tr" || u.hostname.endsWith(".eticaret.gov.tr") || u.hostname.endsWith(".gov.tr"));
  } catch {
    return false;
  }
}

/** ETBİS'in verdiği HTML kodundan bağlantıyı ve QR görselini çıkarır. */
export function etbisKodunuCoz(html: string): { link: string; gorsel: string } {
  const link = /href\s*=\s*["']([^"']+)["']/i.exec(html)?.[1]?.trim() ?? "";
  const gorsel = /src\s*=\s*["'](data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=\s]+)["']/i.exec(html)?.[1]?.replace(/\s+/g, "").replace("image/jpg", "image/jpeg") ?? "";
  return { link, gorsel };
}

export async function etbisKaydet(k: Omit<EtbisKaydi, "guncelleme">, kim: string): Promise<{ ok: true } | { ok: false; hata: string }> {
  if (!isSupabaseAdminConfigured) return { ok: false, hata: "Veritabanı bağlantısı yapılandırılmamış." };
  const { error } = await createAdminClient()
    .from("sistem_ayarlari")
    .upsert({ anahtar: ANAHTAR, deger: { aktif: k.aktif, link: k.link, gorsel: k.gorsel }, updated_at: new Date().toISOString(), updated_by: kim });
  return error ? { ok: false, hata: error.message } : { ok: true };
}
