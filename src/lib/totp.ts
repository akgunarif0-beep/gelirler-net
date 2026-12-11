// RFC 6238 (TOTP) ve RFC 4226 (HOTP) uyumlu, tamamen bağımlılıksız, tarayıcının
// yerleşik Web Crypto API'si (SubtleCrypto) ile çalışan bir Zaman Tabanlı Tek
// Kullanımlık Şifre uygulaması. Google Authenticator, Microsoft Authenticator,
// Authy gibi tüm standart kimlik doğrulayıcı uygulamalarıyla tam uyumludur —
// bu demo projede harici bir paket kurulamadığından (bkz. package.json), QR
// kod yerine "manuel giriş anahtarı" akışı kullanılır; bu da authenticator
// uygulamalarının resmi olarak desteklediği, QR taramayla birebir eşdeğer bir
// kurulum yöntemidir.
//
// Kullanım yeri: Kurucu > Ayarlar > Roller & İzinler — 2 aşamalı doğrulama
// (bkz. kurucu-store.tsx'teki twoFactor state'i ve SettingsSection.tsx).

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Authenticator uygulamalarının "manuel giriş" ekranına uygun, rastgele
 * 160 bitlik (20 bayt) bir Base32 gizli anahtar üretir. */
export function generateBase32Secret(byteLength = 20): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

/** İnsan tarafından okunması/kopyalanması kolay olsun diye anahtarı 4'erli
 * gruplara ayırır (örn. "JBSW Y3DP EHPK 3PXP"). */
export function formatSecretForDisplay(secret: string): string {
  return secret.replace(/(.{4})/g, "$1 ").trim();
}

function base32ToBytes(base32: string): Uint8Array<ArrayBuffer> {
  const clean = base32.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const output: number[] = [];
  for (const char of clean) {
    const idx = BASE32_ALPHABET.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(output);
}

// Web Crypto'nun BufferSource tipi, TypeScript'in daha yeni lib.dom
// sürümlerinde Uint8Array<ArrayBuffer> ister (Uint8Array<ArrayBufferLike>
// değil) — bu yüzden parametre/dönüş tipleri burada açıkça ArrayBuffer'a
// sabitlenir (runtime'da zaten her zaman gerçek bir ArrayBuffer kullanılıyor).
async function hmacSha1(
  keyBytes: Uint8Array<ArrayBuffer>,
  message: Uint8Array<ArrayBuffer>,
): Promise<Uint8Array<ArrayBuffer>> {
  const key = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, message);
  return new Uint8Array(signature);
}

/** RFC 4226'daki 8 baytlık, büyük-uçlu (big-endian) 64 bit sayaç gösterimi. */
function counterToBytes(counter: number): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(8);
  let value = counter;
  for (let i = 7; i >= 0; i--) {
    bytes[i] = value % 256;
    value = Math.floor(value / 256);
  }
  return bytes;
}

async function hotp(secret: string, counter: number, digits = 6): Promise<string> {
  const keyBytes = base32ToBytes(secret);
  const counterBytes = counterToBytes(counter);
  const hmac = await hmacSha1(keyBytes, counterBytes);
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(binary % 10 ** digits).padStart(digits, "0");
}

/** Şu anki 30 saniyelik zaman diliminde geçerli olan 6 haneli TOTP kodunu
 * üretir — Authenticator uygulamasının ekranında gördüğünüz kod tam olarak
 * budur (test/doğrulama amaçlı; normal akışta kullanıcı kodu kendi
 * uygulamasından okur). */
export async function currentTotp(secret: string, periodSeconds = 30, digits = 6): Promise<string> {
  const counter = Math.floor(Date.now() / 1000 / periodSeconds);
  return hotp(secret, counter, digits);
}

/** Kullanıcının girdiği 6 haneli kodu doğrular. Saat kaymalarına (clock
 * drift) tolerans tanımak için bir önceki ve bir sonraki 30 saniyelik
 * pencereyi de kontrol eder — gerçek authenticator uygulamalarının
 * sunucu tarafı doğrulamasında standart olan yaklaşımdır. */
export async function verifyTotp(
  secret: string,
  token: string,
  periodSeconds = 30,
  digits = 6,
  windowSize = 1,
): Promise<boolean> {
  const cleanToken = token.trim();
  if (!/^\d{6}$/.test(cleanToken)) return false;
  const currentCounter = Math.floor(Date.now() / 1000 / periodSeconds);
  for (let drift = -windowSize; drift <= windowSize; drift++) {
    const code = await hotp(secret, currentCounter + drift, digits);
    if (code === cleanToken) return true;
  }
  return false;
}

/** Authenticator uygulamalarının QR ile taramak için kullandığı standart
 * otpauth:// URI'si. Bu demo projede QR render edilmiyor (bkz. dosya başı
 * notu) ama bazı uygulamalar bu linki "linkten ekle" seçeneğiyle de kabul
 * eder. */
export function buildOtpAuthUrl(secret: string, accountLabel: string, issuer = "gelirler.net"): string {
  const label = encodeURIComponent(`${issuer}:${accountLabel}`);
  const params = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: "6",
    period: "30",
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}
