import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

/**
 * Gerçek kayıt olan kullanıcıların (bkz. /kayit-ol akışı,
 * src/app/actions/kayit.ts) ve lisans ödemelerinin (bkz. activateLicense,
 * src/app/actions/auth.ts) kalıcı deposu — yalnızca sunucu tarafında
 * çalışır (Server Action / Route Handler). "use client" bileşenlerine
 * import edilmemelidir.
 *
 * Bu tablolar (public.kullanicilar, public.odemeler) e-posta, VKN/TCKN,
 * telefon gibi kişisel veri içerir — bu yüzden plan_pricing'in aksine
 * anon/authenticated rollerine HİÇBİR GRANT verilmemiştir, yalnızca bu
 * modülün kullandığı admin istemci (SUPABASE_SECRET_KEY, service_role)
 * erişebilir.
 *
 * Supabase henüz yapılandırılmamışsa (SUPABASE_SECRET_KEY .env.local'de
 * yoksa) bu fonksiyonlar sessizce no-op/boş döner — kayıt/giriş akışının
 * bir veritabanı olmadan da (eski cookie tabanlı demo davranışıyla)
 * çalışmaya devam etmesi için.
 */

export type KayitRolu = "mukellef" | "smmm";

export interface KullaniciKaydi {
  email: string;
  adSoyadUnvan: string;
  rol: KayitRolu;
  hesapTuru: "sahis" | "tuzel";
  vknTckn: string | null;
  vergiDairesi: string | null;
  telefon: string | null;
  plan: string | null;
  trialStartedAt: string;
  licenseUntil: string | null;
  createdAt: string;
  /** Bu kaydın Supabase Auth'taki karşılığı (auth.users.id) — bkz.
   * verifyRegistration()'da supabaseAdmin.auth.admin.createUser(). */
  authUserId: string | null;
  /** aktif | pasif (giriş engellenir) | onay_bekliyor */
  durum: KullaniciDurumu;
  /** Sektörel hesaplar için sektör kodu (dovizci, kuyumcu …) */
  sektor: string | null;
  /** SMMM hesaplarında meslek unvanı (SMMM / YMM) */
  meslek: "SMMM" | "YMM" | null;
  kurucuNotu: string | null;
}

export type KullaniciDurumu = "aktif" | "pasif" | "onay_bekliyor";

export const KULLANICI_KOLONLARI =
  "email, ad_soyad_unvan, rol, hesap_turu, vkn_tckn, vergi_dairesi, telefon, plan, trial_started_at, license_until, created_at, auth_user_id, durum, sektor, meslek, kurucu_notu";

export interface KullaniciRow {
  email: string;
  ad_soyad_unvan: string;
  rol: KayitRolu;
  hesap_turu: "sahis" | "tuzel";
  vkn_tckn: string | null;
  vergi_dairesi: string | null;
  telefon: string | null;
  plan: string | null;
  trial_started_at: string;
  license_until: string | null;
  created_at: string;
  auth_user_id: string | null;
  durum?: KullaniciDurumu | null;
  sektor?: string | null;
  meslek?: "SMMM" | "YMM" | null;
  kurucu_notu?: string | null;
}

export function mapRow(row: KullaniciRow): KullaniciKaydi {
  return {
    email: row.email,
    adSoyadUnvan: row.ad_soyad_unvan,
    rol: row.rol,
    hesapTuru: row.hesap_turu,
    vknTckn: row.vkn_tckn,
    vergiDairesi: row.vergi_dairesi,
    telefon: row.telefon,
    plan: row.plan,
    trialStartedAt: row.trial_started_at,
    licenseUntil: row.license_until,
    createdAt: row.created_at,
    authUserId: row.auth_user_id,
    durum: row.durum ?? "aktif",
    sektor: row.sektor ?? null,
    meslek: row.meslek ?? null,
    kurucuNotu: row.kurucu_notu ?? null,
  };
}

