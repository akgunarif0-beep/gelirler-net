"use server";

import { getSession } from "@/lib/auth";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { isEmailEnabled, isSmsEnabled, normalizeTrMobile, sendBilgiSms, sendBilgilendirmeEmail } from "@/lib/bildirim";
import { sistemLoguYaz } from "@/lib/sistem-log-store";
import {
  KONTOR_URUNLERI,
  SIFRE_LINKI_GECERLILIK_SAAT,
  hesapDetayi,
  hesapGetir,
  hesapGuncelle,
  hesapOlustur,
  hesapSil,
  hesaplariListele,
  kontorAyarla,
  sifreLinkiOlustur,
  type HesapGuncelleme,
  type HesapOzeti,
  type KontorUrunu,
} from "@/lib/kurucu-hesap-store";
import type { KayitRolu, KullaniciDurumu } from "@/lib/kullanicilar-store";

/**
 * Kurucu Paneli > Kullanıcılar / Lisanslar / SMMM-YMM Ağı / Sektörler
 * ekranlarındaki gerçek hesap işlemleri. Her işlem imzalı kurucu kimliği
 * ister (bkz. lib/kurucu-imza.ts); müşteri oturumları bu işlemleri çağıramaz.
 */

type Sonuc<T = object> = ({ ok: true } & T) | { ok: false; hata: string };

async function kurucuMu() {
  const s = await getSession();
  return Boolean(s && s.isKurucu && s.role === "kurucu");
}
const YETKISIZ = { ok: false as const, hata: "Bu işlem için kurucu girişi gerekir." };
const YAPILANDIRILMADI = { ok: false as const, hata: "Veritabanı bağlantısı yapılandırılmamış." };

const siteAdresi = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://gelirler.net").replace(/\/$/, "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

async function islemLogu(email: string, panel: string, islem: string, aciklama?: string) {
  try {
    await sistemLoguYaz({ email, panel, kullaniciAdi: "gelirler.net Yönetimi", kullaniciTipi: "Sistem Yöneticisi" }, [
      { modul: "Hesap Yönetimi", islem, aciklama },
    ]);
  } catch {
    /* günlük yazılamasa da işlem sürer */
  }
}

function dogrula(g: HesapGuncelleme): string | null {
  if (g.adSoyadUnvan !== undefined && g.adSoyadUnvan.trim().length < 2) return "Ad soyad / unvan en az 2 karakter olmalı.";
  if (g.email !== undefined && !EMAIL_RE.test(g.email.trim())) return "Geçerli bir e-posta adresi girin.";
  if (g.telefon && !normalizeTrMobile(g.telefon)) return "Telefon 05XX XXX XX XX biçiminde bir cep numarası olmalı.";
  if (g.vknTckn && !/^\d{10,11}$/.test(g.vknTckn)) return "VKN 10, TCKN 11 haneli olmalı.";
  if (g.licenseUntil && Number.isNaN(new Date(g.licenseUntil).getTime())) return "Lisans bitiş tarihi geçersiz.";
  return null;
}

export async function kurucuHesaplar(): Promise<Sonuc<{ hesaplar: HesapOzeti[]; yapilandirildi: boolean }>> {
  if (!(await kurucuMu())) return YETKISIZ;
  if (!isSupabaseAdminConfigured) return { ok: true, hesaplar: [], yapilandirildi: false };
  const hesaplar = await hesaplariListele().catch(() => null);
  return hesaplar ? { ok: true, hesaplar, yapilandirildi: true } : { ok: false, hata: "Hesaplar veritabanından okunamadı; sayfayı yenileyin." };
}

export async function kurucuHesapDetay(email: string) {
  if (!(await kurucuMu())) return YETKISIZ;
  if (!isSupabaseAdminConfigured) return YAPILANDIRILMADI;
  const d = await hesapDetayi(email);
  return d ? { ok: true as const, ...d, smsAktif: isSmsEnabled, emailAktif: isEmailEnabled } : { ok: false as const, hata: "Hesap bulunamadı." };
}

export async function kurucuHesapGuncelle(email: string, g: HesapGuncelleme): Promise<Sonuc<{ email: string }>> {
  if (!(await kurucuMu())) return YETKISIZ;
  if (!isSupabaseAdminConfigured) return YAPILANDIRILMADI;
  const hata = dogrula(g);
  if (hata) return { ok: false, hata };
  const temiz: HesapGuncelleme = { ...g, telefon: g.telefon ? normalizeTrMobile(g.telefon) : g.telefon };
  const once = await hesapGetir(email);
  const s = await hesapGuncelle(email, temiz);
  if (s.ok && once) {
    const degisenler: string[] = [];
    if (temiz.email && temiz.email.toLowerCase() !== once.email) degisenler.push(`e-posta ${once.email} → ${temiz.email}`);
    if (temiz.telefon !== undefined && temiz.telefon !== once.telefon) degisenler.push("telefon");
    if (temiz.adSoyadUnvan !== undefined && temiz.adSoyadUnvan.trim() !== once.adSoyadUnvan) degisenler.push("unvan");
    if (temiz.licenseUntil !== undefined && temiz.licenseUntil !== once.licenseUntil) degisenler.push("lisans süresi");
    if (temiz.plan !== undefined && temiz.plan !== once.plan) degisenler.push("plan");
    if (degisenler.length) await islemLogu(s.email, temiz.rol ?? once.rol, "Hesap bilgileri güncellendi", degisenler.join(", "));
  }
  return s;
}

