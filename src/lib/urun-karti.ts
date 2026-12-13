/**
 * Ürün / hizmet kartı modeli — Stok, Ürün/Hizmet, faturalar, teklif ve
 * sipariş ekranlarının ortak kullandığı tek ürün kaydı
 * ("stok/stok-karti-listesi"). Fiyatlar kartta KDV HARİÇ saklanır; KDV
 * kâr/maliyet hesabına girmez (alış KDV'si indirilecek, satış KDV'si
 * hesaplanan KDV'dir).
 */

export type UrunTuru = "Ürün" | "Hizmet";

export interface MaliyetKalemi {
  ad: string;
  /** KDV hariç, birim başına */
  tutar: number;
}

export interface UrunKarti {
  rowId?: string;
  tur: UrunTuru;
  kod: string;
  ad: string;
  barkod: string;
  kategori: string;
  marka: string;
  birim: string;
  gtip: string;
  /** KDV hariç birim alış fiyatı */
  alisFiyati: number;
  /** Yüzde, ör. 20 */
  alisKdv: number;
  /** KDV hariç birim satış fiyatı */
  satisFiyati: number;
  satisKdv: number;
  maliyetKalemleri: MaliyetKalemi[];
  stokTakibi: boolean;
  stokMiktari: number;
  kritikStok: number;
  depo: string;
  aktif: boolean;
  notlar: string;
}

/** "1.234,56 ₺" / "1234.56" / "%20" → sayı */
export function sayiCoz(v?: string | null): number {
  const t = (v ?? "").replace(/[^\d.,-]/g, "");
  if (!t) return 0;
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : (t.match(/\./g) ?? []).length > 1 ? Number(t.replace(/\./g, "")) : Number(t);
  return Number.isFinite(n) ? n : 0;
}