/**
 * /kayit-ol/dogrula'da e-posta (+SMS) doğrulaması tamamlanınca çağrılır.
 * Yazma başarılıysa true döner. false dönerse kullanıcı giriş yapamaz (bkz.
 * login()), bu yüzden çağıran taraf hata gösterip bekleyen kaydı silmeden
 * tekrar denemeye izin vermelidir.
 */
export async function createKayit(input: {
  email: string;
  adSoyadUnvan: string;
  rol: KayitRolu;
  hesapTuru: "sahis" | "tuzel";
  vknTckn: string;
  vergiDairesi: string;
  telefon: string;
  /** Supabase Auth'ta az önce oluşturulan gerçek hesabın id'si — bkz.
   * verifyRegistration(). */
  authUserId: string;
}): Promise<boolean> {
  if (!isSupabaseAdminConfigured) return false;
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from("kullanicilar").upsert(
      {
        email: input.email.toLowerCase(),
        ad_soyad_unvan: input.adSoyadUnvan,
        rol: input.rol,
        hesap_turu: input.hesapTuru,
        vkn_tckn: input.vknTckn,
        vergi_dairesi: input.vergiDairesi,
        telefon: input.telefon,
        trial_started_at: new Date().toISOString(),
        auth_user_id: input.authUserId,
      },
      { onConflict: "email" },
    );
    if (error) {
      console.error("[kullanicilar] kayıt yazılamadı", error.message);
      return false;
    }
    return true;
  } catch {
    // Supabase'e ulaşılamadı — çağıran (verifyRegistration) kullanıcıya hata
    // gösterir; bekleyen kayıt silinmediği için tekrar denenebilir.
    return false;
  }
}

/** login() server action'ının e-postaya göre kayıtlı rolü/deneme-lisans
 * tarihlerini bulup kullanıcıyı doğrudan kendi paneline yönlendirebilmesi
 * için kullanılır. */
export async function getKayitByEmail(email: string): Promise<KullaniciKaydi | null> {
  if (!isSupabaseAdminConfigured) return null;
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("kullanicilar")
      .select(KULLANICI_KOLONLARI)
      .eq("email", email.toLowerCase())
      .maybeSingle();
    if (error || !data) return null;
    return mapRow(data as KullaniciRow);
  } catch {
    return null;
  }
}

/** getKayitByEmail gibi, ama "kayıt yok" (null) ile "sorgulanamadı"
 * (undefined: veritabanı hatası / yapılandırılmamış) ayrı döner — proxy,
 * geçici bir hatada kullanıcıyı yanlışlıkla oturumdan atmasın diye. */
export async function kayitSorgula(email: string): Promise<KullaniciKaydi | null | undefined> {
  if (!isSupabaseAdminConfigured) return undefined;
  try {
    const { data, error } = await createAdminClient()
      .from("kullanicilar")
      .select(KULLANICI_KOLONLARI)
      .eq("email", email.toLowerCase())
      .maybeSingle();
    if (error) return undefined;
    return data ? mapRow(data as KullaniciRow) : null;
  } catch {
    return undefined;
  }
}

/** SMS ile şifre sıfırlama için: bu cep numarasıyla kayıtlı hesaplar (en
 * fazla 2 — birden fazlaysa çağıran taraf belirsizliği ele alır).
 * @param telefon 5XXXXXXXXX biçiminde (bkz. normalizeTrMobile) */
export async function getKayitlarByTelefon(telefon: string): Promise<KullaniciKaydi[]> {
  if (!isSupabaseAdminConfigured) return [];
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("kullanicilar")
      .select(KULLANICI_KOLONLARI)
      .eq("telefon", telefon)
      .limit(2);
    if (error || !data) return [];
    return (data as KullaniciRow[]).map(mapRow);
  } catch {
    return [];
  }
}

/** Kurucu Paneli > Kullanıcılar / Lisanslar bölümlerinin gerçek kayıtları
 * gösterebilmesi için — bkz. /api/kurucu/kayitlar. */
