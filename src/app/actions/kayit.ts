"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  PENDING_KAYIT_COOKIE,
  PENDING_KAYIT_MAX_AGE,
  YENI_KAYIT_COOKIE,
  YENI_KAYIT_MAX_AGE,
  randomCode,
  type PendingKayit,
  type YeniKayitKaydi,
} from "@/lib/kayit";
import { isKayitRolu } from "@/lib/roles";
import { createKayit } from "@/lib/kullanicilar-store";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

/** bkz. src/app/actions/auth.ts'teki aynı isimli sabit — geliştirme ortamında
 * (http://localhost) "secure" çerezler tarayıcı tarafından kabul edilmediği
 * için bu bayrak yalnızca üretimde açılır. */
const SECURE_COOKIE = process.env.NODE_ENV === "production";

/**
 * /giris altındaki "Kayıt Ol" akışı (bkz. src/app/kayit-ol/page.tsx ve
 * src/app/kayit-ol/dogrula/page.tsx). Gerçek bir kullanıcı tablosu/e-posta/SMS
 * sağlayıcısı olmadığından, doğrulama kodları burada üretilip PENDING_KAYIT
 * cookie'sinde (yalnızca bu tarayıcı için, 30 dk ömürlü) saklanır ve
 * doğrulama ekranında "demo modunda kod" olarak doğrudan gösterilir —
 * hiçbir yere gerçekten gönderilmez (bkz. bu kod tabanındaki diğer tüm
 * "(Demo)" entegrasyonlarıyla aynı kural).
 */

export async function registerStart(formData: FormData) {
  const hesapTuru = String(formData.get("hesapTuru") ?? "sahis") === "tuzel" ? "tuzel" : "sahis";
  const adSoyadUnvan = String(formData.get("adSoyadUnvan") ?? "").trim();
  const vknTckn = String(formData.get("vknTckn") ?? "").trim();
  const vergiDairesi = String(formData.get("vergiDairesi") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const telefon = String(formData.get("telefon") ?? "").trim();
  const rolRaw = String(formData.get("rol") ?? "");
  const sifre = String(formData.get("sifre") ?? "");
  const sifreTekrar = String(formData.get("sifreTekrar") ?? "");

  if (!adSoyadUnvan || !vknTckn || !vergiDairesi || !email || !telefon || !sifre) {
    redirect("/kayit-ol?error=eksik-bilgi");
  }
  if (!/^\d{11}$/.test(vknTckn)) {
    redirect("/kayit-ol?error=gecersiz-vkn");
  }
  if (sifre !== sifreTekrar) {
    redirect("/kayit-ol?error=sifre-uyusmuyor");
  }
  if (sifre.length < 6) {
    redirect("/kayit-ol?error=sifre-kisa");
  }
  if (!isKayitRolu(rolRaw)) {
    redirect("/kayit-ol?error=rol-secilmedi");
  }

  const pending: PendingKayit = {
    hesapTuru,
    adSoyadUnvan,
    vknTckn,
    vergiDairesi,
    email,
    telefon,
    rol: rolRaw,
    emailKodu: randomCode(),
    smsKodu: randomCode(),
    sifre,
  };

  const store = await cookies();
  store.set(PENDING_KAYIT_COOKIE, JSON.stringify(pending), {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: PENDING_KAYIT_MAX_AGE,
    path: "/",
  });
  redirect("/kayit-ol/dogrula");
}

export async function resendCodes() {
  const store = await cookies();
  const raw = store.get(PENDING_KAYIT_COOKIE)?.value;
  if (!raw) redirect("/kayit-ol");
  const pending = JSON.parse(raw) as PendingKayit;
  pending.emailKodu = randomCode();
  pending.smsKodu = randomCode();
  store.set(PENDING_KAYIT_COOKIE, JSON.stringify(pending), {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: PENDING_KAYIT_MAX_AGE,
    path: "/",
  });
  redirect("/kayit-ol/dogrula?yenilendi=1");
}

export async function verifyRegistration(formData: FormData) {
  const store = await cookies();
  const raw = store.get(PENDING_KAYIT_COOKIE)?.value;
  if (!raw) redirect("/kayit-ol");
  const pending = JSON.parse(raw) as PendingKayit;

  const girilenEmailKodu = String(formData.get("emailKodu") ?? "").trim();
  const girilenSmsKodu = String(formData.get("smsKodu") ?? "").trim();

  if (girilenEmailKodu !== pending.emailKodu || girilenSmsKodu !== pending.smsKodu) {
    redirect("/kayit-ol/dogrula?error=kod-hatali");
  }

  // Gerçek Supabase Auth hesabı — e-posta+SMS doğrulaması burada zaten
  // kendi (mock) yöntemimizle tamamlandığından, Supabase'in kendi doğrulama
  // e-postasını atlayıp email_confirm: true ile doğrudan onaylanmış bir
  // hesap oluşturuyoruz. Parola yalnızca bu adımda, bir kez kullanılır.
  if (!isSupabaseAdminConfigured) {
    redirect("/kayit-ol?error=sunucu-yapilandirilmadi");
  }
  const supabaseAdmin = createAdminClient();
  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email: pending.email,
    password: pending.sifre,
    email_confirm: true,
    user_metadata: { ad_soyad_unvan: pending.adSoyadUnvan, rol: pending.rol },
  });
  if (createError || !created.user) {
    const alreadyRegistered =
      createError?.code === "email_exists" || createError?.status === 422;
    redirect(
      alreadyRegistered
        ? "/giris?error=hesap-zaten-var"
        : "/kayit-ol?error=hesap-olusturulamadi",
    );
  }

  const yeniKayit: YeniKayitKaydi = {
    name: pending.adSoyadUnvan,
    email: pending.email,
    type: pending.hesapTuru === "tuzel" ? "Kurumsal (Yeni Kayıt)" : "Bireysel (Yeni Kayıt)",
    date: new Date().toISOString().slice(0, 10),
    status: "Yeni Kayıt",
    vkn: pending.vknTckn,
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

  // Gerçek kalıcı kayıt (Supabase) — kurucu panelinin bu kullanıcıyı başka
  // bir tarayıcıdan da görebilmesi ve login()'in e-postaya göre doğru
  // panele yönlendirebilmesi için (bkz. src/lib/kullanicilar-store.ts).
  // Yukarıdaki YENI_KAYIT_COOKIE, Supabase yapılandırılmamışsa diye ayrıca
  // korunur (geriye dönük/offline demo yolu).
  await createKayit({
    email: pending.email,
    adSoyadUnvan: pending.adSoyadUnvan,
    rol: pending.rol,
    hesapTuru: pending.hesapTuru,
    vknTckn: pending.vknTckn,
    vergiDairesi: pending.vergiDairesi,
    telefon: pending.telefon,
    authUserId: created.user.id,
  });

  store.delete(PENDING_KAYIT_COOKIE);
  redirect("/giris?kayit=basarili");
}
