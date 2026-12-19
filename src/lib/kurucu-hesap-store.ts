import { createHash, randomBytes } from "node:crypto";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  KULLANICI_KOLONLARI,
  mapRow,
  type KayitRolu,
  type KullaniciDurumu,
  type KullaniciKaydi,
  type KullaniciRow,
} from "@/lib/kullanicilar-store";

/**
 * Kurucu Paneli'nin gerçek hesaplar üzerindeki yönetim işlemleri — yalnızca
 * sunucuda, yetki kontrolü yapılmış Server Action'lardan çağrılır (bkz.
 * src/app/actions/kurucu-hesap.ts). "use client" dosyalarına import edilmez.
 */

export const KONTOR_URUNLERI = {
  "efatura-kontor": "E-Belge Kontörü",
  "sms-kontor": "SMS Kontörü",
} as const;
export type KontorUrunu = keyof typeof KONTOR_URUNLERI;

export interface HesapOzeti extends KullaniciKaydi {
  kontor: Record<KontorUrunu, number>;
  sonGiris: string | null;
  emailOnayli: boolean;
}

const db = () => createAdminClient();

function kontorOku(veri: unknown): Record<KontorUrunu, number> {
  const b = (veri as { kontorBalances?: Record<string, unknown> } | null)?.kontorBalances ?? {};
  return {
    "efatura-kontor": Number(b["efatura-kontor"]) || 0,
    "sms-kontor": Number(b["sms-kontor"]) || 0,
  };
}

/** Tüm hesaplar + mükellef panellerindeki kontör bakiyeleri. Okunamazsa null. */
export async function hesaplariListele(): Promise<HesapOzeti[] | null> {
  if (!isSupabaseAdminConfigured) return [];
  const [kayitlar, veriler] = await Promise.all([
    db().from("kullanicilar").select(KULLANICI_KOLONLARI).order("created_at", { ascending: false }),
    db().from("panel_verileri").select("email, veri->kontorBalances").eq("panel", "mukellef"),
  ]);
  if (kayitlar.error || !kayitlar.data) {
    console.error("[kurucu-hesap] hesaplar okunamadı", kayitlar.error?.message);
    return null;
  }
  const kontorlar = new Map<string, Record<KontorUrunu, number>>();
  for (const v of (veriler.data ?? []) as { email: string; kontorBalances?: unknown }[]) {
    kontorlar.set(v.email, kontorOku({ kontorBalances: v.kontorBalances }));
  }
  return (kayitlar.data as KullaniciRow[]).map((r) => ({
    ...mapRow(r),
    kontor: kontorlar.get(r.email) ?? { "efatura-kontor": 0, "sms-kontor": 0 },
    sonGiris: null,
    emailOnayli: true,
  }));
}

export async function hesapGetir(email: string): Promise<KullaniciKaydi | null> {
  const { data } = await db().from("kullanicilar").select(KULLANICI_KOLONLARI).eq("email", email.toLowerCase()).maybeSingle();
  return data ? mapRow(data as KullaniciRow) : null;
}

/** Ayrıntı: kayıt + kontör + Supabase Auth bilgisi + ödemeler. */
export async function hesapDetayi(email: string) {
  const kayit = await hesapGetir(email);
  if (!kayit) return null;
  const [veri, odemeler, auth] = await Promise.all([
    db().from("panel_verileri").select("veri->kontorBalances, updated_at").eq("email", kayit.email).eq("panel", kayit.rol).maybeSingle(),
    db().from("odemeler").select("id, plan, tutar, yontem, donem, created_at").eq("email", kayit.email).order("created_at", { ascending: false }).limit(20),
    kayit.authUserId ? db().auth.admin.getUserById(kayit.authUserId) : Promise.resolve(null),
  ]);
  const v = veri.data as { kontorBalances?: unknown; updated_at?: string } | null;
  const u = auth && "data" in auth ? auth.data.user : null;
  return {
    kayit,
    kontor: kontorOku({ kontorBalances: v?.kontorBalances }),
    panelGuncelleme: v?.updated_at ?? null,
    sonGiris: u?.last_sign_in_at ?? null,
    emailOnayli: Boolean(u?.email_confirmed_at),
    odemeler: (odemeler.data ?? []).map((o) => ({
      id: String(o.id),
      plan: String(o.plan),
      tutar: Number(o.tutar),
      yontem: String(o.yontem),
      donem: String(o.donem),
      tarih: String(o.created_at),
    })),
  };
}

