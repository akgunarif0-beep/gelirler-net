"use server";

import { cookies, headers } from "next/headers";
import { getSession, LICENSE_COOKIE } from "@/lib/auth";
import { isKayitRolu } from "@/lib/roles";
import { getKayitByEmail } from "@/lib/kullanicilar-store";
import { readPlanPricing } from "@/lib/plan-pricing-store";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { PAYTR_TEST_MODE, iframeTokenAl, isPaytrConfigured, merchantOidUret, paytrYapilandirma } from "@/lib/paytr";
import { siparisGetir, siparisOlustur, sonSiparisler, type PaytrSiparisi } from "@/lib/paytr-store";

const siteAdresi = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://gelirler.net").replace(/\/$/, "");

async function istemciIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "127.0.0.1";
}

/**
 * Lisans satın alma: tutar sunucuda plan fiyatlarından hesaplanır (tarayıcıdan
 * gelen tutara güvenilmez), sipariş kaydedilir ve PayTR iFrame token'ı döner.
 * Lisans, ödeme formu kapandığında değil, PayTR'nin hash doğrulamalı bildirimi
 * geldiğinde tanımlanır (bkz. /api/odeme/paytr/bildirim).
 */
export async function paytrOdemeBaslat(
  planAdi: string,
  donem: "aylik" | "yillik",
): Promise<{ ok: true; token: string; merchantOid: string; testMode: boolean } | { ok: false; hata: string }> {
  const session = await getSession();
  if (!session || session.isKurucu) return { ok: false, hata: "Ödeme için kendi hesabınızla giriş yapmalısınız." };
  if (!isKayitRolu(session.role)) return { ok: false, hata: "Bu panel için çevrimiçi ödeme henüz açık değil." };
  if (!isPaytrConfigured || !isSupabaseAdminConfigured) {
    return { ok: false, hata: "Çevrimiçi ödeme şu an kullanılamıyor. Lütfen destek@gelirler.net ile iletişime geçin." };
  }
  if (donem !== "aylik" && donem !== "yillik") return { ok: false, hata: "Geçersiz ödeme dönemi." };

  const planlar = await readPlanPricing();
  const plan = planlar.find((p) => p.plan === planAdi && !p.custom);
  if (!plan || !(plan.monthly > 0)) return { ok: false, hata: "Bu plan için çevrimiçi ödeme yapılamaz; teklif için bizimle iletişime geçin." };
  const tutar = Math.round((donem === "aylik" ? plan.monthly : plan.yearlyMonthly * 12) * 100) / 100;

  const kayit = await getKayitByEmail(session.email);
  if (!kayit) return { ok: false, hata: "Hesap kaydınız bulunamadı." };

  const merchantOid = merchantOidUret();
  const kaydedildi = await siparisOlustur({
    merchantOid,
    email: kayit.email,
    rol: kayit.rol,
    plan: plan.plan,
    donem,
    tutar,
    testMode: PAYTR_TEST_MODE,
  });
  if (!kaydedildi) return { ok: false, hata: "Sipariş oluşturulamadı, tekrar deneyin." };

  const sonucUrl = `${siteAdresi()}/lisans-satin-al/sonuc?oid=${merchantOid}`;
  const t = await iframeTokenAl({
    merchantOid,
    email: kayit.email,
    tutar,
    userIp: await istemciIp(),
    userName: kayit.adSoyadUnvan,
    userAddress: kayit.vergiDairesi ? `${kayit.vergiDairesi} V.D.` : "Turkiye",
    userPhone: kayit.telefon ? `0${kayit.telefon}` : "",
    okUrl: `${sonucUrl}&d=ok`,
    failUrl: `${sonucUrl}&d=hata`,
    sepet: [{ ad: `gelirler.net ${plan.plan} lisansı (${donem === "yillik" ? "1 yıl" : "1 ay"})`, birimFiyat: tutar, adet: 1 }],
    maxTaksit: donem === "yillik" ? 12 : 1,
  });
  if (!t.ok) return t;
  return { ok: true, token: t.token, merchantOid, testMode: PAYTR_TEST_MODE };
}

/**
 * Ödeme sonucu sayfası bu işlemi birkaç saniyede bir sorar. Ödeme onaylandıysa
 * lisans çerezini hemen tazeler ki müşteri panele girer girmez lisanslı görsün.
 */
export async function paytrSiparisDurumu(merchantOid: string): Promise<{ durum: PaytrSiparisi["durum"] | "yok"; rol?: string; hata?: string | null; plan?: string; donem?: string }> {
  const session = await getSession();
  if (!session || !/^[A-Z0-9]{8,64}$/.test(merchantOid)) return { durum: "yok" };
  const s = await siparisGetir(merchantOid);
  if (!s || s.email !== session.email.toLowerCase()) return { durum: "yok" };
  if (s.durum === "odendi") {
    const kayit = await getKayitByEmail(session.email);
    if (kayit?.licenseUntil) {
      (await cookies()).set(LICENSE_COOKIE, kayit.licenseUntil, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 365,
        path: "/",
      });
    }
  }
  return { durum: s.durum, rol: s.rol, hata: s.hata, plan: s.plan, donem: s.donem };
}

/* ------------------------------------------------------------------ */
/* Kurucu: entegrasyon durumu ve bağlantı testi                         */
/* ------------------------------------------------------------------ */

async function kurucuMu() {
  const s = await getSession();
  return Boolean(s && s.isKurucu && s.role === "kurucu");
}

export async function paytrDurumu() {
  if (!(await kurucuMu())) return null;
  const yap = paytrYapilandirma();
  let siparisler: PaytrSiparisi[] = [];
  if (isSupabaseAdminConfigured) siparisler = await sonSiparisler(20).catch(() => []);
  return {
    ...yap,
    yapilandirildi: isPaytrConfigured,
    bildirimUrl: `${siteAdresi()}/api/odeme/paytr/bildirim`,
    siparisler,
  };
}

/** Mağaza bilgilerini doğrulamak için PayTR'den 1 ₺'lik test token'ı ister (çekim yapılmaz). */
export async function paytrBaglantiTesti(): Promise<{ ok: boolean; mesaj: string }> {
  if (!(await kurucuMu())) return { ok: false, mesaj: "Yetkisiz." };
  if (!isPaytrConfigured) return { ok: false, mesaj: "Önce PAYTR_MERCHANT_ID, PAYTR_MERCHANT_KEY ve PAYTR_MERCHANT_SALT sunucuya tanımlanmalı." };
  const t = await iframeTokenAl({
    merchantOid: merchantOidUret("TEST"),
    email: "test@gelirler.net",
    tutar: 1,
    userIp: await istemciIp(),
    userName: "Baglanti Testi",
    userAddress: "Turkiye",
    userPhone: "05000000000",
    okUrl: `${siteAdresi()}/`,
    failUrl: `${siteAdresi()}/`,
    sepet: [{ ad: "Baglanti testi", birimFiyat: 1, adet: 1 }],
    maxTaksit: 1,
    testMode: true,
  });
  return t.ok
    ? { ok: true, mesaj: "PayTR bağlantısı başarılı: mağaza bilgileri doğru, ödeme formu açılabiliyor." }
    : { ok: false, mesaj: t.hata };
}
