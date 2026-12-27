/**
 * Gerçek e-posta (Resend) ve SMS (Netgsm OTP) gönderimi — yalnızca sunucuda
 * çalışır.
 *
 * Ortam değişkenleri (.env.local / sunucuda ~/shared/.env.local):
 *   RESEND_API_KEY      — Resend API anahtarı (re_...)
 *   EMAIL_FROM          — Gönderen, ör. "gelirler.net <dogrulama@gelirler.net>"
 *   NETGSM_USERCODE     — Netgsm API alt kullanıcı kodu
 *   NETGSM_PASSWORD     — Netgsm API alt kullanıcı şifresi
 *   NETGSM_MSGHEADER    — Netgsm'de onaylı gönderici başlığı
 *
 * Netgsm ayarları yoksa SMS doğrulaması kapalıdır ve kayıt yalnızca e-posta
 * koduyla doğrulanır (bkz. isSmsEnabled). Resend ayarı yoksa:
 *   - geliştirme ortamında kodlar sunucu konsoluna yazılır,
 *   - üretimde e-posta gönderilemez ve kayıt hata verir (bkz. isEmailEnabled).
 */

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const EMAIL_FROM = process.env.EMAIL_FROM || "gelirler.net <dogrulama@gelirler.net>";
const NETGSM_USERCODE = process.env.NETGSM_USERCODE;
const NETGSM_PASSWORD = process.env.NETGSM_PASSWORD;
const NETGSM_MSGHEADER = process.env.NETGSM_MSGHEADER;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

/** Üretimde gerçek e-posta sağlayıcısı yapılandırılmış mı? Geliştirmede
 * sağlayıcı olmasa da konsola yazarak çalışır. */
export const isEmailEnabled = Boolean(RESEND_API_KEY) || !IS_PRODUCTION;
/** Gerçek bir e-posta sağlayıcısı (Resend) bağlı mı? false ise geliştirmede
 * kodlar sunucu konsoluna yazılır. */
export const isEmailProviderConfigured = Boolean(RESEND_API_KEY);
export const isSmsEnabled = Boolean(NETGSM_USERCODE && NETGSM_PASSWORD && NETGSM_MSGHEADER);

/**
 * Türkiye cep telefonu numarasını Netgsm'in beklediği 10 haneli biçime
 * (5XXXXXXXXX) çevirir. "0532 123 45 67", "+90 532 123 4567", "905321234567"
 * gibi yazımları kabul eder; geçersizse null döner.
 */
export function normalizeTrMobile(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("90") && digits.length === 12) digits = digits.slice(2);
  if (digits.startsWith("0") && digits.length === 11) digits = digits.slice(1);
  return /^5\d{9}$/.test(digits) ? digits : null;
}

const TIMEOUT_MS = 10_000;

interface KodEpostasi {
  konu: string;
  aciklama: string;
  dipnot: string;
}

