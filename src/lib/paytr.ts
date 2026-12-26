import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { paytrYapilandirmasi, type PaytrKimlik } from "@/lib/paytr-ayar";

/**
 * PayTR entegrasyonu — yalnızca sunucuda (https://dev.paytr.com).
 *
 *  - iFrame API 1. adım (get-token): ödeme formu token'ı → https://www.paytr.com/odeme/guvenli/<token>
 *  - iFrame API 2. adım (Bildirim URL): ödeme sonucu POST; hash doğrulanır, yanıt düz "OK"
 *  - Durum Sorgu API: siparişin PayTR'deki gerçek durumu (bildirim ulaşmadıysa mutabakat için)
 *  - İade API: tam ya da kısmi iade
 *
 * Mağaza bilgileri ve ödeme ayarları için bkz. lib/paytr-ayar.ts.
 */

const yuv = (n: number) => Math.round(n * 100) / 100;

/** PayTR sipariş no: yalnızca harf ve rakam, en fazla 64 karakter. */
export function merchantOidUret(onek = "GN"): string {
  return `${onek}${Date.now().toString(36)}${randomBytes(6).toString("hex")}`.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 64);
}

/** "İŞÇĞÜÖ" → "ISCGUO": PayTR e-posta/ad alanlarında Türkçe karakter istemez. */
export function asciiYap(s: string): string {
  const harita: Record<string, string> = { ç: "c", Ç: "C", ğ: "g", Ğ: "G", ı: "i", İ: "I", ö: "o", Ö: "O", ş: "s", Ş: "S", ü: "u", Ü: "U" };
  return s.replace(/[çÇğĞıİöÖşŞüÜ]/g, (c) => harita[c] ?? c).replace(/[^\x20-\x7E]/g, "");
}

/** Ödeme başarısız olduğunda PayTR'nin gönderdiği failed_reason_code açıklamaları (dev.paytr.com, 2. adım). */
export const HATA_KODLARI: Record<string, string> = {
  "0": "Ödeme onaylanmadı (kart limiti/bakiyesi yetersiz vb.)",
  "1": "Kimlik doğrulama tamamlanmadı (telefon numarası girilmedi)",
  "2": "Kimlik doğrulama başarısız (SMS kodu hatalı)",
  "3": "Güvenlik kontrolü onaylanmadı ya da yapılamadı",
  "6": "Müşteri ödemeden vazgeçti ya da süre doldu",
  "8": "Bu kartla taksit yapılamıyor",
  "9": "Mağaza bu kartla işlem yapmaya yetkili değil",
  "10": "Bu işlem 3D Secure ile yapılmalı",
  "11": "Güvenlik uyarısı (fraud) — işlemi inceleyin",
  "99": "Teknik entegrasyon hatası",
};

export interface TokenIstegi {
  merchantOid: string;
  email: string;
  /** TL, kuruşlu (ör. 1499.90) */
  tutar: number;
  userIp: string;
  userName: string;
  userAddress: string;
  userPhone: string;
  okUrl: string;
  failUrl: string;
  sepet: { ad: string; birimFiyat: number; adet: number }[];
  /** 1 → tek çekim, 0 → PayTR'nin izin verdiği en fazla, 2–12 → en fazla taksit */
  maxTaksit: number;
  testMode: boolean;
  dil?: "tr" | "en";
  zamanAsimi?: number;
}

