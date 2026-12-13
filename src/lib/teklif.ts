/**
 * Fiyat teklifi veri modeli ve hesaplama — hem teklif formu (TeklifOlustur)
 * hem PDF çıktısı (teklif-pdf.ts) bunu kullanır. Tarayıcı/sunucu bağımsızdır.
 */

export interface TeklifKalemVerisi {
  urun: string;
  /** Ürün adının altında gösterilen açıklama (isteğe bağlı) */
  aciklama: string;
  miktar: number;
  birim: string;
  birimFiyat: number;
  /** Yüzde, ör. 20 */
  kdvOran: number;
  /** Satır iskontosu, yüzde */
  iskontoOran: number;
  /** İsteğe bağlı ürün görseli (küçültülmüş JPEG data URL) */
  gorsel?: string;
}

export interface TeklifMusteri {
  unvan: string;
  yetkili: string;
  adres: string;
  ilIlce: string;
  vkn: string;
  vergiDairesi: string;
  telefon: string;
  eposta: string;
}

/** Teklifi veren firma (teklif oluşturulduğu andaki bilgiler saklanır; logo
 * saklanmaz, çıktı alınırken Teklif Tasarımı'ndaki güncel logo kullanılır). */
export interface TeklifVeren {
  unvan: string;
  adres: string;
  telefon: string;
  gsm: string;
  eposta: string;
  website: string;
  vergiDairesi: string;
  vergiNo: string;
  /** Başlık bandı, ör. "Fiyat Teklifi" */
  baslik: string;
  /** Alt bant metni (boşsa web adresi) */
  altBilgi: string;
}

export interface TeklifVerisi {
  veren?: TeklifVeren;
  teklifNo: string;
  /** "YYYY-MM-DDTHH:mm" (yerel) */
  teklifTarihi: string;
  vadeTarihi: string;
  doviz: string;
  proje: string;
  temsilci: string;
  lokasyon: string;
  /** "YYYY-MM-DD" ya da boş */
  termin: string;
  gecerlilikSure: number;
  gecerlilikBirim: "İş Günü" | "Gün";
  musteri: TeklifMusteri;
  kalemler: TeklifKalemVerisi[];
  /** Genel (alt) iskonto tutarı */
  altIskonto: number;
  /** Teklifin altındaki açıklama alanı */
  aciklama: string;
  /** Ödeme / banka (IBAN) bilgileri — açıklamanın altında ayrı kutuda */
  odemeBilgileri?: string;
}

export interface TeklifSatirHesabi {
  brut: number;
  satirIskonto: number;
  net: number;
}

export interface TeklifToplamlari {
  satirlar: TeklifSatirHesabi[];
  tutar: number;
  satirIskonto: number;
  altIskonto: number;
  araToplam: number;
  kdvToplam: number;
  /** KDV oranına göre dağılım (oran → tutar) */
  kdvDagilimi: { oran: number; matrah: number; kdv: number }[];
  genelToplam: number;
}

const yuvarla = (n: number) => Math.round(n * 100) / 100;

export function hesaplaTeklif(v: Pick<TeklifVerisi, "kalemler" | "altIskonto">): TeklifToplamlari {
  const satirlar = v.kalemler.map((k) => {
    const brut = yuvarla((k.miktar || 0) * (k.birimFiyat || 0));
    const satirIskonto = yuvarla(brut * Math.min(Math.max(k.iskontoOran || 0, 0), 100) / 100);
    return { brut, satirIskonto, net: yuvarla(brut - satirIskonto) };
  });
  const tutar = yuvarla(satirlar.reduce((a, s) => a + s.brut, 0));
  const satirIskonto = yuvarla(satirlar.reduce((a, s) => a + s.satirIskonto, 0));
  const netToplam = yuvarla(tutar - satirIskonto);
  const altIskonto = yuvarla(Math.min(Math.max(v.altIskonto || 0, 0), netToplam));
  const altOran = netToplam > 0 ? altIskonto / netToplam : 0;

  const dagilim = new Map<number, { matrah: number; kdv: number }>();
  v.kalemler.forEach((k, i) => {
    const matrah = satirlar[i].net * (1 - altOran);
    const d = dagilim.get(k.kdvOran) ?? { matrah: 0, kdv: 0 };
    d.matrah += matrah;
    d.kdv += (matrah * (k.kdvOran || 0)) / 100;
    dagilim.set(k.kdvOran, d);
  });
  const kdvDagilimi = [...dagilim.entries()]
    .map(([oran, d]) => ({ oran, matrah: yuvarla(d.matrah), kdv: yuvarla(d.kdv) }))
    .sort((a, b) => b.oran - a.oran);
  const kdvToplam = yuvarla(kdvDagilimi.reduce((a, d) => a + d.kdv, 0));
  const araToplam = yuvarla(netToplam - altIskonto);
  return {
    satirlar,
    tutar,
    satirIskonto,
    altIskonto,
    araToplam,
    kdvToplam,
    kdvDagilimi,
    genelToplam: yuvarla(araToplam + kdvToplam),
  };
}

export function formatSayi(n: number): string {
  return n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatMiktar(n: number): string {
  return n.toLocaleString("tr-TR", { maximumFractionDigits: 3 });
}

const BIRLER = ["", "Bir", "İki", "Üç", "Dört", "Beş", "Altı", "Yedi", "Sekiz", "Dokuz"];
const ONLAR = ["", "On", "Yirmi", "Otuz", "Kırk", "Elli", "Altmış", "Yetmiş", "Seksen", "Doksan"];

/** 0–999 arası sayıyı yazıyla (ör. 7 → "Yedi", 15 → "On Beş") */
export function sayiYaziyla(n: number): string {
  const s = Math.floor(Math.abs(n));
  if (s === 0) return "Sıfır";
  if (s > 999) return String(s);
  const y = Math.floor(s / 100);
  const o = Math.floor((s % 100) / 10);
  const b = s % 10;
  return [y ? (y === 1 ? "Yüz" : `${BIRLER[y]} Yüz`) : "", ONLAR[o], BIRLER[b]].filter(Boolean).join(" ");
}

export function tarihSaatGoster(yerel: string): string {
  const d = new Date(yerel);
  if (Number.isNaN(d.getTime())) return "—";
  const tarih = d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const saat = d.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  return `${tarih} ${saat}`;
}

export function tarihGoster(yerel: string): string {
  if (!yerel) return "—";
  const d = new Date(yerel.length === 10 ? `${yerel}T00:00` : yerel);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Mevcut teklif numaralarından bir sonrakini üretir: TKLF-000001, TKLF-000002 ... */
export function sonrakiTeklifNo(mevcutlar: string[]): string {
  let max = 0;
  for (const no of mevcutlar) {
    const m = /^TKLF-(\d+)$/.exec(no ?? "");
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `TKLF-${String(max + 1).padStart(6, "0")}`;
}