export async function listKayitlar(): Promise<KullaniciKaydi[]> {
  if (!isSupabaseAdminConfigured) return [];
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("kullanicilar")
      .select(KULLANICI_KOLONLARI)
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return (data as KullaniciRow[]).map(mapRow);
  } catch {
    return [];
  }
}

/** Kurucu Paneli > Lisanslar > "Uzat": lisans bitiş tarihini (ve istenirse
 * planı) yönetici elle belirler. Deneme sürümündeki bir hesap bu şekilde
 * lisanslı hale gelir. */
export async function setKayitLisans(
  email: string,
  input: { licenseUntil: string; plan?: string },
): Promise<boolean> {
  if (!isSupabaseAdminConfigured) return false;
  try {
    const { data, error } = await createAdminClient()
      .from("kullanicilar")
      .update({ license_until: input.licenseUntil, ...(input.plan ? { plan: input.plan } : {}) })
      .eq("email", email.toLowerCase())
      .select("email");
    if (error) {
      console.error("[kullanicilar] lisans güncellenemedi", error.message);
      return false;
    }
    return (data ?? []).length === 1;
  } catch {
    return false;
  }
}

/** /lisans-satin-al'daki ödeme (mock) onaylandığında activateLicense()
 * tarafından çağrılır: kullanıcının planını ve 365 günlük lisans bitiş
 * tarihini kalıcı olarak günceller (rol de değiştirilmiş olabilir). */
export async function activateKayitLicense(
  email: string,
  input: { rol: KayitRolu; plan: string; licenseUntil: string },
): Promise<void> {
  if (!isSupabaseAdminConfigured) return;
  try {
    const supabase = createAdminClient();
    await supabase
      .from("kullanicilar")
      .update({ rol: input.rol, plan: input.plan, license_until: input.licenseUntil })
      .eq("email", email.toLowerCase());
  } catch {
    // sessizce yutulur — kullanıcının kendi oturumu (cookie'ler) yine de
    // aktifleşir, yalnızca admin panelindeki görünürlük gecikebilir.
  }
}

export interface OdemeKaydi {
  id: string;
  office: string;
  plan: string;
  tutar: number;
  yontem: string;
  donem: "aylik" | "yillik";
  createdAt: string;
}

interface OdemeRow {
  id: string;
  office: string;
  plan: string;
  tutar: number | string;
  yontem: string;
  donem: "aylik" | "yillik";
  created_at: string;
}

/** activateLicense() ödeme (mock) onaylandığında bir tahsilat kaydı
 * oluşturur — Kurucu Paneli > Abonelik & Faturalama > Ödemeler bunu okur
 * (bkz. /api/kurucu/odemeler). */
export async function recordOdeme(input: {
  email: string;
  plan: string;
  tutar: number;
  yontem?: string;
  donem?: "aylik" | "yillik";
}): Promise<void> {
  if (!isSupabaseAdminConfigured) return;
  try {
    const supabase = createAdminClient();
    const kayit = await getKayitByEmail(input.email);
    await supabase.from("odemeler").insert({
      email: input.email.toLowerCase(),
      office: kayit?.adSoyadUnvan ?? input.email,
      plan: input.plan,
      tutar: input.tutar,
      yontem: input.yontem ?? "Kredi Kartı",
      donem: input.donem ?? "aylik",
    });
  } catch {
    // sessizce yutulur
  }
}

export async function listOdemeler(): Promise<OdemeKaydi[]> {
  if (!isSupabaseAdminConfigured) return [];
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("odemeler")
      .select("id, office, plan, tutar, yontem, donem, created_at")
      .order("created_at", { ascending: false });
    if (error || !data) return [];
    return (data as OdemeRow[]).map((row) => ({
      id: row.id,
      office: row.office,
      plan: row.plan,
      tutar: Number(row.tutar),
      yontem: row.yontem,
      donem: row.donem,
      createdAt: row.created_at,
    }));
  } catch {
    return [];
  }
}
