/**
 * Banka borçları (kredi, kredi kartı taksitleri, leasing…) ve taksit planı.
 *
 * Muhasebe notu: taksitin yalnızca faiz (+ faiz üzerinden alınan KKDF/BSMV)
 * kısmı gider yazılır (780 Finansman Giderleri); anapara geri ödemesi borcun
 * azalmasıdır, gider değildir. Nakit akışında ise taksitin tamamı çıkıştır.
 */

export const BANKA_BORCLARI_STORE_KEY = "nakit/banka-borclari";

export const BORC_TURLERI = [
  "Kredi",
  "Kredi Kartı",
  "Taşıt Kredisi",
  "Konut / İşyeri Kredisi",
  "KMH / Ek Hesap",
  "Rotatif / Spot Kredi",
  "Leasing",
  "Diğer",
] as const;

export type FaizDonemi = "Aylık" | "Yıllık";

export interface Taksit {
  no: number;
  /** YYYY-MM-DD */
  vade: string;
  tutar: number;
  faiz: number;
  /** Faiz üzerinden alınan KKDF + BSMV */
  vergi: number;
  anapara: number;
  /** Bu taksit sonrası kalan anapara */
  kalan: number;
  odendi: boolean;
  odemeTarihi?: string;
  /** Ödemenin düşüldüğü kasa/banka hesabı */
  odemeHesabi?: string;
}

export interface BankaBorcu {
  rowId?: string;
  banka: string;
  tur: string;
  aciklama: string;
  sozlesmeNo: string;
  anapara: number;
  faizOrani: number;
  faizDonemi: FaizDonemi;
  vergiOrani: number;
  vade: number;
  taksitTutari: number;
  /** Kredinin kullanıldığı tarih; ilk taksit bir ay sonradır. */
  baslangic: string;
  odemeHesabi: string;
  notlar: string;
  plan: Taksit[];
}

const yuvarla = (n: number) => Math.round(n * 100) / 100;

export function aylikOran(faizOrani: number, donem: FaizDonemi, vergiOrani = 0): number {
  const r = (faizOrani || 0) / 100 / (donem === "Yıllık" ? 12 : 1);
  return r * (1 + (vergiOrani || 0) / 100);
}

/** Eşit taksit (anüite) tutarı. */
export function anuite(anapara: number, aylikEfektifOran: number, vade: number): number {
  if (!anapara || !vade) return 0;
  if (!aylikEfektifOran) return yuvarla(anapara / vade);
  const r = aylikEfektifOran;
  return yuvarla((anapara * r) / (1 - Math.pow(1 + r, -vade)));
}

