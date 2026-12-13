import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

/**
 * Müşteri panellerinin işlem günlüğü (Ayarlar > Sistem Logları) —
 * public.sistem_loglari. Yalnızca sunucuda çalışır.
 */

export interface SistemLogGirdisi {
  modul: string;
  islem: string;
  islemId?: string;
  aciklama?: string;
}

export interface SistemLogKaydi extends SistemLogGirdisi {
  id: number;
  zaman: string;
  kullaniciEmail: string | null;
  kullaniciAdi: string | null;
  kullaniciTipi: string | null;
  ip: string | null;
}

const kisalt = (s: string | undefined | null, n: number) => (s ? String(s).slice(0, n) : null);

export async function sistemLoguYaz(
  hesap: { email: string; panel: string; kullaniciAdi?: string | null; kullaniciTipi?: string | null; ip?: string | null },
  girdiler: SistemLogGirdisi[],
): Promise<void> {
  if (!isSupabaseAdminConfigured || girdiler.length === 0) return;
  const satirlar = girdiler.slice(0, 50).map((g) => ({
    hesap_email: hesap.email.toLowerCase(),
    panel: hesap.panel,
    kullanici_email: hesap.email.toLowerCase(),
    kullanici_adi: kisalt(hesap.kullaniciAdi, 120),
    kullanici_tipi: kisalt(hesap.kullaniciTipi, 40),
    ip: kisalt(hesap.ip, 64),
    modul: kisalt(g.modul, 60) ?? "Genel",
    islem: kisalt(g.islem, 80) ?? "İşlem",
    islem_id: kisalt(g.islemId, 80),
    aciklama: kisalt(g.aciklama, 300),
  }));
  const { error } = await createAdminClient().from("sistem_loglari").insert(satirlar);
  if (error) console.error("[sistem-log] yazılamadı", error.message);
}

export async function sistemLoglariniOku(email: string, panel: string, limit = 500): Promise<SistemLogKaydi[]> {
  if (!isSupabaseAdminConfigured) return [];
  const { data, error } = await createAdminClient()
    .from("sistem_loglari")
    .select("id, zaman, kullanici_email, kullanici_adi, kullanici_tipi, ip, modul, islem, islem_id, aciklama")
    .eq("hesap_email", email.toLowerCase())
    .eq("panel", panel)
    .order("zaman", { ascending: false })
    .limit(Math.min(Math.max(limit, 1), 2000));
  if (error) {
    console.error("[sistem-log] okunamadı", error.message);
    return [];
  }
  return (data ?? []).map((r) => ({
    id: Number(r.id),
    zaman: r.zaman,
    kullaniciEmail: r.kullanici_email,
    kullaniciAdi: r.kullanici_adi,
    kullaniciTipi: r.kullanici_tipi,
    ip: r.ip,
    modul: r.modul,
    islem: r.islem,
    islemId: r.islem_id ?? undefined,
    aciklama: r.aciklama ?? undefined,
  }));
}

/** Bir yıldan eski kayıtları siler (giriş sırasında ara ara çağrılır). */
export async function eskiSistemLoglariniTemizle(email: string): Promise<void> {
  if (!isSupabaseAdminConfigured) return;
  const sinir = new Date(Date.now() - 365 * 86_400_000).toISOString();
  await createAdminClient().from("sistem_loglari").delete().eq("hesap_email", email.toLowerCase()).lt("zaman", sinir);
}
