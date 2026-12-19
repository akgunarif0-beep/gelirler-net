/**
 * Gelir / gider kategori ağacı. Varsayılan liste Tek Düzen Hesap Planı'ndaki
 * gelir tablosu hesaplarına (600, 602, 642, 649, 760, 770, 780…) göre
 * hazırlanmıştır; kullanıcı ekleyip düzenleyebilir. Raporlar (Gelir-Gider
 * Raporu) kayıtları bu ağacın kök kategorilerine göre toplar.
 */

export type KategoriTuru = "Ürün" | "Gelir" | "Gider";

export const GELIR_GIDER_KATEGORI_KEY = "tanimlar/gelir-gider-kategorileri";

type Tohum = [ad: string, ust: string, kod: string];

const GELIR: Tohum[] = [
  ["Satış Gelirleri", "—", "600"],
  ["Ürün Satışları", "Satış Gelirleri", "600"],
  ["Hizmet Gelirleri", "Satış Gelirleri", "600"],
  ["Yurtdışı Satışlar", "—", "601"],
  ["Diğer Gelirler", "—", "602"],
  ["Kira Gelirleri", "Diğer Gelirler", "602"],
  ["Komisyon Gelirleri", "Diğer Gelirler", "602"],
  ["Finansal Gelirler", "—", "642"],
  ["Faiz Gelirleri", "Finansal Gelirler", "642"],
  ["Kur Farkı Gelirleri", "Finansal Gelirler", "646"],
  ["Diğer Olağan Gelirler", "—", "649"],
];

const GIDER: Tohum[] = [
  ["Ticari Mal ve Hammadde Alışları", "—", "153"],
  ["Genel Yönetim Giderleri", "—", "770"],
  ["Kira", "Genel Yönetim Giderleri", "770"],
  ["Elektrik, Su, Doğalgaz", "Genel Yönetim Giderleri", "770"],
  ["İnternet ve Telefon", "Genel Yönetim Giderleri", "770"],
  ["Ofis ve Kırtasiye", "Genel Yönetim Giderleri", "770"],
  ["Muhasebe ve Müşavirlik", "Genel Yönetim Giderleri", "770"],
  ["Yazılım ve Abonelikler", "Genel Yönetim Giderleri", "770"],
  ["Bakım ve Onarım", "Genel Yönetim Giderleri", "770"],
  ["Personel Giderleri", "—", "770"],
  ["Maaş ve Ücretler", "Personel Giderleri", "770"],
  ["SGK İşveren Payı", "Personel Giderleri", "770"],
  ["Yemek ve Yol", "Personel Giderleri", "770"],
  ["Pazarlama, Satış ve Dağıtım", "—", "760"],
  ["Reklam ve Tanıtım", "Pazarlama, Satış ve Dağıtım", "760"],
  ["Kargo ve Nakliye", "Pazarlama, Satış ve Dağıtım", "760"],
  ["Pazaryeri Komisyonları", "Pazarlama, Satış ve Dağıtım", "760"],
  ["Araç Giderleri", "—", "770"],
  ["Yakıt", "Araç Giderleri", "770"],
  ["Araç Bakım, Sigorta, HGS", "Araç Giderleri", "770"],
  ["Finansman Giderleri", "—", "780"],
  ["Kredi Faizleri", "Finansman Giderleri", "780"],
  ["Banka Masraf ve Komisyonları", "Finansman Giderleri", "780"],
  ["Kur Farkı Giderleri", "Finansman Giderleri", "656"],
  ["Vergi, Resim ve Harçlar", "—", "770"],
  // Üretim yapan işletmeler için (7/A: 730). Listenin sonuna eklendi ki mevcut
  // tohum satırlarının kimlikleri değişmesin.
  ["Genel Üretim Giderleri", "—", "730"],
  ["Fabrika Kira ve Aidat", "Genel Üretim Giderleri", "730"],
  ["Fabrika Enerji (Elektrik, Doğalgaz)", "Genel Üretim Giderleri", "730"],
  ["Makine Bakım ve Onarım", "Genel Üretim Giderleri", "730"],
  ["Endirekt Malzeme ve Sarf", "Genel Üretim Giderleri", "730"],
  ["Endirekt İşçilik (Ustabaşı, Bakımcı)", "Genel Üretim Giderleri", "730"],
];

export function buildSeedGelirGiderKategorileri(): Record<string, string>[] {
  const satir = (tur: "Gelir" | "Gider", [ad, ust, kod]: Tohum, i: number) => ({
    __rowId: `ggk-${tur === "Gelir" ? "g" : "d"}-${i}`,
    Tür: tur,
    "Kategori Adı": ad,
    "Üst Kategori": ust,
    "Hesap Kodu": kod,
    Görsel: "—",
    Durum: "Aktif",
  });
  return [...GELIR.map((t, i) => satir("Gelir", t, i)), ...GIDER.map((t, i) => satir("Gider", t, i))];
}

/** Raporlarda otomatik kullanılan kategori adları. */
export const KREDI_FAIZI_KATEGORISI = "Kredi Faizleri";
export const KATEGORISIZ = "Kategorisiz";

export interface KategoriSecenegi {
  ad: string;
  /** "Genel Yönetim Giderleri › Kira" */
  yol: string;
  derinlik: number;
  kod: string;
}

/** Ağacı sırayla düzleştirir (select için girintili seçenekler). */
export function kategoriSecenekleri(rows: Record<string, string>[], tur?: "Gelir" | "Gider"): KategoriSecenegi[] {
  const liste = rows.filter((r) => (!tur || r.Tür === tur) && r.Durum !== "Pasif");
  const cocuklar = new Map<string, Record<string, string>[]>();
  const adlar = new Set(liste.map((r) => r["Kategori Adı"]));
  for (const r of liste) {
    const ust = r["Üst Kategori"] && r["Üst Kategori"] !== "—" && adlar.has(r["Üst Kategori"]) ? r["Üst Kategori"] : "__kok__";
    if (!cocuklar.has(ust)) cocuklar.set(ust, []);
    cocuklar.get(ust)!.push(r);
  }
  const sonuc: KategoriSecenegi[] = [];
  const gez = (ust: string, yol: string[], derinlik: number, ziyaret: Set<string>) => {
    for (const r of cocuklar.get(ust) ?? []) {
      const ad = r["Kategori Adı"];
      if (ziyaret.has(ad)) continue;
      ziyaret.add(ad);
      const yeniYol = [...yol, ad];
      sonuc.push({ ad, yol: yeniYol.join(" › "), derinlik, kod: r["Hesap Kodu"] && r["Hesap Kodu"] !== "—" ? r["Hesap Kodu"] : "" });
      gez(ad, yeniYol, derinlik + 1, ziyaret);
    }
  };
  gez("__kok__", [], 0, new Set());
  return sonuc;
}

/** Bir kategorinin kök (en üst) kategorisi; bulunamazsa kendisi. */
export function kokKategori(rows: Record<string, string>[], ad: string, tur?: "Gelir" | "Gider"): string {
  const bul = (a: string) => rows.find((r) => r["Kategori Adı"] === a && (!tur || r.Tür === tur));
  let simdiki = ad;
  for (let i = 0; i < 20; i++) {
    const r = bul(simdiki);
    const ust = r?.["Üst Kategori"];
    if (!r || !ust || ust === "—" || !bul(ust)) return simdiki;
    simdiki = ust;
  }
  return simdiki;
}