const pad = (n: number) => String(n).padStart(2, "0");
export const isoTarih = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function isoCoz(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Ay ekler; 31 Ocak + 1 ay → 28/29 Şubat gibi ay sonuna sabitlenir. */
export function ayEkle(iso: string, ay: number): string {
  const d = isoCoz(iso);
  const gun = d.getDate();
  const hedef = new Date(d.getFullYear(), d.getMonth() + ay, 1);
  const sonGun = new Date(hedef.getFullYear(), hedef.getMonth() + 1, 0).getDate();
  hedef.setDate(Math.min(gun, sonGun));
  return isoTarih(hedef);
}

/** Taksit planı üretir. Taksit tutarı verilmezse anüite kullanılır; son taksit kalan anaparayı kapatır. */
export function planOlustur(b: Pick<BankaBorcu, "anapara" | "faizOrani" | "faizDonemi" | "vergiOrani" | "vade" | "taksitTutari" | "baslangic">): Taksit[] {
  const n = Math.max(0, Math.floor(b.vade));
  if (!b.anapara || !n) return [];
  const rBrut = (b.faizOrani || 0) / 100 / (b.faizDonemi === "Yıllık" ? 12 : 1);
  const v = (b.vergiOrani || 0) / 100;
  const taksit = b.taksitTutari > 0 ? b.taksitTutari : anuite(b.anapara, rBrut * (1 + v), n);
  const plan: Taksit[] = [];
  let kalan = b.anapara;
  for (let i = 1; i <= n; i++) {
    const faiz = yuvarla(kalan * rBrut);
    const vergi = yuvarla(faiz * v);
    let anapara = yuvarla(taksit - faiz - vergi);
    if (i === n || anapara > kalan) anapara = yuvarla(kalan);
    if (anapara < 0) anapara = 0;
    kalan = yuvarla(kalan - anapara);
    plan.push({
      no: i,
      vade: ayEkle(b.baslangic, i),
      tutar: yuvarla(anapara + faiz + vergi),
      faiz,
      vergi,
      anapara,
      kalan,
      odendi: false,
    });
    if (kalan <= 0 && i < n) break;
  }
  return plan;
}

export interface BorcDurumu {
  toplamGeriOdeme: number;
  kalanBorc: number;
  kalanAnapara: number;
  odenenTaksit: number;
  taksitSayisi: number;
  geciken: Taksit[];
  siradaki: Taksit | null;
  toplamFaiz: number;
  kapandi: boolean;
}

export function borcDurumu(b: BankaBorcu, bugun = isoTarih(new Date())): BorcDurumu {
  const odenmemis = b.plan.filter((t) => !t.odendi);
  const sonOdenen = [...b.plan].reverse().find((t) => t.odendi);
  return {
    toplamGeriOdeme: yuvarla(b.plan.reduce((s, t) => s + t.tutar, 0)),
    kalanBorc: yuvarla(odenmemis.reduce((s, t) => s + t.tutar, 0)),
    kalanAnapara: yuvarla(odenmemis.reduce((s, t) => s + t.anapara, 0)),
    odenenTaksit: b.plan.length - odenmemis.length,
    taksitSayisi: b.plan.length,
    geciken: odenmemis.filter((t) => t.vade < bugun),
    siradaki: odenmemis[0] ?? null,
    toplamFaiz: yuvarla(b.plan.reduce((s, t) => s + t.faiz + t.vergi, 0)),
    kapandi: b.plan.length > 0 && odenmemis.length === 0 && !!sonOdenen,
  };
}

export function borcuOku(r: Record<string, string>): BankaBorcu {
  let plan: Taksit[] = [];
  try {
    plan = r.Plan ? (JSON.parse(r.Plan) as Taksit[]) : [];
  } catch {
    plan = [];
  }
  return {
    rowId: r.__rowId,
    banka: r.Banka ?? "",
    tur: r.Tür || "Kredi",
    aciklama: r.Açıklama ?? "",
    sozlesmeNo: r["Sözleşme No"] ?? "",
    anapara: Number(r["Ana Para"]) || 0,
    faizOrani: Number(r["Faiz Oranı"]) || 0,
    faizDonemi: r["Faiz Dönemi"] === "Yıllık" ? "Yıllık" : "Aylık",
    vergiOrani: Number(r["Vergi Oranı"]) || 0,
    vade: Number(r.Vade) || plan.length,
    taksitTutari: Number(r["Taksit Tutarı"]) || 0,
    baslangic: r["Kullanım Tarihi"] || isoTarih(new Date()),
    odemeHesabi: r["Ödeme Hesabı"] ?? "",
    notlar: r.Notlar ?? "",
    plan,
  };
}

export function borcuYaz(b: BankaBorcu): Record<string, string> {
  const d = borcDurumu(b);
  return {
    Banka: b.banka.trim(),
    Tür: b.tur,
    Açıklama: b.aciklama.trim(),
    "Sözleşme No": b.sozlesmeNo.trim(),
    "Ana Para": String(b.anapara),
    "Faiz Oranı": String(b.faizOrani),
    "Faiz Dönemi": b.faizDonemi,
    "Vergi Oranı": String(b.vergiOrani),
    Vade: String(b.vade),
    "Taksit Tutarı": String(b.taksitTutari),
    "Kullanım Tarihi": b.baslangic,
    "Ödeme Hesabı": b.odemeHesabi,
    Notlar: b.notlar.trim(),
    Plan: JSON.stringify(b.plan),
    "Kalan Borç": String(d.kalanBorc),
    Durum: d.kapandi ? "Kapandı" : "Açık",
  };
}
