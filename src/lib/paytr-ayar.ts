import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

/**
 * PayTR mağaza bilgileri ve ödeme ayarları — yalnızca sunucuda.
 *
 * Mağaza bilgileri iki yerden gelebilir; her alan için panelde girilen değer önceliklidir:
 *  1) Kurucu Paneli > Faturalama & Entegrasyon > PayTR ekranından girilen değerler. Mağaza Parola ve Gizli Anahtar
 *     veritabanında AES-256-GCM ile şifreli saklanır; tarayıcıya hiçbir zaman geri gönderilmez.
 *  2) Panelde değer yoksa sunucu ortam değişkenleri (PAYTR_MERCHANT_ID / _KEY / _SALT / PAYTR_TEST_MODE).
 * Şifreleme anahtarı AYAR_SIFRELEME_ANAHTARI ortam değişkeninden (yoksa SUPABASE_SECRET_KEY'den) türetilir.
 */

export type PaytrMod = "test" | "canli";

export interface PaytrAyar {
  /** null → PAYTR_TEST_MODE ortam değişkenine göre */
  mod: PaytrMod | null;
  /** Aylık lisans ödemesinde en fazla taksit (1 = tek çekim) */
  aylikTaksit: number;
  /** Yıllık lisans ödemesinde en fazla taksit (1 = tek çekim, 0 = PayTR'nin izin verdiği en fazla) */
  yillikTaksit: number;
  dil: "tr" | "en";
  /** Ödeme formunun geçerlilik süresi (dakika) */
  zamanAsimi: number;
}

export const PAYTR_AYAR_VARSAYILAN: PaytrAyar = { mod: null, aylikTaksit: 1, yillikTaksit: 12, dil: "tr", zamanAsimi: 30 };

interface KayitliDeger extends Partial<PaytrAyar> {
  merchantId?: string;
  keySifreli?: string;
  saltSifreli?: string;
}

export interface PaytrKimlik {
  id: string;
  key: string;
  salt: string;
}

export type Kaynak = "ortam" | "panel" | "yok";

const ANAHTAR = "paytr";
const env = (k: string) => process.env[k]?.trim() ?? "";

function sifreAnahtari(): Buffer | null {
  const kok = env("AYAR_SIFRELEME_ANAHTARI") || env("SUPABASE_SECRET_KEY");
  return kok ? createHash("sha256").update(`gelirler.net|paytr-ayar|${kok}`).digest() : null;
}

export function sifrele(metin: string): string {
  const k = sifreAnahtari();
  if (!k) throw new Error("Şifreleme anahtarı yok");
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", k, iv);
  const veri = Buffer.concat([c.update(metin, "utf8"), c.final()]);
  return `v1.${iv.toString("base64")}.${c.getAuthTag().toString("base64")}.${veri.toString("base64")}`;
}

export function coz(paket?: string): string {
  if (!paket) return "";
  const k = sifreAnahtari();
  const [v, iv, tag, veri] = paket.split(".");
  if (!k || v !== "v1" || !iv || !tag || !veri) return "";
  try {
    const d = createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64"));
    d.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([d.update(Buffer.from(veri, "base64")), d.final()]).toString("utf8");
  } catch {
    return ""; // anahtar değişmiş ya da veri bozuk → yeniden girilmesi gerekir
  }
}

let onbellek: { zaman: number; deger: KayitliDeger } | null = null;

async function kayitliOku(): Promise<KayitliDeger> {
  if (onbellek && Date.now() - onbellek.zaman < 30_000) return onbellek.deger;
  let deger: KayitliDeger = {};
  if (isSupabaseAdminConfigured) {
    const { data, error } = await createAdminClient().from("sistem_ayarlari").select("deger").eq("anahtar", ANAHTAR).maybeSingle();
    if (error) console.error("[paytr] ayarlar okunamadı", error.message);
    deger = (data?.deger as KayitliDeger) ?? {};
  }
  onbellek = { zaman: Date.now(), deger };
  return deger;
}

const tamSayi = (v: unknown, min: number, max: number, vars: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : vars;
};

