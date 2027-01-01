/**
 * Fatura tahsilat / ödemelerinin kasa ve banka hesaplarına yansıması.
 *
 * Her belge için yapılan tahsilat (veya ödeme) "nakit/hesap-hareketleri"
 * listesine belge kimliğiyle (__belgeId) bir hareket olarak yazılır ve seçilen
 * hesabın bakiyesi o kadar artar (tahsilat) ya da azalır (ödeme). Durum veya
 * hesap sonradan değiştirilirse önce belgenin eski hareketleri geri alınır, sonra
 * yenisi yazılır — fatura kaç kez düzeltilirse düzeltilsin bakiyeler doğru kalır.
 * Fatura silinince hareket de geri alınır.
 */

import type { MukellefStoreValue } from "@/lib/mukellef-store";
import type { OdemeKaydi, OdemeKodu, OdemeYonu } from "@/lib/odeme-durumu";

export const KASA_BANKA_KEY = "nakit/kasa-ve-bankalar";
export const HESAP_HAREKETLERI_KEY = "nakit/hesap-hareketleri";
export const SON_ODEME_HESABI_KEY = "odeme/son-hesap";

const BOS: Record<string, string>[] = [];

export interface OdemeHesabi {
  rowId: string;
  ad: string;
  tur: string;
  kasaMi: boolean;
}

export function odemeHesaplari(satirlar: Record<string, string>[]): OdemeHesabi[] {
  return satirlar
    .filter((r) => r.__rowId && r["Hesap Adı"])
    .map((r) => ({ rowId: r.__rowId, ad: r["Hesap Adı"], tur: r.Tür || "", kasaMi: /kasa/i.test(r.Tür || "") }));
}

