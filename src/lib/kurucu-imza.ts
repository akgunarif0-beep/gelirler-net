/**
 * Kurucu oturum çerezinin imzası. Kurucu girişi Supabase Auth kullanmadığı
 * için kimlik yalnızca çerezle taşınır; imzasız bir "1" değeri tarayıcıda
 * elle yazılarak taklit edilebilirdi. Çerez artık
 *   <bitiş-zamanı-ms>.<HMAC-SHA256(e-posta|bitiş)>
 * biçimindedir ve hem proxy'de hem getSession'da doğrulanır. Anahtar,
 * sunucudaki KURUCU_ADMIN_PASSWORD ve SUPABASE_SECRET_KEY'den türetilir —
 * yönetici şifresi değişince tüm kurucu oturumları kendiliğinden düşer.
 *
 * Web Crypto kullanır: hem Node hem Edge çalışma ortamında çalışır.
 */

const enc = new TextEncoder();

type Amac = "kurucu" | "lisans-sync";

function anahtarMetni(amac: Amac): string | null {
  const gizli = process.env.SUPABASE_SECRET_KEY ?? "";
  if (amac === "kurucu") {
    const parola = process.env.KURUCU_ADMIN_PASSWORD;
    if (!parola) return null;
    return `gn-kurucu-oturum:${parola}:${gizli}`;
  }
  return gizli ? `gn-${amac}:${gizli}` : null;
}

async function hmac(mesaj: string, amac: Amac = "kurucu"): Promise<string | null> {
  const metin = anahtarMetni(amac);
  if (!metin) return null;
  const key = await crypto.subtle.importKey("raw", enc.encode(metin), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const imza = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(mesaj)));
  let s = "";
  for (const b of imza) s += b.toString(16).padStart(2, "0");
  return s;
}

export async function kurucuImzasiOlustur(email: string, sureMs: number): Promise<string | null> {
  const bitis = Date.now() + sureMs;
  const imza = await hmac(`${email.toLowerCase()}|${bitis}`);
  return imza ? `${bitis}.${imza}` : null;
}

export async function kurucuImzasiGecerli(deger: string | undefined, email: string | undefined): Promise<boolean> {
  if (!deger || !email) return false;
  const [bitisS, imza] = deger.split(".");
  const bitis = Number(bitisS);
  if (!bitis || !imza || bitis < Date.now()) return false;
  const beklenen = await hmac(`${email.toLowerCase()}|${bitis}`);
  if (!beklenen || beklenen.length !== imza.length) return false;
  let fark = 0;
  for (let i = 0; i < imza.length; i++) fark |= imza.charCodeAt(i) ^ beklenen.charCodeAt(i);
  return fark === 0;
}

/** Müşteri oturumlarında lisans/rol çerezlerinin en son ne zaman veritabanıyla
 * eşitlendiğini gösteren imzalı damga (bkz. proxy.ts). İmzasız olsaydı
 * kullanıcı bu çerezi elle sonsuz süreli yazıp lisans çerezini değiştirerek
 * ödeme yapmadan paneli kullanabilirdi. */
export async function syncDamgasiOlustur(email: string, sureMs: number): Promise<string | null> {
  const bitis = Date.now() + sureMs;
  const imza = await hmac(`${email.toLowerCase()}|${bitis}`, "lisans-sync");
  return imza ? `${bitis}.${imza}` : null;
}

export async function syncDamgasiGecerli(deger: string | undefined, email: string | undefined): Promise<boolean> {
  if (!deger || !email) return false;
  const [bitisS, imza] = deger.split(".");
  const bitis = Number(bitisS);
  if (!bitis || !imza || bitis < Date.now()) return false;
  const beklenen = await hmac(`${email.toLowerCase()}|${bitis}`, "lisans-sync");
  if (!beklenen || beklenen.length !== imza.length) return false;
  let fark = 0;
  for (let i = 0; i < imza.length; i++) fark |= imza.charCodeAt(i) ^ beklenen.charCodeAt(i);
  return fark === 0;
}