/** get-token için gönderilecek alanları ve paytr_token'ı hesaplar (saf fonksiyon). */
export function tokenAlanlari(i: TokenIstegi, kimlik: PaytrKimlik) {
  const paymentAmount = String(Math.round(i.tutar * 100));
  const userBasket = Buffer.from(
    JSON.stringify(i.sepet.map((s) => [asciiYap(s.ad).slice(0, 100), s.birimFiyat.toFixed(2), s.adet])),
    "utf8",
  ).toString("base64");
  const noInstallment = i.maxTaksit === 1 ? "1" : "0";
  const maxInstallment = String(i.maxTaksit >= 2 ? Math.min(12, i.maxTaksit) : 0);
  const currency = "TL";
  const testMode = i.testMode ? "1" : "0";
  const email = asciiYap(i.email).slice(0, 100);
  const userIp = i.userIp.slice(0, 39);
  const hashStr = `${kimlik.id}${userIp}${i.merchantOid}${email}${paymentAmount}${userBasket}${noInstallment}${maxInstallment}${currency}${testMode}`;
  const paytrToken = createHmac("sha256", kimlik.key).update(hashStr + kimlik.salt).digest("base64");
  return {
    merchant_id: kimlik.id,
    user_ip: userIp,
    merchant_oid: i.merchantOid,
    email,
    payment_amount: paymentAmount,
    paytr_token: paytrToken,
    user_basket: userBasket,
    debug_on: testMode, // hata ayrıntısı yalnızca test modunda
    no_installment: noInstallment,
    max_installment: maxInstallment,
    user_name: asciiYap(i.userName).slice(0, 60) || "Musteri",
    user_address: asciiYap(i.userAddress).slice(0, 400) || "Turkiye",
    user_phone: i.userPhone.replace(/[^\d+]/g, "").slice(0, 20) || "05000000000",
    merchant_ok_url: i.okUrl.slice(0, 400),
    merchant_fail_url: i.failUrl.slice(0, 400),
    timeout_limit: String(i.zamanAsimi ?? 30),
    currency,
    test_mode: testMode,
    lang: i.dil ?? "tr",
  };
}

async function paytrPost<T>(url: string, alanlar: Record<string, string>): Promise<T | null> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(alanlar).toString(),
    signal: AbortSignal.timeout(20_000),
  });
  return (await res.json().catch(() => null)) as T | null;
}

/** Ödeme formu token'ı. Taksit/test modu/dil/süre verilmezse paneldeki ayarlar kullanılır. */
export async function iframeTokenAl(
  i: Omit<TokenIstegi, "testMode" | "maxTaksit"> & { testMode?: boolean; maxTaksit?: number; donem?: "aylik" | "yillik" },
): Promise<{ ok: true; token: string; testMode: boolean } | { ok: false; hata: string }> {
  const y = await paytrYapilandirmasi();
  if (!y.hazir) return { ok: false, hata: "PayTR mağaza bilgileri tanımlı değil." };
  const testMode = i.testMode ?? y.testMode;
  const maxTaksit = i.maxTaksit ?? (i.donem === "yillik" ? y.ayar.yillikTaksit : y.ayar.aylikTaksit);
  try {
    const data = await paytrPost<{ status?: string; token?: string; reason?: string }>(
      "https://www.paytr.com/odeme/api/get-token",
      tokenAlanlari({ ...i, testMode, maxTaksit, dil: i.dil ?? y.ayar.dil, zamanAsimi: i.zamanAsimi ?? y.ayar.zamanAsimi }, y.kimlik),
    );
    if (data?.status === "success" && data.token) return { ok: true, token: data.token, testMode };
    console.error("[paytr] token alınamadı", data?.reason);
    return { ok: false, hata: data?.reason ? `PayTR: ${data.reason}` : "PayTR ödeme formu açılamadı." };
  } catch (err) {
    console.error("[paytr] istek başarısız", err);
    return { ok: false, hata: "PayTR'ye ulaşılamadı, biraz sonra tekrar deneyin." };
  }
}

export interface PaytrBildirimi {
  merchant_oid: string;
  status: string;
  total_amount: string;
  hash: string;
  failed_reason_code?: string;
  failed_reason_msg?: string;
  test_mode?: string;
  payment_type?: string;
  currency?: string;
  payment_amount?: string;
}

/** Bildirim hash'i: base64(HMAC-SHA256(merchant_oid + salt + status + total_amount, key)) */
export function bildirimDogrula(b: Pick<PaytrBildirimi, "merchant_oid" | "status" | "total_amount" | "hash">, kimlik: Pick<PaytrKimlik, "key" | "salt">): boolean {
  if (!kimlik.key || !kimlik.salt || !b.hash) return false;
  const beklenen = createHmac("sha256", kimlik.key).update(`${b.merchant_oid}${kimlik.salt}${b.status}${b.total_amount}`).digest("base64");
  const a = Buffer.from(beklenen);
  const c = Buffer.from(b.hash);
  return a.length === c.length && timingSafeEqual(a, c);
}

