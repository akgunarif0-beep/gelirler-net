"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  MAX_DENEME,
  MAX_GONDERIM,
  PENDING_KAYIT_COOKIE,
  PENDING_KAYIT_MAX_AGE,
  YENIDEN_GONDERIM_BEKLEME_SN,
  YENI_KAYIT_COOKIE,
  YENI_KAYIT_MAX_AGE,
  type KayitProfili,
  type YeniKayitKaydi,
} from "@/lib/kayit";
import { isKayitRolu } from "@/lib/roles";
import { createKayit, getKayitByEmail } from "@/lib/kullanicilar-store";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  isEmailEnabled,
  isSmsEnabled,
  normalizeTrMobile,
  sendVerificationEmail,
  sendVerificationSms,
} from "@/lib/bildirim";
import {
  artirDeneme,
  codeMatches,
  createBekleyen,
  getBekleyen,
  getBekleyenByEmail,
  gonderimKaydet,
  gonderimSiniriAsildi,
  silBekleyen,
  temizleEskiBekleyenler,
  yenileKodlar,
  type BekleyenKayit,
} from "@/lib/kayit-store";

/** bkz. src/app/actions/auth.ts'teki aynı isimli sabit — geliştirme ortamında
 * (http://localhost) "secure" çerezler tarayıcı tarafından kabul edilmediği
 * için bu bayrak yalnızca üretimde açılır. */
const SECURE_COOKIE = process.env.NODE_ENV === "production";

/**
 * /kayit-ol akışı (bkz. src/app/kayit-ol/page.tsx ve
 * src/app/kayit-ol/dogrula/page.tsx):
 *
 * 1. registerStart: form doğrulanır, Supabase Auth hesabı DOĞRULANMAMIŞ
 *    olarak açılır, kodlar üretilip yalnızca özetleri kayit_bekleyen
 *    tablosuna yazılır ve kodlar e-posta (+ Netgsm yapılandırıldıysa SMS)
 *    ile gönderilir. Tarayıcıya yalnızca bekleyen kaydın numarası verilir.
 * 2. verifyRegistration: kodlar doğruysa hesap onaylanır ve kullanicilar
 *    tablosuna yazılır. Yanlış denemeler sayılır; sınır aşılırsa kayıt
 *    tamamen silinir.
 * 3. resendCodes: bekleme süresi ve gönderim sınırı içinde yeni kod üretir.
 */

async function istemciIp(): Promise<string | null> {
  const h = await headers();
  // Caddy, gelen istemcinin gerçek IP'sini X-Forwarded-For'un başına yazar ve
  // dışarıdan gelen sahte X-Forwarded-For başlıklarını kabul etmez.
  const xff = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return xff || h.get("x-real-ip") || null;
}

async function kodlariGonder(
  kayit: { email: string; telefon: string },
  kodlar: { emailKodu: string; smsKodu: string | null },
  ip: string | null,
): Promise<boolean> {
  const [emailOk, smsOk] = await Promise.all([
    sendVerificationEmail(kayit.email, kodlar.emailKodu),
    kodlar.smsKodu ? sendVerificationSms(kayit.telefon, kodlar.smsKodu) : Promise.resolve(true),
  ]);
  await Promise.all([
    gonderimKaydet("email", kayit.email, ip),
    kodlar.smsKodu ? gonderimKaydet("sms", kayit.telefon, ip) : Promise.resolve(),
  ]).catch(() => undefined);
  return emailOk && smsOk;
}

async function bekleyenCerezYaz(id: string) {
  const store = await cookies();
  store.set(PENDING_KAYIT_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: PENDING_KAYIT_MAX_AGE,
    path: "/",
  });
}