export async function kurucuHesapDurum(email: string, durum: KullaniciDurumu): Promise<Sonuc> {
  if (!(await kurucuMu())) return YETKISIZ;
  if (!isSupabaseAdminConfigured) return YAPILANDIRILMADI;
  const once = await hesapGetir(email);
  const s = await hesapGuncelle(email, { durum });
  if (!s.ok) return s;
  if (once) {
    await islemLogu(once.email, once.rol, durum === "aktif" ? "Hesap etkinleştirildi" : durum === "pasif" ? "Hesap pasife alındı" : "Hesap onaya alındı");
    // Onay bekleyen başvuru onaylanınca müşteriye haber ver
    if (once.durum === "onay_bekliyor" && durum === "aktif") {
      await sendBilgilendirmeEmail(once.email, {
        konu: "Hesabınız onaylandı — gelirler.net",
        baslik: "Hesabınız onaylandı",
        paragraflar: [`Merhaba ${once.adSoyadUnvan},`, "gelirler.net hesabınız onaylandı. Artık giriş yapıp panelinizi kullanabilirsiniz."],
        link: `${siteAdresi()}/giris`,
        linkMetni: "Giriş yap",
      }).catch(() => false);
    }
  }
  return { ok: true };
}

/**
 * Şifre belirleme linki üretir. kanal "email"/"sms" ise müşteriye gönderilir,
 * "kopyala" ise yalnızca link döner (kurucu WhatsApp vb. ile iletir).
 */
export async function kurucuSifreLinki(email: string, kanal: "email" | "sms" | "kopyala"): Promise<Sonuc<{ link: string; mesaj: string }>> {
  if (!(await kurucuMu())) return YETKISIZ;
  if (!isSupabaseAdminConfigured) return YAPILANDIRILMADI;
  const kayit = await hesapGetir(email);
  if (!kayit) return { ok: false, hata: "Hesap bulunamadı." };
  if (!kayit.authUserId) return { ok: false, hata: "Bu hesabın giriş kaydı yok; şifre linki üretilemez." };
  const token = await sifreLinkiOlustur(kayit, "sifirlama");
  if (!token) return { ok: false, hata: "Link oluşturulamadı." };
  const link = `${siteAdresi()}/sifre-belirle?t=${token}`;

  if (kanal === "email") {
    const gitti = await sendBilgilendirmeEmail(kayit.email, {
      konu: "Şifre belirleme bağlantınız — gelirler.net",
      baslik: "Yeni şifrenizi belirleyin",
      paragraflar: [
        `Merhaba ${kayit.adSoyadUnvan},`,
        "gelirler.net yönetimi hesabınız için bir şifre belirleme bağlantısı oluşturdu. Aşağıdaki butona tıklayarak yeni şifrenizi belirleyebilirsiniz.",
        `Bağlantı ${SIFRE_LINKI_GECERLILIK_SAAT} saat geçerlidir ve yalnızca bir kez kullanılabilir. Bu talebi siz istemediyseniz bize bildirin.`,
      ],
      link,
      linkMetni: "Şifremi belirle",
    });
    if (!gitti) return { ok: false, hata: "E-posta gönderilemedi (e-posta servisi yapılandırmasını kontrol edin). Linki kopyalayıp iletebilirsiniz." };
    await islemLogu(kayit.email, kayit.rol, "Şifre belirleme linki gönderildi", "E-posta ile");
    return { ok: true, link, mesaj: `Şifre belirleme linki ${kayit.email} adresine gönderildi.` };
  }
  if (kanal === "sms") {
    const no = kayit.telefon ? normalizeTrMobile(kayit.telefon) : null;
    if (!no) return { ok: false, hata: "Hesapta geçerli bir cep telefonu yok." };
    if (!isSmsEnabled) return { ok: false, hata: "SMS servisi (Netgsm) yapılandırılmamış. Linki kopyalayıp iletebilirsiniz." };
    const gitti = await sendBilgiSms(no, `gelirler.net sifre belirleme baglantiniz (${SIFRE_LINKI_GECERLILIK_SAAT} saat gecerli): ${link}`);
    if (!gitti) return { ok: false, hata: "SMS gönderilemedi. Netgsm OTP paketiniz bağlantı içeren mesajlara izin vermiyor olabilir; linki kopyalayıp iletin." };
    await islemLogu(kayit.email, kayit.rol, "Şifre belirleme linki gönderildi", "SMS ile");
    return { ok: true, link, mesaj: `Şifre belirleme linki 0${no} numarasına SMS ile gönderildi.` };
  }
  await islemLogu(kayit.email, kayit.rol, "Şifre belirleme linki oluşturuldu", "Kurucu tarafından kopyalandı");
  return { ok: true, link, mesaj: "Link oluşturuldu ve panoya kopyalanabilir." };
}

