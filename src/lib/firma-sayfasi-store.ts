import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { FirmaSayfasiAyari } from "@/lib/firma-sayfasi";

/** public.firma_sayfalari — yalnızca sunucuda. */

interface Satir {
  email: string;
  slug: string;
  yayinda: boolean;
  hakkimizda: string | null;
  vergi_goster: boolean;
  banka_goster: boolean;
}

const cevir = (r: Satir): FirmaSayfasiAyari & { email: string } => ({
  email: r.email,
  slug: r.slug,
  yayinda: r.yayinda,
  hakkimizda: r.hakkimizda ?? "",
  vergiGoster: r.vergi_goster,
  bankaGoster: r.banka_goster,
});

export async function firmaSayfasiByEmail(email: string) {
  if (!isSupabaseAdminConfigured) return null;
  const { data, error } = await createAdminClient()
    .from("firma_sayfalari")
    .select("email, slug, yayinda, hakkimizda, vergi_goster, banka_goster")
    .eq("email", email.toLowerCase())
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? cevir(data as Satir) : null;
}

export async function firmaSayfasiBySlug(slug: string) {
  if (!isSupabaseAdminConfigured) return null;
  const { data, error } = await createAdminClient()
    .from("firma_sayfalari")
    .select("email, slug, yayinda, hakkimizda, vergi_goster, banka_goster")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? cevir(data as Satir) : null;
}

export async function firmaSayfasiKaydet(
  email: string,
  ayar: FirmaSayfasiAyari,
): Promise<{ ok: true } | { ok: false; hata: "slug-dolu" | "sunucu" }> {
  const { error } = await createAdminClient()
    .from("firma_sayfalari")
    .upsert(
      {
        email: email.toLowerCase(),
        slug: ayar.slug,
        yayinda: ayar.yayinda,
        hakkimizda: ayar.hakkimizda || null,
        vergi_goster: ayar.vergiGoster,
        banka_goster: ayar.bankaGoster,
        guncelleme: new Date().toISOString(),
      },
      { onConflict: "email" },
    );
  if (error) {
    if (error.code === "23505") return { ok: false, hata: "slug-dolu" };
    console.error("[firma-sayfasi] kaydedilemedi", error.message);
    return { ok: false, hata: "sunucu" };
  }
  return { ok: true };
}
