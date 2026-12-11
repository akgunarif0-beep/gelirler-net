import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { KOD_GECERLILIK_DK, type KayitProfili } from "@/lib/kayit";

/**
 * Doğrulama bekleyen kayıtların sunucu tarafı deposu (public.kayit_bekleyen)
 * — yalnızca Server Action / Server Component içinden kullanılır.
 *
 * Güvenlik notları:
 * - Kodlar düz metin olarak hiçbir yerde saklanmaz; yalnızca kayıt
 *   numarasıyla birlikte HMAC-SHA256 özeti tutulur. Özet anahtarı (pepper)
 *   veritabanında değil sunucunun ortam değişkenlerindedir, bu yüzden
 *   veritabanı sızsa bile 6 haneli kodlar özetten geri çıkarılamaz.
 * - Kullanıcının şifresi burada hiç yer almaz: Supabase Auth hesabı kayıt
 *   anında "doğrulanmamış" olarak açılır ve kodlar doğrulanınca onaylanır.
 */

const PEPPER = process.env.OTP_PEPPER || process.env.SUPABASE_SECRET_KEY || "";

export function newCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

/** Kodun, ait olduğu kaydın numarasına bağlı HMAC özeti (şifre sıfırlamada da
 * kullanılır). */
export function hashCode(pendingId: string, code: string): string {
  return createHmac("sha256", PEPPER).update(`${pendingId}:${code}`).digest("hex");
}