export interface HesapGuncelleme {
  adSoyadUnvan?: string;
  email?: string;
  telefon?: string | null;
  vknTckn?: string | null;
  vergiDairesi?: string | null;
  hesapTuru?: "sahis" | "tuzel";
  rol?: KayitRolu;
  plan?: string | null;
  sektor?: string | null;
  meslek?: "SMMM" | "YMM" | null;
  kurucuNotu?: string | null;
  durum?: KullaniciDurumu;
  licenseUntil?: string | null;
}

/**
 * Hesabı günceller. E-posta değişirse Supabase Auth hesabı ve hesaba bağlı
 * tüm tablolar (panel verisi, firma sayfası, ödemeler, destek, loglar) yeni
 * adrese taşınır.
 */
export async function hesapGuncelle(
  email: string,
  g: HesapGuncelleme,
): Promise<{ ok: true; email: string } | { ok: false; hata: string }> {
  const kayit = await hesapGetir(email);
  if (!kayit) return { ok: false, hata: "Hesap bulunamadı." };
  const eski = kayit.email;
  const yeni = g.email?.trim().toLowerCase();
  const emailDegisti = Boolean(yeni && yeni !== eski);

  if (emailDegisti) {
    const varMi = await hesapGetir(yeni!);
    if (varMi) return { ok: false, hata: "Bu e-posta adresi başka bir hesapta kayıtlı." };
    if (kayit.authUserId) {
      const { error } = await db().auth.admin.updateUserById(kayit.authUserId, { email: yeni, email_confirm: true });
      if (error) return { ok: false, hata: `Giriş hesabı güncellenemedi: ${error.message}` };
    }
  }

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (g.adSoyadUnvan !== undefined) patch.ad_soyad_unvan = g.adSoyadUnvan.trim();
  if (emailDegisti) patch.email = yeni;
  if (g.telefon !== undefined) patch.telefon = g.telefon || null;
  if (g.vknTckn !== undefined) patch.vkn_tckn = g.vknTckn || null;
  if (g.vergiDairesi !== undefined) patch.vergi_dairesi = g.vergiDairesi || null;
  if (g.hesapTuru !== undefined) patch.hesap_turu = g.hesapTuru;
  if (g.rol !== undefined) patch.rol = g.rol;
  if (g.plan !== undefined) patch.plan = g.plan || null;
  if (g.sektor !== undefined) patch.sektor = g.sektor || null;
  if (g.meslek !== undefined) patch.meslek = g.meslek || null;
  if (g.kurucuNotu !== undefined) patch.kurucu_notu = g.kurucuNotu || null;
  if (g.durum !== undefined) patch.durum = g.durum;
  if (g.licenseUntil !== undefined) patch.license_until = g.licenseUntil || null;

  const { error } = await db().from("kullanicilar").update(patch).eq("email", eski);
  if (error) {
    // Auth e-postası değiştiyse geri al ki giriş bilgisi ile kayıt ayrışmasın
    if (emailDegisti && kayit.authUserId) await db().auth.admin.updateUserById(kayit.authUserId, { email: eski, email_confirm: true });
    return { ok: false, hata: `Kayıt güncellenemedi: ${error.message}` };
  }

  if (emailDegisti) {
    const ta = [
      db().from("panel_verileri").update({ email: yeni }).eq("email", eski),
      db().from("firma_sayfalari").update({ email: yeni }).eq("email", eski),
      db().from("odemeler").update({ email: yeni }).eq("email", eski),
      db().from("destek_talepleri").update({ musteri_email: yeni }).eq("musteri_email", eski),
      db().from("sistem_loglari").update({ hesap_email: yeni }).eq("hesap_email", eski),
      db().from("paytr_siparisler").update({ email: yeni }).eq("email", eski),
      db().from("sifre_linkleri").delete().eq("email", eski),
    ];
    await Promise.allSettled(ta);
  }
  return { ok: true, email: yeni || eski };
}