export async function registerStart(formData: FormData) {
  const hesapTuru = String(formData.get("hesapTuru") ?? "sahis") === "tuzel" ? "tuzel" : "sahis";
  const adSoyadUnvan = String(formData.get("adSoyadUnvan") ?? "").trim();
  const vknTckn = String(formData.get("vknTckn") ?? "").trim();
  const vergiDairesi = String(formData.get("vergiDairesi") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const telefonGirilen = String(formData.get("telefon") ?? "").trim();
  const rolRaw = String(formData.get("rol") ?? "");
  const sifre = String(formData.get("sifre") ?? "");
  const sifreTekrar = String(formData.get("sifreTekrar") ?? "");

  if (!adSoyadUnvan || !vknTckn || !vergiDairesi || !email || !telefonGirilen || !sifre) {
    redirect("/kayit-ol?error=eksik-bilgi");
  }
  if (!/^\d{11}$/.test(vknTckn)) {
    redirect("/kayit-ol?error=gecersiz-vkn");
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    redirect("/kayit-ol?error=gecersiz-email");
  }
  const telefon = normalizeTrMobile(telefonGirilen);
  if (!telefon) {
    redirect("/kayit-ol?error=gecersiz-telefon");
  }
  if (sifre !== sifreTekrar) {
    redirect("/kayit-ol?error=sifre-uyusmuyor");
  }
  if (sifre.length < 8) {
    redirect("/kayit-ol?error=sifre-kisa");
  }
  if (!isKayitRolu(rolRaw)) {
    redirect("/kayit-ol?error=rol-secilmedi");
  }
  if (!isSupabaseAdminConfigured || !isEmailEnabled) {
    redirect("/kayit-ol?error=sunucu-yapilandirilmadi");
  }

  const ip = await istemciIp();
  void temizleEskiBekleyenler();

  if (await gonderimSiniriAsildi({ email, telefon: isSmsEnabled ? telefon : null, ip })) {
    redirect("/kayit-ol?error=cok-fazla-istek");
  }

  if (await getKayitByEmail(email)) {
    redirect("/giris?error=hesap-zaten-var");
  }

  // Aynı e-postayla yarım kalmış bir kayıt varsa onu (ve doğrulanmamış
  // hesabını) silip baştan başlıyoruz.
  const onceki = await getBekleyenByEmail(email);
  if (onceki) await silBekleyen(onceki, true);

  const profil: KayitProfili = { hesapTuru, adSoyadUnvan, vknTckn, vergiDairesi, rol: rolRaw };

  const admin = createAdminClient();
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password: sifre,
    email_confirm: false,
    user_metadata: { ad_soyad_unvan: adSoyadUnvan, rol: rolRaw },
  });
  if (createError || !created.user) {
    const alreadyRegistered = createError?.code === "email_exists" || createError?.status === 422;
    redirect(alreadyRegistered ? "/giris?error=hesap-zaten-var" : "/kayit-ol?error=hesap-olusturulamadi");
  }
  const authUserId = created.user.id;

  const bekleyen = await createBekleyen({
    email,
    telefon,
    authUserId,
    profil,
    smsEnabled: isSmsEnabled,
    ip,
  });
  if (!bekleyen) {
    await admin.auth.admin.deleteUser(authUserId);
    redirect("/kayit-ol?error=hesap-olusturulamadi");
  }

  const gonderildi = await kodlariGonder({ email, telefon }, bekleyen, ip);
  if (!gonderildi) {
    await admin.auth.admin.deleteUser(authUserId); // bekleyen satır da silinir
    redirect("/kayit-ol?error=gonderilemedi");
  }

  await bekleyenCerezYaz(bekleyen.id);
  redirect("/kayit-ol/dogrula");
}

async function aktifBekleyen(): Promise<BekleyenKayit> {
  const store = await cookies();
  const kayit = await getBekleyen(store.get(PENDING_KAYIT_COOKIE)?.value);
  if (!kayit) {
    store.delete(PENDING_KAYIT_COOKIE);
    redirect("/kayit-ol?error=sure-doldu");
  }
  return kayit;
}