export async function kurucuHesapSil(email: string, onay: string): Promise<Sonuc> {
  if (!(await kurucuMu())) return YETKISIZ;
  if (!isSupabaseAdminConfigured) return YAPILANDIRILMADI;
  if (onay.trim().toLowerCase() !== email.trim().toLowerCase()) return { ok: false, hata: "Onay için hesabın e-posta adresini aynen yazın." };
  return hesapSil(email).then((s) => (s.ok ? { ok: true as const } : { ok: false as const, hata: s.hata ?? "Hesap silinemedi." }));
}

export async function kurucuHesapOlustur(input: {
  email: string;
  adSoyadUnvan: string;
  rol: KayitRolu;
  hesapTuru: "sahis" | "tuzel";
  vknTckn: string;
  vergiDairesi: string;
  telefon: string;
  plan: string;
  licenseUntil: string;
  sektor: string;
  meslek: "SMMM" | "YMM" | "";
  sifreLinki: "email" | "sms" | "kopyala" | "yok";
}): Promise<Sonuc<{ email: string; link?: string; mesaj: string }>> {
  if (!(await kurucuMu())) return YETKISIZ;
  if (!isSupabaseAdminConfigured) return YAPILANDIRILMADI;
  const hata = dogrula({
    adSoyadUnvan: input.adSoyadUnvan,
    email: input.email,
    telefon: input.telefon,
    vknTckn: input.vknTckn,
    licenseUntil: input.licenseUntil || null,
  });
  if (hata) return { ok: false, hata };
  if (input.rol !== "mukellef" && input.rol !== "smmm") return { ok: false, hata: "Geçersiz hesap türü." };
  const email = input.email.trim().toLowerCase();
  const s = await hesapOlustur({
    email,
    adSoyadUnvan: input.adSoyadUnvan,
    rol: input.rol,
    hesapTuru: input.hesapTuru,
    vknTckn: input.vknTckn,
    vergiDairesi: input.vergiDairesi,
    telefon: input.telefon ? (normalizeTrMobile(input.telefon) ?? "") : "",
    plan: input.plan || null,
    licenseUntil: input.licenseUntil ? new Date(`${input.licenseUntil.slice(0, 10)}T23:59:59+03:00`).toISOString() : null,
    sektor: input.rol === "mukellef" ? input.sektor || null : null,
    meslek: input.rol === "smmm" ? input.meslek || "SMMM" : null,
    durum: "aktif",
    sifre: null,
  });
  if (!s.ok) return s;
  await islemLogu(email, input.rol, "Hesap oluşturuldu", "gelirler.net yönetimi tarafından açıldı");
  if (input.sifreLinki === "yok") return { ok: true, email, mesaj: "Hesap oluşturuldu. Giriş için şifre belirleme linki göndermeyi unutmayın." };
  const l = await kurucuSifreLinki(email, input.sifreLinki);
  return l.ok
    ? { ok: true, email, link: l.link, mesaj: `Hesap oluşturuldu. ${l.mesaj}` }
    : { ok: true, email, mesaj: `Hesap oluşturuldu, ancak şifre linki iletilemedi: ${l.hata}` };
}

export async function kurucuKontor(
  email: string,
  urun: KontorUrunu,
  islem: "ekle" | "cikar" | "ayarla",
  miktar: number,
): Promise<Sonuc<{ eski: number; yeni: number }>> {
  if (!(await kurucuMu())) return YETKISIZ;
  if (!isSupabaseAdminConfigured) return YAPILANDIRILMADI;
  if (!(urun in KONTOR_URUNLERI)) return { ok: false, hata: "Geçersiz kontör türü." };
  if (!Number.isFinite(miktar) || miktar < 0 || miktar > 10_000_000) return { ok: false, hata: "Geçerli bir miktar girin." };
  const kayit = await hesapGetir(email);
  if (!kayit) return { ok: false, hata: "Hesap bulunamadı." };
  if (kayit.rol !== "mukellef") return { ok: false, hata: "Kontör yalnızca mükellef (ve sektörel) hesaplarda kullanılır." };
  const s = await kontorAyarla(kayit.email, urun, islem, Math.round(miktar));
  if (s.ok) {
    await islemLogu(
      kayit.email,
      kayit.rol,
      `${KONTOR_URUNLERI[urun]} ${islem === "ekle" ? "yüklendi" : islem === "cikar" ? "düşüldü" : "düzeltildi"}`,
      `${s.eski.toLocaleString("tr-TR")} → ${s.yeni.toLocaleString("tr-TR")}`,
    );
  }
  return s;
}