/* ------------------------------------------------------------------ */
/* Durum Sorgu API                                                      */
/* ------------------------------------------------------------------ */

export interface DurumSonucu {
  odendi: boolean;
  odenenTutar: number;
  siparisTutari: number;
  tarih: string;
  taksit: number;
  kartMarka: string;
  maskeliKart: string;
  odemeTipi: string;
  testMode: boolean;
  iadeler: { tutar: number; tarih: string }[];
}

/** "10,8" / "10.80" → 10.8 */
const sayi = (v: unknown) => {
  const s = String(v ?? "").trim();
  return Number(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : s) || 0;
};

export async function durumSorgula(merchantOid: string): Promise<{ ok: true; sonuc: DurumSonucu } | { ok: false; hata: string; bulunamadi?: boolean }> {
  const y = await paytrYapilandirmasi();
  if (!y.hazir) return { ok: false, hata: "PayTR mağaza bilgileri tanımlı değil." };
  const token = createHmac("sha256", y.kimlik.key).update(`${y.kimlik.id}${merchantOid}${y.kimlik.salt}`).digest("base64");
  try {
    const d = await paytrPost<Record<string, unknown>>("https://www.paytr.com/odeme/durum-sorgu", {
      merchant_id: y.kimlik.id,
      merchant_oid: merchantOid,
      paytr_token: token,
    });
    if (!d) return { ok: false, hata: "PayTR'den yanıt alınamadı." };
    if (d.status !== "success") {
      const no = String(d.err_no ?? "");
      return { ok: false, hata: `PayTR: ${String(d.err_msg ?? "sorgu başarısız")}${no ? ` (${no})` : ""}`, bulunamadi: no === "004" };
    }
    const iadeHam = Array.isArray(d.returns) ? (d.returns as Record<string, unknown>[]) : [];
    return {
      ok: true,
      sonuc: {
        odendi: true,
        odenenTutar: sayi(d.payment_total),
        siparisTutari: sayi(d.payment_amount),
        tarih: String(d.payment_date ?? ""),
        taksit: Number(d.taksit) || 0,
        kartMarka: String(d.kart_marka ?? ""),
        maskeliKart: String(d.masked_pan ?? ""),
        odemeTipi: String(d.odeme_tipi ?? ""),
        testMode: String(d.test_mode) === "1",
        iadeler: iadeHam.map((r) => ({ tutar: sayi(r.return_amount ?? r.amount), tarih: String(r.return_date ?? r.date ?? "") })),
      },
    };
  } catch (err) {
    console.error("[paytr] durum sorgu başarısız", err);
    return { ok: false, hata: "PayTR'ye ulaşılamadı." };
  }
}

/* ------------------------------------------------------------------ */
/* İade API                                                             */
/* ------------------------------------------------------------------ */

export async function iadeEt(merchantOid: string, tutar: number, referansNo?: string): Promise<{ ok: true; test: boolean } | { ok: false; hata: string }> {
  const y = await paytrYapilandirmasi();
  if (!y.hazir) return { ok: false, hata: "PayTR mağaza bilgileri tanımlı değil." };
  const returnAmount = yuv(tutar).toFixed(2);
  const token = createHmac("sha256", y.kimlik.key).update(`${y.kimlik.id}${merchantOid}${returnAmount}${y.kimlik.salt}`).digest("base64");
  const alanlar: Record<string, string> = { merchant_id: y.kimlik.id, merchant_oid: merchantOid, return_amount: returnAmount, paytr_token: token };
  if (referansNo) alanlar.reference_no = referansNo.replace(/[^A-Za-z0-9]/g, "").slice(0, 64);
  try {
    const d = await paytrPost<Record<string, unknown>>("https://www.paytr.com/odeme/iade", alanlar);
    if (d?.status === "success") return { ok: true, test: String(d.is_test) === "1" };
    const no = String(d?.err_no ?? "");
    return { ok: false, hata: `PayTR: ${String(d?.err_msg ?? "iade yapılamadı")}${no ? ` (${no})` : ""}` };
  } catch (err) {
    console.error("[paytr] iade başarısız", err);
    return { ok: false, hata: "PayTR'ye ulaşılamadı." };
  }
}
