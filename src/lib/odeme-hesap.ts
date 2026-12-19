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
import type { OdemeKodu, OdemeYonu } from "@/lib/odeme-durumu";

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