const para = (n: number) => `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;

export function karttanOku(r: Record<string, string>): UrunKarti {
  let kalemler: MaliyetKalemi[] = [];
  try {
    kalemler = r["Maliyet Kalemleri"] ? (JSON.parse(r["Maliyet Kalemleri"]) as MaliyetKalemi[]) : [];
  } catch {
    kalemler = [];
  }
  const tur: UrunTuru = r["Tür"] === "Hizmet" || (!r["Tür"] && /hizmet/i.test(r.Kategori ?? "")) ? "Hizmet" : "Ürün";
  const satisKdv = sayiCoz(r["KDV Oranı"] || "%20");
  return {
    rowId: r.__rowId,
    tur,
    kod: r["Stok Kodu"] ?? "",
    ad: r["Stok Adı"] ?? "",
    barkod: r.Barkod && r.Barkod !== "—" ? r.Barkod : "",
    kategori: r.Kategori && r.Kategori !== "—" ? r.Kategori : "",
    marka: r.Marka && r.Marka !== "—" ? r.Marka : "",
    birim: r.Birim || "Adet",
    gtip: r["GTİP"] && r["GTİP"] !== "—" ? r["GTİP"] : "",
    alisFiyati: r["Alış Fiyatı Sayı"] !== undefined ? Number(r["Alış Fiyatı Sayı"]) || 0 : sayiCoz(r["Alış Fiyatı"]),
    alisKdv: r["Alış KDV Oranı"] ? sayiCoz(r["Alış KDV Oranı"]) : satisKdv,
    satisFiyati: r["Satış Fiyatı Sayı"] !== undefined ? Number(r["Satış Fiyatı Sayı"]) || 0 : sayiCoz(r["Satış Fiyatı"]),
    satisKdv,
    maliyetKalemleri: kalemler.filter((k) => k && typeof k.ad === "string"),
    // Eski kartlarda alan yoksa: ürünlerde stok takibi açık, hizmetlerde kapalı
    stokTakibi: r["Stok Takibi"] ? r["Stok Takibi"] === "Evet" : tur === "Ürün",
    stokMiktari: sayiCoz(r["Stok Miktarı"]),
    kritikStok: sayiCoz(r["Kritik Stok"]),
    depo: r.Depo && r.Depo !== "—" ? r.Depo : "Merkez Depo",
    aktif: r.Durum !== "Pasif",
    notlar: r.Notlar ?? "",
  };
}

export function kartaYaz(k: UrunKarti): Record<string, string> {
  return {
    "Tür": k.tur,
    "Stok Kodu": k.kod,
    "Stok Adı": k.ad.trim(),
    Barkod: k.barkod.trim() || "—",
    Kategori: k.kategori || "—",
    Marka: k.marka || "—",
    Birim: k.birim,
    "GTİP": k.gtip.trim() || "—",
    "KDV Oranı": `%${k.satisKdv}`,
    "Alış KDV Oranı": `%${k.alisKdv}`,
    "Alış Fiyatı": para(k.alisFiyati),
    "Satış Fiyatı": para(k.satisFiyati),
    "Alış Fiyatı Sayı": String(k.alisFiyati),
    "Satış Fiyatı Sayı": String(k.satisFiyati),
    "Maliyet Kalemleri": JSON.stringify(k.maliyetKalemleri.filter((m) => m.ad.trim() || m.tutar)),
    "Stok Takibi": k.tur === "Ürün" && k.stokTakibi ? "Evet" : "Hayır",
    "Stok Miktarı": k.tur === "Ürün" && k.stokTakibi ? String(k.stokMiktari) : "—",
    "Kritik Stok": k.tur === "Ürün" && k.stokTakibi ? String(k.kritikStok) : "—",
    Depo: k.tur === "Ürün" && k.stokTakibi ? k.depo : "—",
    Durum: k.aktif ? "Aktif" : "Pasif",
    Notlar: k.notlar.trim(),
  };
}

export interface KarHesabi {
  satisHaric: number;
  satisKdvTutari: number;
  satisDahil: number;
  alisHaric: number;
  alisKdvTutari: number;
  ekMaliyet: number;
  toplamMaliyet: number;
  netKar: number;
  /** Kâr / satış (KDV hariç) */
  karMarji: number | null;
  /** Kâr / maliyet */
  maliyetUzeriKar: number | null;
}

export function karHesapla(k: Pick<UrunKarti, "alisFiyati" | "alisKdv" | "satisFiyati" | "satisKdv" | "maliyetKalemleri">): KarHesabi {
  const ekMaliyet = k.maliyetKalemleri.reduce((t, m) => t + (Number(m.tutar) || 0), 0);
  const toplamMaliyet = k.alisFiyati + ekMaliyet;
  const netKar = k.satisFiyati - toplamMaliyet;
  return {
    satisHaric: k.satisFiyati,
    satisKdvTutari: (k.satisFiyati * k.satisKdv) / 100,
    satisDahil: k.satisFiyati * (1 + k.satisKdv / 100),
    alisHaric: k.alisFiyati,
    alisKdvTutari: (k.alisFiyati * k.alisKdv) / 100,
    ekMaliyet,
    toplamMaliyet,
    netKar,
    karMarji: k.satisFiyati > 0 ? (netKar / k.satisFiyati) * 100 : null,
    maliyetUzeriKar: toplamMaliyet > 0 ? (netKar / toplamMaliyet) * 100 : null,
  };
}

/** Hedef kâr marjına (satış üzerinden %) göre KDV hariç satış fiyatı */
export function marjdanSatisFiyati(toplamMaliyet: number, marjYuzde: number): number {
  if (marjYuzde >= 100) return 0;
  return Math.round((toplamMaliyet / (1 - marjYuzde / 100)) * 100) / 100;
}

export function sonrakiStokKodu(satirlar: Record<string, string>[], tur: UrunTuru): string {
  const onek = tur === "Hizmet" ? "HZM" : "STK";
  const enBuyuk = satirlar.reduce((m, r) => {
    const x = new RegExp(`^${onek}(\\d+)$`, "i").exec(r["Stok Kodu"] ?? "");
    return Math.max(m, x ? Number(x[1]) : 0);
  }, 0);
  return `${onek}${String(enBuyuk + 1).padStart(5, "0")}`;
}