export async function resendCodes() {
  const kayit = await aktifBekleyen();

  const gecenSn = (Date.now() - kayit.sonGonderimAt.getTime()) / 1000;
  if (gecenSn < YENIDEN_GONDERIM_BEKLEME_SN) {
    redirect("/kayit-ol/dogrula?error=bekle");
  }
  if (kayit.gonderimSayisi >= MAX_GONDERIM) {
    redirect("/kayit-ol/dogrula?error=gonderim-siniri");
  }
  const ip = await istemciIp();
  if (await gonderimSiniriAsildi({ email: kayit.email, telefon: kayit.smsKodHash ? kayit.telefon : null, ip })) {
    redirect("/kayit-ol/dogrula?error=cok-fazla-istek");
  }

  const kodlar = await yenileKodlar(kayit);
  if (!kodlar || !(await kodlariGonder(kayit, kodlar, ip))) {
    redirect("/kayit-ol/dogrula?error=gonderilemedi");
  }
  redirect("/kayit-ol/dogrula?yenilendi=1");
}

export async function verifyRegistration(formData: FormData) {
  const kayit = await aktifBekleyen();
  const store = await cookies();

  if (kayit.denemeSayisi >= MAX_DENEME) {
    await silBekleyen(kayit, true);
    store.delete(PENDING_KAYIT_COOKIE);
    redirect("/kayit-ol?error=cok-fazla-deneme");
  }
  if (kayit.expiresAt.getTime() < Date.now()) {
    redirect("/kayit-ol/dogrula?error=kod-suresi-doldu");
  }

  const girilenEmailKodu = String(formData.get("emailKodu") ?? "").trim();
  const girilenSmsKodu = String(formData.get("smsKodu") ?? "").trim();
  const emailDogru = codeMatches(kayit.id, girilenEmailKodu, kayit.emailKodHash);
  const smsDogru = kayit.smsKodHash ? codeMatches(kayit.id, girilenSmsKodu, kayit.smsKodHash) : true;

  if (!emailDogru || !smsDogru) {
    const deneme = await artirDeneme(kayit);
    if (deneme >= MAX_DENEME) {
      await silBekleyen(kayit, true);
      store.delete(PENDING_KAYIT_COOKIE);
      redirect("/kayit-ol?error=cok-fazla-deneme");
    }
    redirect(`/kayit-ol/dogrula?error=kod-hatali&kalan=${MAX_DENEME - deneme}`);
  }

  // Kodlar doğru: hesabı onayla ve kalıcı kullanıcı kaydını oluştur.
  const admin = createAdminClient();
  const { error: confirmError } = await admin.auth.admin.updateUserById(kayit.authUserId, {
    email_confirm: true,
  });
  if (confirmError) {
    console.error("[kayit] hesap onaylanamadı", confirmError.message);
    redirect("/kayit-ol/dogrula?error=tamamlanamadi");
  }

  const { profil } = kayit;
  const kaydedildi = await createKayit({
    email: kayit.email,
    adSoyadUnvan: profil.adSoyadUnvan,
    rol: profil.rol,
    hesapTuru: profil.hesapTuru,
    vknTckn: profil.vknTckn,
    vergiDairesi: profil.vergiDairesi,
    telefon: kayit.telefon,
    authUserId: kayit.authUserId,
  });
  if (!kaydedildi) {
    // Bekleyen kayıt silinmedi; kullanıcı aynı kodlarla tekrar deneyebilir.
    redirect("/kayit-ol/dogrula?error=tamamlanamadi");
  }

  const yeniKayit: YeniKayitKaydi = {
    name: profil.adSoyadUnvan,
    email: kayit.email,
    type: profil.hesapTuru === "tuzel" ? "Kurumsal (Yeni Kayıt)" : "Bireysel (Yeni Kayıt)",
    date: new Date().toISOString().slice(0, 10),
    status: "Yeni Kayıt",
    vkn: profil.vknTckn,
  };
  let mevcutKayitlar: YeniKayitKaydi[] = [];
  try {
    mevcutKayitlar = JSON.parse(store.get(YENI_KAYIT_COOKIE)?.value ?? "[]");
  } catch {
    mevcutKayitlar = [];
  }
  store.set(YENI_KAYIT_COOKIE, JSON.stringify([yeniKayit, ...mevcutKayitlar].slice(0, 20)), {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: YENI_KAYIT_MAX_AGE,
    path: "/",
  });

  await silBekleyen(kayit, false);
  store.delete(PENDING_KAYIT_COOKIE);
  redirect("/giris?kayit=basarili");
}
