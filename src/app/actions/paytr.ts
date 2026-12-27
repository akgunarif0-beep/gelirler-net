"use server";

import { istemciIpBul } from "@/lib/istemci-ip";

import { cookies, headers } from "next/headers";
import { getSession, LICENSE_COOKIE } from "@/lib/auth";
import { isKayitRolu } from "@/lib/roles";
import { getKayitByEmail } from "@/lib/kullanicilar-store";
import { readPlanPricing } from "@/lib/plan-pricing-store";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { durumSorgula, HATA_KODLARI, iadeEt, iframeTokenAl, merchantOidUret } from "@/lib/paytr";
import { paytrAyarKaydet, paytrYapilandirmasi, type PaytrAyar } from "@/lib/paytr-ayar";
import { siparisGetir, siparisGuncelle, siparisOlustur, siparisSonuclandir, sonSiparisler, type PaytrSiparisi } from "@/lib/paytr-store";
import { odemeyiOnayla } from "@/lib/paytr-onay";
import { sistemLoguYaz } from "@/lib/sistem-log-store";
import { SOZLESME_SURUMU } from "@/lib/yasal-metinler";

const siteAdresi = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://gelirler.net").replace(/\/$/, "");

async function istemciIp(): Promise<string> {
  const h = await headers();
  return istemciIpBul(h) ?? "127.0.0.1";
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
  sozlesmeSurumu: string,
): Promise<{ ok: true; token: string; merchantOid: string; testMode: boolean } | { ok: false; hata: string }> {
  const session = await getSession();
  if (!session || session.isKurucu) return { ok: false, hata: "Ödeme için kendi hesabınızla giriş yapmalısınız." };
  if (!isKayitRolu(session.role)) return { ok: false, hata: "Bu panel için çevrimiçi ödeme henüz açık değil." };
  const y = await paytrYapilandirmasi();
  if (!y.hazir || !isSupabaseAdminConfigured) {
    return { ok: false, hata: "Çevrimiçi ödeme şu an kullanılamıyor. Lütfen destek@gelirler.net ile iletişime geçin." };
  }
  if (donem !== "aylik" && donem !== "yillik") return { ok: false, hata: "Geçersiz ödeme dönemi." };
  if (sozlesmeSurumu !== SOZLESME_SURUMU) return { ok: false, hata: "Ödemeye geçmek için Ön Bilgilendirme Formu ve Mesafeli Satış Sözleşmesi'ni onaylayın (sayfayı yenileyip tekrar deneyin)." };

  const planlar = await readPlanPricing();
  const plan = planlar.find((p) => p.plan === planAdi && !p.custom);
  if (!plan || !(plan.monthly > 0)) return { ok: false, hata: "Bu plan için çevrimiçi ödeme yapılamaz; teklif için bizimle iletişime geçin." };
  const tutar = Math.round((donem === "aylik" ? plan.monthly : plan.yearlyMonthly * 12) * 100) / 100;

  const kayit = await getKayitByEmail(session.email);
  if (!kayit) return { ok: false, hata: "Hesap kaydınız bulunamadı." };

  const merchantOid = merchantOidUret();
  const ip = await istemciIp();
  const kaydedildi = await siparisOlustur({ merchantOid, email: kayit.email, rol: kayit.rol, plan: plan.plan, donem, tutar, testMode: y.testMode, sozlesmeSurumu, onayIp: ip });
  if (!kaydedildi) return { ok: false, hata: "Sipariş oluşturulamadı, tekrar deneyin." };

  const sonucUrl = `${siteAdresi()}/lisans-satin-al/sonuc?oid=${merchantOid}`;
  const t = await iframeTokenAl({
    merchantOid,
    email: kayit.email,
    tutar,
    userIp: ip,
    userName: kayit.adSoyadUnvan,
    userAddress: kayit.vergiDairesi ? `${kayit.vergiDairesi} V.D.` : "Turkiye",
    userPhone: kayit.telefon ? `0${kayit.telefon}` : "",
    okUrl: `${sonucUrl}&d=ok`,
    failUrl: `${sonucUrl}&d=hata`,
    sepet: [{ ad: `gelirler.net ${plan.plan} lisansı (${donem === "yillik" ? "1 yıl" : "1 ay"})`, birimFiyat: tutar, adet: 1 }],
    testMode: y.testMode,
    donem,
  });
  if (!t.ok) {
    await siparisSonuclandir(merchantOid, { durum: "basarisiz", hata: t.hata.slice(0, 300) });
    return t;
  }
  return { ok: true, token: t.token, merchantOid, testMode: t.testMode };
}

/**
 * Ödeme sonucu sayfası bu işlemi birkaç saniyede bir sorar. Ödeme onaylandıysa
 * lisans çerezini hemen tazeler ki müşteri panele girer girmez lisanslı görsün.
 */