/** "-1.234,56 ₺" → -1234.56 */
export function bakiyeCoz(s?: string): number {
  const ham = (s ?? "").trim();
  const neg = /^-/.test(ham);
  const t = ham.replace(/[^\d.,]/g, "");
  if (!t) return 0;
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t);
  return Number.isFinite(n) ? (neg ? -n : n) : 0;
}
export const bakiyeYaz = (n: number) =>
  `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;

const yuvarla = (n: number) => Math.round(n * 100) / 100;
let sayac = 0;
const hareketId = () => `hh-${Date.now().toString(36)}-${++sayac}`;
const trTarih = (iso: string) => (iso ? iso.slice(0, 10).split("-").reverse().join(".") : new Date().toLocaleDateString("tr-TR"));

/**
 * Belgenin hesap etkisini yeniden kurar ve belge satırına yazılacak alanları döndürür.
 *
 * @param odenenBelge belge para biriminde tahsil edilen/ödenen tutar (0 → hareket yok)
 * @param kur         belge dövizliyse TL kuru (TL belgede 1)
 * @param hesapId     seçilen kasa/banka hesabının satır kimliği ("" → hesaba yansıtma)
 */
export function odemeyiHesabaYansit(
  store: MukellefStoreValue,
  o: {
    belgeId: string;
    yon: OdemeYonu;
    kod: OdemeKodu;
    odenenBelge: number;
    kur: number;
    hesapId: string;
    tarih: string;
    belgeNo: string;
    belgeTuru: string;
    cari: string;
  },
): Record<string, string> {
  const hesaplar = store.getExtraRows(KASA_BANKA_KEY, BOS);
  const delta = new Map<string, number>();
  const ekle = (id: string, n: number) => delta.set(id, (delta.get(id) ?? 0) + n);

  // 1) Bu belgenin önceki hareketlerini geri al
  const eskiler = store.getExtraRows(HESAP_HAREKETLERI_KEY, BOS).filter((h) => h.__belgeId === o.belgeId);
  for (const h of eskiler) {
    const t = Number(h.__tutar) || 0;
    if (h.__hesapId && t) ekle(h.__hesapId, -t);
  }

  // 2) Yeni hareket
  const hesap = hesaplar.find((h) => h.__rowId === o.hesapId);
  const tl = yuvarla((o.kod === "bekliyor" ? 0 : o.odenenBelge) * (o.kur > 0 ? o.kur : 1));
  const isaretli = o.yon === "tahsilat" ? tl : -tl;
  let yeni: Record<string, string> | null = null;
  if (hesap && tl > 0) {
    ekle(hesap.__rowId!, isaretli);
    yeni = {
      __rowId: hareketId(),
      __belgeId: o.belgeId,
      __hesapId: hesap.__rowId!,
      __tutar: String(isaretli),
      __tarih: o.tarih.slice(0, 10),
      Tarih: trTarih(o.tarih),
      Hesap: hesap["Hesap Adı"],
      "Hareket Türü": o.yon === "tahsilat" ? "Giriş" : "Çıkış",
      Tutar: bakiyeYaz(tl),
      "Belge No": o.belgeNo || "—",
      Açıklama: `${o.yon === "tahsilat" ? "Tahsilat" : "Ödeme"} — ${o.belgeTuru}${o.cari ? ` — ${o.cari}` : ""}`,
    };
  }

  // 3) Bakiyeleri tek seferde güncelle
  for (const [id, d] of delta) {
    if (!yuvarla(d)) continue;
    const h = hesaplar.find((x) => x.__rowId === id);
    if (!h) continue;
    store.updateExtraRow(KASA_BANKA_KEY, id, { Bakiye: bakiyeYaz(bakiyeCoz(h.Bakiye) + d) }, BOS);
  }
  for (const h of eskiler) store.deleteExtraRow(HESAP_HAREKETLERI_KEY, h.__rowId!, BOS, true);
  if (yeni) store.addExtraRow(HESAP_HAREKETLERI_KEY, yeni, BOS);

  return {
    __odemeHesapId: yeni ? o.hesapId : "",
    __odemeHesap: yeni ? hesap!["Hesap Adı"] : "",
    __hesabaYansiyan: yeni ? String(isaretli) : "0",
  };
}

/**
 * Birden çok tahsilat/ödeme (taksit) kaydını hesaplara yansıtır: belgenin eski hareketleri geri alınır,
 * her kayıt kendi tarihi ve hesabıyla ayrı bir hareket olarak yazılır. Belge satırına yazılacak
 * özet alanları (__odeme, __odenen, son tarih/hesap, __tahsilatlar) döndürür.
 */
export function odemeKayitlariniYansit(
  store: MukellefStoreValue,
  o: {
    belgeId: string;
    yon: OdemeYonu;
    toplam: number;
    kayitlar: OdemeKaydi[];
    kur: number;
    belgeNo: string;
    belgeTuru: string;
    cari: string;
  },
): Record<string, string> {
  const hesaplar = store.getExtraRows(KASA_BANKA_KEY, BOS);
  const delta = new Map<string, number>();
  const ekle = (id: string, n: number) => delta.set(id, (delta.get(id) ?? 0) + n);
  const eskiler = store.getExtraRows(HESAP_HAREKETLERI_KEY, BOS).filter((h) => h.__belgeId === o.belgeId);
  for (const h of eskiler) {
    const t = Number(h.__tutar) || 0;
    if (h.__hesapId && t) ekle(h.__hesapId, -t);
  }
  const kayitlar = [...o.kayitlar].filter((k) => k.tutar > 0).sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
  const yeniler: Record<string, string>[] = [];
  let yansiyan = 0;
  kayitlar.forEach((k, i) => {
    const hesap = hesaplar.find((h) => h.__rowId === k.hesapId);
    const tl = yuvarla(k.tutar * (o.kur > 0 ? o.kur : 1));
    if (!hesap || tl <= 0) return;
    const isaretli = o.yon === "tahsilat" ? tl : -tl;
    ekle(hesap.__rowId!, isaretli);
    yansiyan += isaretli;
    const taksit = kayitlar.length > 1 ? ` (${i + 1}/${kayitlar.length})` : "";
    yeniler.push({
      __rowId: hareketId(),
      __belgeId: o.belgeId,
      __hesapId: hesap.__rowId!,
      __tutar: String(isaretli),
      __tarih: k.tarih.slice(0, 10),
      Tarih: trTarih(k.tarih),
      Hesap: hesap["Hesap Adı"],
      "Hareket Türü": o.yon === "tahsilat" ? "Giriş" : "Çıkış",
      Tutar: bakiyeYaz(tl),
      "Belge No": o.belgeNo || "—",
      Açıklama: `${o.yon === "tahsilat" ? "Tahsilat" : "Ödeme"}${taksit} — ${o.belgeTuru}${o.cari ? ` — ${o.cari}` : ""}`,
    });
  });
  for (const [id, d] of delta) {
    if (!yuvarla(d)) continue;
    const h = hesaplar.find((x) => x.__rowId === id);
    if (!h) continue;
    store.updateExtraRow(KASA_BANKA_KEY, id, { Bakiye: bakiyeYaz(bakiyeCoz(h.Bakiye) + d) }, BOS);
  }
  for (const h of eskiler) store.deleteExtraRow(HESAP_HAREKETLERI_KEY, h.__rowId!, BOS, true);
  for (const y of yeniler) store.addExtraRow(HESAP_HAREKETLERI_KEY, y, BOS);

  const odenen = yuvarla(kayitlar.reduce((t, k) => t + k.tutar, 0));
  const kod: OdemeKodu = odenen <= 0 ? "bekliyor" : o.toplam > 0 && odenen >= o.toplam - 0.005 ? "tam" : "kismi";
  const son = kayitlar[kayitlar.length - 1];
  const sonHesap = son ? hesaplar.find((h) => h.__rowId === son.hesapId) : undefined;
  return {
    __tahsilatlar: JSON.stringify(kayitlar),
    __odeme: kod,
    __odenen: String(kod === "tam" ? o.toplam : odenen),
    __odemeTarihi: son ? son.tarih : "",
    __odemeHesapId: sonHesap ? son!.hesapId : "",
    __odemeHesap: sonHesap ? sonHesap["Hesap Adı"] : "",
    __hesabaYansiyan: String(yuvarla(yansiyan)),
  };
}

/** Belge silinirken hesap hareketini geri alır. */
export function odemeHesabiniGeriAl(store: MukellefStoreValue, belgeId: string) {
  odemeyiHesabaYansit(store, {
    belgeId,
    yon: "tahsilat",
    kod: "bekliyor",
    odenenBelge: 0,
    kur: 1,
    hesapId: "",
    tarih: "",
    belgeNo: "",
    belgeTuru: "",
    cari: "",
  });
}