function kodEpostasiOlustur(code: string, m: KodEpostasi) {
  const text = `${m.aciklama}\n\n${code}\n\n${m.dipnot}`;
  const html = `<!doctype html><html lang="tr"><body style="margin:0;background:#f5f7fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:440px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px" cellpadding="0" cellspacing="0">
<tr><td style="padding:28px">
<p style="margin:0 0 16px;font-size:18px;font-weight:bold">gelirler.net</p>
<p style="margin:0 0 12px;font-size:14px">${m.aciklama}</p>
<p style="margin:0 0 16px;font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p>
<p style="margin:0;font-size:12px;color:#64748b">${m.dipnot}</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject: `${m.konu}: ${code}`, text, html };
}

export function sendVerificationEmail(to: string, code: string): Promise<boolean> {
  return sendCodeEmail(to, code, {
    konu: "gelirler.net doğrulama kodunuz",
    aciklama: "Hesabınızı doğrulamak için aşağıdaki kodu kullanın:",
    dipnot: "Kod 10 dakika geçerlidir. Bu kaydı siz yapmadıysanız bu e-postayı yok sayabilirsiniz.",
  });
}

export function sendPasswordResetEmail(to: string, code: string): Promise<boolean> {
  return sendCodeEmail(to, code, {
    konu: "gelirler.net şifre sıfırlama kodunuz",
    aciklama: "Şifrenizi sıfırlamak için aşağıdaki kodu kullanın:",
    dipnot:
      "Kod 10 dakika geçerlidir. Şifre sıfırlamayı siz istemediyseniz bu e-postayı yok sayın; şifreniz değişmez.",
  });
}

export function sendIcerikSifirlamaEmail(to: string, code: string): Promise<boolean> {
  return sendCodeEmail(to, code, {
    konu: "gelirler.net içerik sıfırlama onay kodunuz",
    aciklama:
      "Panelinizdeki tüm verileri (faturalar, cariler, irsaliyeler, hatırlatıcılar, ayarlar vb.) kalıcı olarak silmek için onay kodunuz:",
    dipnot:
      "Kod 10 dakika geçerlidir. Bu işlemi siz başlatmadıysanız kodu kimseyle paylaşmayın ve şifrenizi değiştirin.",
  });
}

async function sendCodeEmail(to: string, code: string, m: KodEpostasi): Promise<boolean> {
  const { subject, text, html } = kodEpostasiOlustur(code, m);

  if (!RESEND_API_KEY) {
    if (IS_PRODUCTION) return false;
    console.log(`[gelistirme] ${to} adresine e-posta kodu: ${code}`);
    return true;
  }
  return resendGonder({ from: EMAIL_FROM, to: [to], subject, text, html });
}

const DESTEK_EMAIL_FROM = process.env.DESTEK_EMAIL_FROM || "gelirler.net Destek <destek@gelirler.net>";

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export interface BilgilendirmeEpostasi {
  konu: string;
  baslik: string;
  /** Düz metin paragraflar — HTML'e kaçışlanarak eklenir. */
  paragraflar: string[];
  link: string;
  linkMetni: string;
}

/** Destek talebi gibi bilgilendirme e-postaları (kod içermeyen). */
export async function sendBilgilendirmeEmail(to: string | string[], m: BilgilendirmeEpostasi): Promise<boolean> {
  const alicilar = Array.isArray(to) ? to : [to];
  const text = `${m.baslik}\n\n${m.paragraflar.join("\n\n")}\n\n${m.linkMetni}: ${m.link}`;
  if (!RESEND_API_KEY) {
    if (IS_PRODUCTION) return false;
    console.log(`[gelistirme] ${alicilar.join(", ")} adresine e-posta: ${m.konu}\n${text}`);
    return true;
  }
  const html = `<!doctype html><html lang="tr"><body style="margin:0;background:#f5f7fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px" cellpadding="0" cellspacing="0">
<tr><td style="padding:28px">
<p style="margin:0 0 16px;font-size:18px;font-weight:bold">gelirler.net</p>
<p style="margin:0 0 14px;font-size:16px;font-weight:bold">${escapeHtml(m.baslik)}</p>
${m.paragraflar.map((p) => `<p style="margin:0 0 12px;font-size:14px;line-height:1.5;white-space:pre-wrap">${escapeHtml(p)}</p>`).join("\n")}
<p style="margin:20px 0 8px"><a href="${escapeHtml(m.link)}" style="display:inline-block;background:#1e40af;color:#ffffff;text-decoration:none;font-size:14px;font-weight:bold;padding:11px 20px;border-radius:8px">${escapeHtml(m.linkMetni)}</a></p>
<p style="margin:16px 0 0;font-size:12px;color:#64748b">Bu e-postayı yanıtlamayın; yanıtınızı panelinizdeki destek ekranından yazabilirsiniz.</p>
</td></tr></table></td></tr></table></body></html>`;
  return resendGonder({ from: DESTEK_EMAIL_FROM, to: alicilar, subject: m.konu, text, html });
}

async function resendGonder(payload: { from: string; to: string[]; subject: string; text: string; html: string }) {
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      console.error("[bildirim] Resend hatası", res.status, await res.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (err) {
    console.error("[bildirim] Resend isteği başarısız", err);
    return false;
  }
}

/** @param no 10 haneli 5XXXXXXXXX biçiminde numara (bkz. normalizeTrMobile) */
export function sendVerificationSms(no: string, code: string): Promise<boolean> {
  return sendOtpSms(no, `gelirler.net dogrulama kodunuz: ${code}. Kodu kimseyle paylasmayin.`);
}

/** @param no 10 haneli 5XXXXXXXXX biçiminde numara (bkz. normalizeTrMobile) */
export function sendPasswordResetSms(no: string, code: string): Promise<boolean> {
  return sendOtpSms(
    no,
    `gelirler.net sifre sifirlama kodunuz: ${code}. Bu islemi siz istemediyseniz dikkate almayin.`,
  );
}

export function sendIcerikSifirlamaSms(no: string, code: string): Promise<boolean> {
  return sendOtpSms(
    no,
    `gelirler.net icerik sifirlama onay kodunuz: ${code}. Tum panel verileriniz silinecek. Siz istemediyseniz paylasmayin.`,
  );
}

/** Yönetim bilgilendirme SMS'i (ör. şifre belirleme bağlantısı). Netgsm OTP
 * kanalı kullanılır; bazı OTP paketleri bağlantı içeren mesajı reddedebilir. */
export function sendBilgiSms(no: string, msg: string): Promise<boolean> {
  return sendOtpSms(no, msg);
}

/** Netgsm OTP SMS. Mesaj en fazla 160 karakter; Türkçe karakter kodlama
 * sorunlarını önlemek için ASCII. */
async function sendOtpSms(no: string, msg: string): Promise<boolean> {
  if (!isSmsEnabled) return false;
  try {
    const auth = Buffer.from(`${NETGSM_USERCODE}:${NETGSM_PASSWORD}`).toString("base64");
    const res = await fetch("https://api.netgsm.com.tr/sms/rest/v2/otp", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ msgheader: NETGSM_MSGHEADER, msg: msg.slice(0, 160), no }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await res.json().catch(() => null)) as { code?: string; description?: string } | null;
    if (!res.ok || data?.code !== "00") {
      console.error("[bildirim] Netgsm hatası", res.status, data?.code, data?.description);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[bildirim] Netgsm isteği başarısız", err);
    return false;
  }
}

/** Web sitesi iletişim formu bildirimi — yanıtla denince doğrudan ziyaretçiye gider. */
export async function sendIletisimBildirimi(
  to: string[],
  m: { adSoyad: string; sirket: string; eposta: string; telefon: string; konu: string; mesaj: string },
): Promise<boolean> {
  const satirlar = [
    `Ad Soyad: ${m.adSoyad}`,
    m.sirket ? `Şirket: ${m.sirket}` : "",
    `E-posta: ${m.eposta}`,
    m.telefon ? `Telefon: ${m.telefon}` : "",
    `Konu: ${m.konu}`,
  ].filter(Boolean);
  const text = `Web sitesinden yeni iletişim mesajı\n\n${satirlar.join("\n")}\n\n${m.mesaj}`;
  if (!RESEND_API_KEY) {
    if (IS_PRODUCTION) return false;
    console.log(`[gelistirme] ${to.join(", ")} adresine iletişim formu e-postası\n${text}`);
    return true;
  }
  const html = `<!doctype html><html lang="tr"><body style="margin:0;background:#f5f7fb;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px" cellpadding="0" cellspacing="0">
<tr><td style="padding:28px">
<p style="margin:0 0 16px;font-size:18px;font-weight:bold">gelirler.net · İletişim formu</p>
${satirlar.map((s) => `<p style="margin:0 0 6px;font-size:14px">${escapeHtml(s)}</p>`).join("\n")}
<p style="margin:16px 0 0;font-size:14px;line-height:1.55;white-space:pre-wrap;border-top:1px solid #e2e8f0;padding-top:14px">${escapeHtml(m.mesaj)}</p>
<p style="margin:18px 0 0;font-size:12px;color:#64748b">Bu e-postayı yanıtladığınızda yanıtınız doğrudan ziyaretçiye (${escapeHtml(m.eposta)}) gider. Mesaj Kurucu Paneli &gt; Destek Talepleri ekranında da listelenir.</p>
</td></tr></table></td></tr></table></body></html>`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: DESTEK_EMAIL_FROM, to, reply_to: m.eposta, subject: `İletişim formu: ${m.konu} — ${m.adSoyad}`, text, html }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) console.error("[bildirim] Resend hatası (iletişim)", res.status);
    return res.ok;
  } catch (err) {
    console.error("[bildirim] iletişim e-postası gönderilemedi", err);
    return false;
  }
}