export function ayarTemizle(a: Partial<PaytrAyar>): PaytrAyar {
  return {
    mod: a.mod === "test" || a.mod === "canli" ? a.mod : null,
    aylikTaksit: tamSayi(a.aylikTaksit, 0, 12, PAYTR_AYAR_VARSAYILAN.aylikTaksit),
    yillikTaksit: tamSayi(a.yillikTaksit, 0, 12, PAYTR_AYAR_VARSAYILAN.yillikTaksit),
    dil: a.dil === "en" ? "en" : "tr",
    zamanAsimi: tamSayi(a.zamanAsimi, 5, 1440, PAYTR_AYAR_VARSAYILAN.zamanAsimi),
  };
}

export interface PaytrYapilandirma {
  kimlik: PaytrKimlik;
  ayar: PaytrAyar;
  hazir: boolean;
  testMode: boolean;
  kaynak: { id: Kaynak; key: Kaynak; salt: Kaynak; mod: "ortam" | "panel" | "varsayilan" };
  /** Panelde kayıtlı ama çözülemeyen (anahtar değişmiş) gizli değer var mı */
  cozulemeyen: boolean;
}

export async function paytrYapilandirmasi(): Promise<PaytrYapilandirma> {
  const k = await kayitliOku();
  const dbKey = coz(k.keySifreli);
  const dbSalt = coz(k.saltSifreli);
  const dbId = (k.merchantId ?? "").trim();
  const kaynak = (e: string, db: string): Kaynak => (db ? "panel" : e ? "ortam" : "yok");
  const kimlik = {
    id: dbId || env("PAYTR_MERCHANT_ID"),
    key: dbKey || env("PAYTR_MERCHANT_KEY"),
    salt: dbSalt || env("PAYTR_MERCHANT_SALT"),
  };
  const ayar = ayarTemizle(k);
  const envMod = env("PAYTR_TEST_MODE");
  // Panelden mod seçildiyse o geçerli; seçilmediyse ortam değişkeni; o da yoksa güvenli taraf: test
  const testMode = ayar.mod ? ayar.mod === "test" : envMod ? envMod !== "0" : true;
  return {
    kimlik,
    ayar,
    hazir: Boolean(kimlik.id && kimlik.key && kimlik.salt),
    testMode,
    kaynak: {
      id: kaynak(env("PAYTR_MERCHANT_ID"), dbId),
      key: kaynak(env("PAYTR_MERCHANT_KEY"), dbKey),
      salt: kaynak(env("PAYTR_MERCHANT_SALT"), dbSalt),
      mod: ayar.mod ? "panel" : envMod ? "ortam" : "varsayilan",
    },
    cozulemeyen: Boolean((k.keySifreli && !dbKey) || (k.saltSifreli && !dbSalt)),
  };
}

export async function paytrHazirMi(): Promise<boolean> {
  return (await paytrYapilandirmasi()).hazir;
}

/**
 * Ayarları kaydeder. Mağaza bilgileri yalnızca dolu gönderilirse güncellenir (boş → mevcut değer korunur);
 * `sil` ile panelde kayıtlı mağaza bilgileri tamamen kaldırılır.
 */
export async function paytrAyarKaydet(
  ayar: Partial<PaytrAyar>,
  kimlik: { merchantId?: string; key?: string; salt?: string; sil?: boolean },
  kim: string,
): Promise<{ ok: true } | { ok: false; hata: string }> {
  if (!isSupabaseAdminConfigured) return { ok: false, hata: "Veritabanı bağlantısı yapılandırılmamış." };
  onbellek = null;
  const mevcut = await kayitliOku();
  const yeni: KayitliDeger = { ...ayarTemizle(ayar) };
  if (!kimlik.sil) {
    yeni.merchantId = kimlik.merchantId !== undefined ? kimlik.merchantId.trim() : mevcut.merchantId;
    yeni.keySifreli = kimlik.key?.trim() ? sifrele(kimlik.key.trim()) : mevcut.keySifreli;
    yeni.saltSifreli = kimlik.salt?.trim() ? sifrele(kimlik.salt.trim()) : mevcut.saltSifreli;
  }
  const { error } = await createAdminClient()
    .from("sistem_ayarlari")
    .upsert({ anahtar: ANAHTAR, deger: yeni, updated_at: new Date().toISOString(), updated_by: kim });
  onbellek = null;
  if (error) return { ok: false, hata: error.message };
  return { ok: true };
}
