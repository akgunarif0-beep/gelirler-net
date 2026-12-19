import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * PayTR iFrame API — yalnızca sunucuda.
 *
 * Mağaza bilgileri PayTR Mağaza Paneli > BİLGİ sayfasındadır ve sunucudaki
 * ~/shared/.env.local dosyasına yazılır (tarayıcıya ya da veritabanına
 * HİÇBİR ZAMAN gönderilmez):
 *   PAYTR_MERCHANT_ID    Mağaza No
 *   PAYTR_MERCHANT_KEY   Mağaza Parola (merchant_key)
 *   PAYTR_MERCHANT_SALT  Mağaza Gizli Anahtar (merchant_salt)
 *   PAYTR_TEST_MODE      1 → test ödemesi (gerçek çekim yapılmaz), 0 → canlı
 *
 * Akış (https://dev.paytr.com/iframe-api):
 *  1) iframeTokenAl: sunucudan get-token isteği → token; ödeme formu
 *     https://www.paytr.com/odeme/guvenli/<token> adresiyle iFrame'de açılır.
 *  2) PayTR ödeme sonucunu "Bildirim URL"ine POST eder; bildirimDogrula ile
 *     hash kontrol edilir, siparişe göre lisans tanımlanır ve düz "OK" döner.
 */

const MERCHANT_ID = process.env.PAYTR_MERCHANT_ID?.trim() ?? "";
const MERCHANT_KEY = process.env.PAYTR_MERCHANT_KEY?.trim() ?? "";
const MERCHANT_SALT = process.env.PAYTR_MERCHANT_SALT?.trim() ?? "";
export const PAYTR_TEST_MODE = (process.env.PAYTR_TEST_MODE ?? "1").trim() !== "0";

export const isPaytrConfigured = Boolean(MERCHANT_ID && MERCHANT_KEY && MERCHANT_SALT);

export function paytrYapilandirma() {
  return {
    merchantId: Boolean(MERCHANT_ID),
    merchantKey: Boolean(MERCHANT_KEY),
    merchantSalt: Boolean(MERCHANT_SALT),
    testMode: PAYTR_TEST_MODE,
    /** Ekranda gösterim için yalnızca son 3 hane */
    merchantIdMaske: MERCHANT_ID ? `•••${MERCHANT_ID.slice(-3)}` : "",
  };
}


/** PayTR sipariş no: yalnızca harf ve rakam, en fazla 64 karakter. */
export function merchantOidUret(onek = "GN"): string {
  return `${onek}${Date.now().toString(36)}${randomBytes(6).toString("hex")}`.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 64);
}

/** "İŞÇĞÜÖ" → "ISCGUO": PayTR e-posta/ad alanlarında Türkçe karakter istemez. */
export function asciiYap(s: string): string {
  const harita: Record<string, string> = { ç: "c", Ç: "C", ğ: "g", Ğ: "G", ı: "i", İ: "I", ö: "o", Ö: "O", ş: "s", Ş: "S", ü: "u", Ü: "U" };
  return s.replace(/[çÇğĞıİöÖşŞüÜ]/g, (c) => harita[c] ?? c).replace(/[^\x20-\x7E]/g, "");
}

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
  maxTaksit?: number;
  testMode?: boolean;
}

/** get-token için gönderilecek alanları ve paytr_token'ı hesaplar (test edilebilir saf fonksiyon). */
export function tokenAlanlari(i: TokenIstegi, kimlik = { id: MERCHANT_ID, key: MERCHANT_KEY, salt: MERCHANT_SALT }) {
  const paymentAmount = String(Math.round(i.tutar * 100));
  const userBasket = Buffer.from(
    JSON.stringify(i.sepet.map((s) => [asciiYap(s.ad).slice(0, 100), s.birimFiyat.toFixed(2), s.adet])),
  ).toString("base64");
  const noInstallment = (i.maxTaksit ?? 0) === 1 ? "1" : "0";
  const maxInstallment = String(i.maxTaksit && i.maxTaksit > 1 ? Math.min(12, i.maxTaksit) : 0);
  const currency = "TL";
  const testMode = (i.testMode ?? PAYTR_TEST_MODE) ? "1" : "0";
  const email = asciiYap(i.email).slice(0, 100);
  const hashStr = `${kimlik.id}${i.userIp}${i.merchantOid}${email}${paymentAmount}${userBasket}${noInstallment}${maxInstallment}${currency}${testMode}`;
  const paytrToken = createHmac("sha256", kimlik.key).update(hashStr + kimlik.salt).digest("base64");
  return {
    merchant_id: kimlik.id,
    user_ip: i.userIp,
    merchant_oid: i.merchantOid,
    email,
    payment_amount: paymentAmount,
    paytr_token: paytrToken,
    user_basket: userBasket,
    debug_on: testMode === "1" ? "1" : "0",
    no_installment: noInstallment,
    max_installment: maxInstallment,
    user_name: asciiYap(i.userName).slice(0, 60) || "Musteri",
    user_address: asciiYap(i.userAddress).slice(0, 400) || "Turkiye",
    user_phone: i.userPhone.replace(/[^\d+]/g, "").slice(0, 20) || "05000000000",
    merchant_ok_url: i.okUrl,
    merchant_fail_url: i.failUrl,
    timeout_limit: "30",
    currency,
    test_mode: testMode,
    lang: "tr",
  };
}

export async function iframeTokenAl(i: TokenIstegi): Promise<{ ok: true; token: string } | { ok: false; hata: string }> {
  if (!isPaytrConfigured) return { ok: false, hata: "PayTR mağaza bilgileri sunucuda tanımlı değil." };
  try {
    const res = await fetch("https://www.paytr.com/odeme/api/get-token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(tokenAlanlari(i)).toString(),
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await res.json().catch(() => null)) as { status?: string; token?: string; reason?: string } | null;
    if (data?.status === "success" && data.token) return { ok: true, token: data.token };
    console.error("[paytr] token alınamadı", res.status, data?.reason);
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
export function bildirimDogrula(b: Pick<PaytrBildirimi, "merchant_oid" | "status" | "total_amount" | "hash">, kimlik = { key: MERCHANT_KEY, salt: MERCHANT_SALT }): boolean {
  if (!kimlik.key || !kimlik.salt || !b.hash) return false;
  const beklenen = createHmac("sha256", kimlik.key).update(`${b.merchant_oid}${kimlik.salt}${b.status}${b.total_amount}`).digest("base64");
  const a = Buffer.from(beklenen);
  const c = Buffer.from(b.hash);
  return a.length === c.length && timingSafeEqual(a, c);
}

