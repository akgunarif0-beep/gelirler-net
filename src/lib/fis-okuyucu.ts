/**
 * Fiş / fatura görselinden (veya PDF'ten) gider bilgisi okuma — yalnızca
 * sunucuda. Anthropic Claude API'sinin görsel/PDF okuma özelliği kullanılır.
 *
 * Ortam değişkenleri (sunucuda .env.local):
 *   ANTHROPIC_API_KEY   Anthropic Console'dan alınan API anahtarı
 *   ANTHROPIC_MODEL     (isteğe bağlı) kullanılacak model, varsayılan claude-haiku-4-5
 */

export interface FisOkumaSonucu {
  tedarikci: string | null;
  vkn: string | null;
  fisNo: string | null;
  /** YYYY-MM-DD */
  tarih: string | null;
  /** KDV dahil toplam */
  toplam: number | null;
  kdvTutari: number | null;
  /** Yüzde, ör. 20 */
  kdvOrani: number | null;
  aciklama: string | null;
}

export const DESTEKLENEN_TURLER = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "application/pdf"]);

export function fisOkuyucuHazirMi() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

const TALIMAT = `Bu, Türkiye'de düzenlenmiş bir alışveriş fişi, yazar kasa fişi, gider pusulası veya fatura.
Belgeden gider kaydı için gereken bilgileri oku ve YALNIZCA aşağıdaki JSON nesnesini döndür (başka metin yazma):
{"tedarikci": string|null, "vkn": string|null, "fisNo": string|null, "tarih": "YYYY-MM-DD"|null, "toplam": number|null, "kdvTutari": number|null, "kdvOrani": number|null, "aciklama": string|null}
Kurallar:
- tedarikci: belgeyi düzenleyen işletmenin ünvanı.
- vkn: düzenleyenin 10 haneli vergi numarası ya da 11 haneli T.C. kimlik numarası (yalnızca rakam).
- fisNo: fiş/fatura numarası.
- toplam: KDV dahil ödenen toplam tutar (TL, nokta ondalık ayırıcı, ör. 1234.56).
- kdvTutari: toplam KDV (birden fazla oran varsa toplamı).
- kdvOrani: tek oran varsa yüzde olarak (0, 1, 10 veya 20); birden fazla oran varsa en yüksek tutarlı olanı.
- aciklama: gider türünü 2-4 kelimeyle özetle (ör. "Akaryakıt", "Kırtasiye malzemesi", "Yemek").
- Okunamayan ya da belgede olmayan alanlar için null kullan; tahmin uydurma.`;

function sayi(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string") {
    let t = v.replace(/[^\d.,-]/g, "");
    if (t.includes(",") && t.lastIndexOf(",") > t.lastIndexOf(".")) t = t.replace(/\./g, "").replace(",", ".");
    const n = Number(t.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}
const metin = (v: unknown, n = 160) => (typeof v === "string" && v.trim() ? v.trim().slice(0, n) : null);

export async function fisOku(girdi: { turu: string; base64: string }): Promise<FisOkumaSonucu> {
  const anahtar = process.env.ANTHROPIC_API_KEY;
  if (!anahtar) throw new Error("yapilandirilmadi");
  const icerik =
    girdi.turu === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: girdi.base64 } }
      : { type: "image", source: { type: "base64", media_type: girdi.turu, data: girdi.base64 } };

  const yanit = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": anahtar,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || "claude-haiku-4-5",
      max_tokens: 500,
      temperature: 0,
      messages: [{ role: "user", content: [icerik, { type: "text", text: TALIMAT }] }],
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!yanit.ok) {
    const govde = await yanit.text().catch(() => "");
    console.error("[fis-oku] API hatası", yanit.status, govde.slice(0, 300));
    throw new Error(`api-${yanit.status}`);
  }
  const veri = (await yanit.json()) as { content?: { type: string; text?: string }[] };
  const yazi = (veri.content ?? []).map((c) => c.text ?? "").join("");
  const json = /\{[\s\S]*\}/.exec(yazi)?.[0];
  if (!json) throw new Error("bos-yanit");
  let ham: Record<string, unknown>;
  try {
    ham = JSON.parse(json) as Record<string, unknown>;
  } catch {
    throw new Error("bos-yanit");
  }
  const tarih = metin(ham.tarih, 10);
  const vkn = metin(ham.vkn, 20)?.replace(/\D/g, "") ?? null;
  return {
    tedarikci: metin(ham.tedarikci),
    vkn: vkn && (vkn.length === 10 || vkn.length === 11) ? vkn : null,
    fisNo: metin(ham.fisNo, 40),
    tarih: tarih && /^\d{4}-\d{2}-\d{2}$/.test(tarih) ? tarih : null,
    toplam: sayi(ham.toplam),
    kdvTutari: sayi(ham.kdvTutari),
    kdvOrani: sayi(ham.kdvOrani),
    aciklama: metin(ham.aciklama, 80),
  };
}