export function codeMatches(pendingId: string, code: string, hash: string | null): boolean {
  if (!hash || !/^\d{6}$/.test(code)) return false;
  const a = Buffer.from(hashCode(pendingId, code), "hex");
  const b = Buffer.from(hash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

export interface BekleyenKayit {
  id: string;
  email: string;
  telefon: string;
  authUserId: string;
  profil: KayitProfili;
  emailKodHash: string;
  smsKodHash: string | null;
  denemeSayisi: number;
  gonderimSayisi: number;
  sonGonderimAt: Date;
  expiresAt: Date;
}

interface BekleyenRow {
  id: string;
  email: string;
  telefon: string;
  auth_user_id: string;
  profil: KayitProfili;
  email_kod_hash: string;
  sms_kod_hash: string | null;
  deneme_sayisi: number;
  gonderim_sayisi: number;
  son_gonderim_at: string;
  expires_at: string;
}

const COLUMNS =
  "id, email, telefon, auth_user_id, profil, email_kod_hash, sms_kod_hash, deneme_sayisi, gonderim_sayisi, son_gonderim_at, expires_at";

function mapRow(row: BekleyenRow): BekleyenKayit {
  return {
    id: row.id,
    email: row.email,
    telefon: row.telefon,
    authUserId: row.auth_user_id,
    profil: row.profil,
    emailKodHash: row.email_kod_hash,
    smsKodHash: row.sms_kod_hash,
    denemeSayisi: row.deneme_sayisi,
    gonderimSayisi: row.gonderim_sayisi,
    sonGonderimAt: new Date(row.son_gonderim_at),
    expiresAt: new Date(row.expires_at),
  };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function expiryFromNow(): string {
  return new Date(Date.now() + KOD_GECERLILIK_DK * 60_000).toISOString();
}

export async function getBekleyen(id: string | undefined): Promise<BekleyenKayit | null> {
  if (!id || !UUID_RE.test(id)) return null;
  const { data, error } = await createAdminClient()
    .from("kayit_bekleyen")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return mapRow(data as BekleyenRow);
}

export async function getBekleyenByEmail(email: string): Promise<BekleyenKayit | null> {
  const { data, error } = await createAdminClient()
    .from("kayit_bekleyen")
    .select(COLUMNS)
    .eq("email", email)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  return mapRow(data as BekleyenRow);
}

/** Yeni bekleyen kayıt oluşturur; kodları üretip özetlerini saklar ve düz
 * kodları yalnızca gönderim için çağırana döndürür. */
export async function createBekleyen(input: {
  email: string;
  telefon: string;
  authUserId: string;
  profil: KayitProfili;
  smsEnabled: boolean;
  ip: string | null;
}): Promise<{ id: string; emailKodu: string; smsKodu: string | null } | null> {
  const id = randomUUID();
  const emailKodu = newCode();
  const smsKodu = input.smsEnabled ? newCode() : null;
  const { error } = await createAdminClient()
    .from("kayit_bekleyen")
    .insert({
      id,
      email: input.email,
      telefon: input.telefon,
      auth_user_id: input.authUserId,
      profil: input.profil,
      email_kod_hash: hashCode(id, emailKodu),
      sms_kod_hash: smsKodu ? hashCode(id, smsKodu) : null,
      expires_at: expiryFromNow(),
      ip: input.ip,
    });
  if (error) {
    console.error("[kayit] bekleyen kayıt oluşturulamadı", error.message);
    return null;
  }
  return { id, emailKodu, smsKodu };
}

/** Yeni kodlar üretir (yeniden gönderim). Deneme sayacını sıfırlar. */
export async function yenileKodlar(
  kayit: BekleyenKayit,
): Promise<{ emailKodu: string; smsKodu: string | null } | null> {
  const emailKodu = newCode();
  const smsKodu = kayit.smsKodHash ? newCode() : null;
  const { error } = await createAdminClient()
    .from("kayit_bekleyen")
    .update({
      email_kod_hash: hashCode(kayit.id, emailKodu),
      sms_kod_hash: smsKodu ? hashCode(kayit.id, smsKodu) : null,
      deneme_sayisi: 0,
      gonderim_sayisi: kayit.gonderimSayisi + 1,
      son_gonderim_at: new Date().toISOString(),
      expires_at: expiryFromNow(),
    })
    .eq("id", kayit.id);
  if (error) return null;
  return { emailKodu, smsKodu };
}

export async function artirDeneme(kayit: BekleyenKayit): Promise<number> {
  const yeni = kayit.denemeSayisi + 1;
  await createAdminClient().from("kayit_bekleyen").update({ deneme_sayisi: yeni }).eq("id", kayit.id);
  return yeni;
}

/** Bekleyen kaydı siler. hesapla=true ise doğrulanmamış Supabase Auth
 * hesabını da siler (bekleyen satır yabancı anahtar ile kendiliğinden
 * silinir). Yalnızca doğrulanmamış (kullanicilar tablosuna geçmemiş)
 * kayıtlar için çağrılmalıdır. */
export async function silBekleyen(kayit: BekleyenKayit, hesapla: boolean): Promise<void> {
  const admin = createAdminClient();
  if (hesapla) {
    const { error } = await admin.auth.admin.deleteUser(kayit.authUserId);
    if (!error) return;
    console.error("[kayit] doğrulanmamış hesap silinemedi", error.message);
  }
  await admin.from("kayit_bekleyen").delete().eq("id", kayit.id);
}

/** 24 saatten eski, tamamlanmamış kayıtları ve doğrulanmamış hesaplarını
 * temizler. Kayıt akışında arka planda, en fazla 20 satır işlenir. */
export async function temizleEskiBekleyenler(): Promise<void> {
  try {
    const admin = createAdminClient();
    const esik = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
    const { data } = await admin
      .from("kayit_bekleyen")
      .select("id, auth_user_id")
      .lt("created_at", esik)
      .limit(20);
    for (const row of (data ?? []) as { id: string; auth_user_id: string }[]) {
      const { error } = await admin.auth.admin.deleteUser(row.auth_user_id);
      if (error) await admin.from("kayit_bekleyen").delete().eq("id", row.id);
    }
  } catch (err) {
    console.error("[kayit] temizlik başarısız", err);
  }
}

/** Kötüye kullanım sınırları (son 1 saat). */
const SAATLIK_HEDEF_SINIRI = 5; // aynı e-posta veya telefona
const SAATLIK_IP_SINIRI = 15; // aynı IP'den (e-posta + SMS toplamı)

async function say(column: "hedef" | "ip", value: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60_000).toISOString();
  const { count } = await createAdminClient()
    .from("otp_gonderim_log")
    .select("id", { count: "exact", head: true })
    .eq(column, value)
    .gte("created_at", since);
  return count ?? 0;
}

export async function gonderimSiniriAsildi(input: {
  email: string;
  telefon: string | null;
  ip: string | null;
}): Promise<boolean> {
  const sayimlar = await Promise.all([
    say("hedef", input.email),
    input.telefon ? say("hedef", input.telefon) : Promise.resolve(0),
    input.ip ? say("ip", input.ip) : Promise.resolve(0),
  ]);
  return (
    sayimlar[0] >= SAATLIK_HEDEF_SINIRI ||
    sayimlar[1] >= SAATLIK_HEDEF_SINIRI ||
    sayimlar[2] >= SAATLIK_IP_SINIRI
  );
}

export async function gonderimKaydet(kanal: "email" | "sms", hedef: string, ip: string | null) {
  await createAdminClient().from("otp_gonderim_log").insert({ kanal, hedef, ip });
}