export async function paytrSiparisDurumu(merchantOid: string): Promise<{ durum: PaytrSiparisi["durum"] | "yok"; rol?: string; hata?: string | null; plan?: string; donem?: string; test?: boolean }> {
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
  return { durum: s.durum, rol: s.rol, hata: s.hata, plan: s.plan, donem: s.donem, test: s.testMode };
}

/* ------------------------------------------------------------------ */
/* Kurucu: PayTR ayarları, bağlantı testi, sorgu ve iade                 */
/* ------------------------------------------------------------------ */

async function kurucu() {
  const s = await getSession();
  return s && s.isKurucu && s.role === "kurucu" ? s : null;
}

async function kurucuLogu(email: string, islem: string, aciklama: string) {
  try {
    await sistemLoguYaz({ email, panel: "kurucu", kullaniciAdi: "gelirler.net Yönetimi", kullaniciTipi: "Sistem Yöneticisi" }, [{ modul: "PayTR", islem, aciklama }]);
  } catch {
    /* günlük yazılamasa da işlem geçerli */
  }
}

export async function paytrDurumu() {
  if (!(await kurucu())) return null;
  const y = await paytrYapilandirmasi();
  let siparisler: PaytrSiparisi[] = [];
  if (isSupabaseAdminConfigured) siparisler = await sonSiparisler(50).catch(() => []);
  return {
    hazir: y.hazir,
    testMode: y.testMode,
    ayar: y.ayar,
    kaynak: y.kaynak,
    cozulemeyen: y.cozulemeyen,
    merchantIdMaske: y.kimlik.id ? `•••${y.kimlik.id.slice(-3)}` : "",
    bildirimUrl: `${siteAdresi()}/api/odeme/paytr/bildirim`,
    hataKodlari: HATA_KODLARI,
    siparisler,
  };
}

export async function paytrAyarlariKaydet(
  ayar: Partial<PaytrAyar>,
  kimlik: { merchantId?: string; key?: string; salt?: string; sil?: boolean },
): Promise<{ ok: true } | { ok: false; hata: string }> {
  const s = await kurucu();
  if (!s) return { ok: false, hata: "Bu işlem için kurucu girişi gerekir." };
  if (kimlik.merchantId !== undefined && kimlik.merchantId.trim() && !/^\d{3,12}$/.test(kimlik.merchantId.trim())) {
    return { ok: false, hata: "Mağaza No yalnızca rakamlardan oluşmalı." };
  }
  for (const [ad, v] of [["Mağaza Parola", kimlik.key], ["Mağaza Gizli Anahtar", kimlik.salt]] as const) {
    if (v && v.trim() && !/^[A-Za-z0-9]{8,64}$/.test(v.trim())) return { ok: false, hata: `${ad} PayTR panelindeki gibi yalnızca harf ve rakam içermeli.` };
  }
  const r = await paytrAyarKaydet(ayar, kimlik, s.email);
  if (r.ok) {
    const degisen = [kimlik.sil ? "mağaza bilgileri silindi" : "", kimlik.merchantId ? "Mağaza No" : "", kimlik.key ? "Mağaza Parola" : "", kimlik.salt ? "Gizli Anahtar" : ""].filter(Boolean);
    await kurucuLogu(s.email, "Ayarlar güncellendi", `Mod: ${ayar.mod ?? "ortam"}, taksit aylık ${ayar.aylikTaksit}/yıllık ${ayar.yillikTaksit}${degisen.length ? `; ${degisen.join(", ")}` : ""}`);
  }
  return r;
}

