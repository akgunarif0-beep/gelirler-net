/**
 * TCMB "Gösterge Niteliğindeki Kurlar" (https://www.tcmb.gov.tr/kurlar/today.xml)
 * — yalnızca sunucuda çağrılır. Sonuç 30 dakika bellekte tutulur.
 */

export interface TcmbKur {
  kod: string;
  isim: string;
  birim: number;
  dovizAlis: number | null;
  dovizSatis: number | null;
  efektifAlis: number | null;
  efektifSatis: number | null;
}

export interface TcmbKurBulteni {
  /** Bültenin tarihi, ör. "12.12.2026" */
  tarih: string;
  bultenNo: string;
  kurlar: TcmbKur[];
  /** Sunucunun bülteni çektiği an (ISO) */
  alinma: string;
}

const URL = "https://www.tcmb.gov.tr/kurlar/today.xml";
const SURE = 30 * 60 * 1000;
let onbellek: { zaman: number; veri: TcmbKurBulteni } | null = null;

const alan = (blok: string, ad: string) => {
  const m = new RegExp(`<${ad}>([^<]*)</${ad}>`).exec(blok);
  return m ? m[1].trim() : "";
};
const sayi = (s: string) => {
  const n = Number(s.replace(",", "."));
  return s && Number.isFinite(n) && n > 0 ? n : null;
};

export function tcmbXmlCoz(xml: string): Omit<TcmbKurBulteni, "alinma"> {
  const bas = /<Tarih_Date[^>]*Tarih="([^"]+)"[^>]*Bulten_No="([^"]+)"/.exec(xml);
  const kurlar: TcmbKur[] = [];
  for (const m of xml.matchAll(/<Currency\b[^>]*Kod="([A-Z]{3})"[^>]*>([\s\S]*?)<\/Currency>/g)) {
    const b = m[2];
    kurlar.push({
      kod: m[1],
      isim: alan(b, "Isim"),
      birim: Number(alan(b, "Unit")) || 1,
      dovizAlis: sayi(alan(b, "ForexBuying")),
      dovizSatis: sayi(alan(b, "ForexSelling")),
      efektifAlis: sayi(alan(b, "BanknoteBuying")),
      efektifSatis: sayi(alan(b, "BanknoteSelling")),
    });
  }
  return { tarih: bas?.[1] ?? "", bultenNo: bas?.[2] ?? "", kurlar };
}

export async function tcmbKurlari(): Promise<TcmbKurBulteni> {
  if (onbellek && Date.now() - onbellek.zaman < SURE) return onbellek.veri;
  const yanit = await fetch(URL, {
    headers: { "User-Agent": "gelirler.net kur-servisi/1.0" },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!yanit.ok) throw new Error(`TCMB HTTP ${yanit.status}`);
  const cozum = tcmbXmlCoz(await yanit.text());
  if (cozum.kurlar.length === 0) throw new Error("TCMB yanıtında kur bulunamadı");
  const veri = { ...cozum, alinma: new Date().toISOString() };
  onbellek = { zaman: Date.now(), veri };
  return veri;
}