/** Hesabı ve kişisel verilerini siler. Ödeme kayıtları (mali kayıt) saklanır. */
export async function hesapSil(email: string): Promise<{ ok: boolean; hata?: string }> {
  const kayit = await hesapGetir(email);
  if (!kayit) return { ok: false, hata: "Hesap bulunamadı." };
  const e = kayit.email;
  await Promise.allSettled([
    db().from("panel_verileri").delete().eq("email", e),
    db().from("firma_sayfalari").delete().eq("email", e),
    db().from("sifre_linkleri").delete().eq("email", e),
    db().from("sifre_sifirlama").delete().eq("email", e),
    db().from("icerik_sifirlama").delete().eq("email", e),
  ]);
  const { error } = await db().from("kullanicilar").delete().eq("email", e);
  if (error) return { ok: false, hata: error.message };
  if (kayit.authUserId) {
    const { error: authHata } = await db().auth.admin.deleteUser(kayit.authUserId);
    if (authHata) console.error("[kurucu-hesap] auth hesabı silinemedi", authHata.message);
  }
  return { ok: true };
}

export async function hesapOlustur(input: {
  email: string;
  adSoyadUnvan: string;
  rol: KayitRolu;
  hesapTuru: "sahis" | "tuzel";
  vknTckn: string;
  vergiDairesi: string;
  telefon: string;
  plan: string | null;
  licenseUntil: string | null;
  sektor: string | null;
  meslek: "SMMM" | "YMM" | null;
  durum: KullaniciDurumu;
  sifre: string | null;
}): Promise<{ ok: true; authUserId: string } | { ok: false; hata: string }> {
  const email = input.email.trim().toLowerCase();
  if (await hesapGetir(email)) return { ok: false, hata: "Bu e-posta adresiyle kayıtlı bir hesap zaten var." };
  const { data, error } = await db().auth.admin.createUser({
    email,
    password: input.sifre || randomBytes(24).toString("base64url"),
    email_confirm: true,
  });
  if (error || !data.user) {
    return {
      ok: false,
      hata: /already|registered|exists/i.test(error?.message ?? "")
        ? "Bu e-posta adresi giriş sisteminde zaten kayıtlı."
        : `Giriş hesabı oluşturulamadı: ${error?.message ?? "bilinmeyen hata"}`,
    };
  }
  const { error: kayitHata } = await db().from("kullanicilar").insert({
    email,
    ad_soyad_unvan: input.adSoyadUnvan.trim(),
    rol: input.rol,
    hesap_turu: input.hesapTuru,
    vkn_tckn: input.vknTckn || null,
    vergi_dairesi: input.vergiDairesi || null,
    telefon: input.telefon || null,
    plan: input.plan,
    license_until: input.licenseUntil,
    sektor: input.sektor,
    meslek: input.meslek,
    durum: input.durum,
    trial_started_at: new Date().toISOString(),
    auth_user_id: data.user.id,
  });
  if (kayitHata) {
    await db().auth.admin.deleteUser(data.user.id);
    return { ok: false, hata: `Kayıt oluşturulamadı: ${kayitHata.message}` };
  }
  return { ok: true, authUserId: data.user.id };
}

/* ------------------------------------------------------------------ */
/* Şifre belirleme linkleri                                            */
/* ------------------------------------------------------------------ */

export const SIFRE_LINKI_GECERLILIK_SAAT = 48;
const ozet = (token: string) => createHash("sha256").update(token).digest("hex");

export async function sifreLinkiOlustur(kayit: KullaniciKaydi, amac: "sifirlama" | "ilk_sifre"): Promise<string | null> {
  if (!kayit.authUserId) return null;
  const token = randomBytes(32).toString("base64url");
  // Aynı hesabın eski (kullanılmamış) linkleri geçersiz olur
  await db().from("sifre_linkleri").delete().eq("email", kayit.email).is("kullanildi_at", null);
  const { error } = await db().from("sifre_linkleri").insert({
    email: kayit.email,
    auth_user_id: kayit.authUserId,
    token_hash: ozet(token),
    amac,
    expires_at: new Date(Date.now() + SIFRE_LINKI_GECERLILIK_SAAT * 3_600_000).toISOString(),
  });
  return error ? null : token;
}