/** Mağaza bilgilerini doğrulamak için PayTR'den 1 ₺'lik TEST token'ı ister (çekim yapılmaz). */
export async function paytrBaglantiTesti(): Promise<{ ok: boolean; mesaj: string }> {
  if (!(await kurucu())) return { ok: false, mesaj: "Yetkisiz." };
  const y = await paytrYapilandirmasi();
  if (!y.hazir) return { ok: false, mesaj: "Önce Mağaza No, Mağaza Parola ve Mağaza Gizli Anahtar tanımlanmalı." };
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

/** Bildirim adresinin dışarıdan (Cloudflare üzerinden) erişilebildiğini doğrular. */
export async function paytrBildirimAdresiTesti(): Promise<{ ok: boolean; mesaj: string }> {
  if (!(await kurucu())) return { ok: false, mesaj: "Yetkisiz." };
  const url = `${siteAdresi()}/api/odeme/paytr/bildirim`;
  try {
    const r = await fetch(url, { method: "POST", body: new URLSearchParams({ merchant_oid: "TESTBAGLANTI", status: "success", total_amount: "0", hash: "x" }), signal: AbortSignal.timeout(10_000) });
    const t = await r.text();
    if (r.status === 400 && /bad hash/.test(t)) return { ok: true, mesaj: "Bildirim adresi erişilebilir; sahte istek doğru şekilde reddedildi." };
    if (r.status === 503) return { ok: false, mesaj: "Adres erişilebilir ama mağaza bilgileri tanımlı değil." };
    return { ok: false, mesaj: `Beklenmeyen yanıt: HTTP ${r.status}` };
  } catch {
    return { ok: false, mesaj: "Bildirim adresine ulaşılamadı." };
  }
}

/**
 * Siparişin PayTR'deki gerçek durumunu sorgular. Ödeme PayTR'de başarılı ama bildirim bize ulaşmadıysa (sipariş
 * "bekliyor"da kaldıysa) burada sonuçlandırılır ve lisans tanımlanır.
 */
export async function paytrSiparisSorgula(merchantOid: string): Promise<{ ok: boolean; mesaj: string }> {
  const s = await kurucu();
  if (!s) return { ok: false, mesaj: "Yetkisiz." };
  const siparis = await siparisGetir(merchantOid);
  if (!siparis) return { ok: false, mesaj: "Sipariş bulunamadı." };
  const d = await durumSorgula(merchantOid);
  if (!d.ok) {
    if (d.bulunamadi && siparis.durum === "bekliyor" && Date.now() - new Date(siparis.createdAt).getTime() > 60 * 60 * 1000) {
      await siparisSonuclandir(merchantOid, { durum: "basarisiz", hata: "PayTR'de başarılı ödeme bulunamadı (sorgu)" });
      return { ok: true, mesaj: "PayTR'de başarılı ödeme yok; sipariş 'Başarısız' olarak kapatıldı." };
    }
    return { ok: false, mesaj: d.hata };
  }
  const r = d.sonuc;
  await siparisGuncelle(merchantOid, {
    taksit: r.taksit,
    kart_marka: r.kartMarka.slice(0, 40),
    masked_pan: r.maskeliKart.slice(0, 32),
    odeme_tipi: r.odemeTipi.toLowerCase() === "eft" ? "eft" : "card",
    ...(r.iadeler.length ? { iade_tutar: Math.round(r.iadeler.reduce((t, x) => t + x.tutar, 0) * 100) / 100 } : {}),
  });
  if (siparis.durum === "bekliyor") {
    const islendi = await odemeyiOnayla(siparis, r.odenenTutar, r.odemeTipi, "mutabakat");
    if (islendi) await kurucuLogu(s.email, "Sipariş PayTR sorgusuyla onaylandı", merchantOid);
    return { ok: true, mesaj: islendi ? "PayTR'de ödeme başarılı: sipariş onaylandı ve lisans tanımlandı." : "Sipariş zaten sonuçlanmış." };
  }
  return {
    ok: true,
    mesaj: `PayTR: ${r.odenenTutar.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺ ödendi${r.taksit > 1 ? ` (${r.taksit} taksit)` : ""}${r.kartMarka ? ` · ${r.kartMarka}` : ""}${r.iadeler.length ? ` · ${r.iadeler.length} iade` : ""}${r.testMode ? " · TEST" : ""}.`,
  };
}

/** Tam ya da kısmi iade. Lisans süresi otomatik geri alınmaz; gerekirse Lisanslar ekranından düzenlenir. */
export async function paytrIadeYap(merchantOid: string, tutar: number, not: string): Promise<{ ok: boolean; mesaj: string }> {
  const s = await kurucu();
  if (!s) return { ok: false, mesaj: "Yetkisiz." };
  const siparis = await siparisGetir(merchantOid);
  if (!siparis || siparis.durum !== "odendi") return { ok: false, mesaj: "Yalnızca ödenmiş siparişler iade edilebilir." };
  const odenen = siparis.odenenTutar ?? siparis.tutar;
  const kalan = Math.round((odenen - siparis.iadeTutar) * 100) / 100;
  const t = Math.round(Number(tutar) * 100) / 100;
  if (!(t > 0) || t > kalan) return { ok: false, mesaj: `İade tutarı 0'dan büyük ve en fazla ${kalan.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺ olmalı.` };
  const r = await iadeEt(merchantOid, t, `IADE${Date.now().toString(36).toUpperCase()}`);
  if (!r.ok) return { ok: false, mesaj: r.hata };
  const toplam = Math.round((siparis.iadeTutar + t) * 100) / 100;
  await siparisGuncelle(merchantOid, { iade_tutar: toplam, iade_at: new Date().toISOString(), iade_notu: (not || "").slice(0, 300) });
  await kurucuLogu(s.email, "İade yapıldı", `${merchantOid} · ${t.toLocaleString("tr-TR")} ₺${not ? ` · ${not}` : ""}`);
  return { ok: true, mesaj: `${t.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺ iade edildi${r.test ? " (TEST)" : ""}. Lisans süresini gerekirse Lisanslar ekranından düzenleyin.` };
}