export async function sifreLinkiBul(token: string) {
  if (!isSupabaseAdminConfigured || !/^[A-Za-z0-9_-]{20,100}$/.test(token)) return null;
  const { data } = await db()
    .from("sifre_linkleri")
    .select("id, email, auth_user_id, amac, expires_at, kullanildi_at")
    .eq("token_hash", ozet(token))
    .maybeSingle();
  if (!data || data.kullanildi_at || new Date(data.expires_at).getTime() < Date.now()) return null;
  return { id: String(data.id), email: String(data.email), authUserId: String(data.auth_user_id), amac: String(data.amac) };
}

export async function sifreLinkiKullan(token: string, yeniSifre: string): Promise<{ ok: boolean; email?: string; hata?: string }> {
  const link = await sifreLinkiBul(token);
  if (!link) return { ok: false, hata: "Bu link geçersiz, kullanılmış ya da süresi dolmuş." };
  // Önce linki kullanılmış işaretle (aynı anda iki kez kullanılmasın)
  const { data: isaret } = await db()
    .from("sifre_linkleri")
    .update({ kullanildi_at: new Date().toISOString() })
    .eq("id", link.id)
    .is("kullanildi_at", null)
    .select("id");
  if (!isaret?.length) return { ok: false, hata: "Bu link zaten kullanılmış." };
  const { error } = await db().auth.admin.updateUserById(link.authUserId, { password: yeniSifre });
  if (error) return { ok: false, hata: /weak|short|least/i.test(error.message) ? "Şifre çok zayıf; daha uzun ve karmaşık bir şifre seçin." : "Şifre güncellenemedi." };
  return { ok: true, email: link.email };
}

/* ------------------------------------------------------------------ */
/* Kontör                                                              */
/* ------------------------------------------------------------------ */

/**
 * Mükellef panelinin kontör bakiyesini değiştirir. Panel verisi iyimser
 * kilitle (surum) saklandığı için çakışmada birkaç kez yeniden denenir;
 * müşteri o an paneldeyse sayfası kendini yenileyip yeni bakiyeyi görür.
 */
export async function kontorAyarla(
  email: string,
  urun: KontorUrunu,
  islem: "ekle" | "cikar" | "ayarla",
  miktar: number,
): Promise<{ ok: true; eski: number; yeni: number } | { ok: false; hata: string }> {
  const e = email.toLowerCase();
  for (let deneme = 0; deneme < 4; deneme++) {
    const { data, error } = await db().from("panel_verileri").select("veri, surum").eq("email", e).eq("panel", "mukellef").maybeSingle();
    if (error) return { ok: false, hata: "Panel verisi okunamadı." };
    const veri = ((data?.veri ?? {}) as Record<string, unknown>) || {};
    const bakiyeler = { ...((veri.kontorBalances as Record<string, number> | undefined) ?? {}) };
    const eski = Number(bakiyeler[urun]) || 0;
    const yeni = Math.max(0, Math.round(islem === "ekle" ? eski + miktar : islem === "cikar" ? eski - miktar : miktar));
    bakiyeler[urun] = yeni;
    const yeniVeri = { ...veri, kontorBalances: bakiyeler };
    const now = new Date().toISOString();
    if (!data) {
      const { error: ekleHata } = await db().from("panel_verileri").insert({ email: e, panel: "mukellef", veri: yeniVeri, surum: 1, updated_at: now });
      if (!ekleHata) return { ok: true, eski, yeni };
      if (ekleHata.code !== "23505") return { ok: false, hata: "Kontör kaydedilemedi." };
      continue;
    }
    const surum = Number(data.surum);
    const { data: guncel, error: gHata } = await db()
      .from("panel_verileri")
      .update({ veri: yeniVeri, surum: surum + 1, updated_at: now })
      .eq("email", e)
      .eq("panel", "mukellef")
      .eq("surum", surum)
      .select("surum");
    if (gHata) return { ok: false, hata: "Kontör kaydedilemedi." };
    if (guncel?.length) return { ok: true, eski, yeni };
  }
  return { ok: false, hata: "Müşteri aynı anda paneli kullanıyor; birkaç saniye sonra tekrar deneyin." };
}
