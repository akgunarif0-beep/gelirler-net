/**
 * Faturaların stok etkisi. Bir belge kaydedilir, düzenlenir veya silinirken
 * önce o belgenin daha önce oluşturduğu stok hareketleri geri alınır, sonra
 * (varsa) yeni kalemlere göre hareketler yeniden yazılır. Böylece fatura
 * kaç kez düzeltilirse düzeltilsin stok miktarı doğru kalır.
 *
 * Satış faturası ve alış iadesi stoktan düşer; alış faturası ve satış iadesi
 * stoğa girer. İrsaliyeler stok hareketi üretmez (çift kayıt olmasın).
 */

import type { MukellefStoreValue } from "@/lib/mukellef-store";
import { karttanOku } from "@/lib/urun-karti";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "@/app/mukellef/_components/stok/StokKartiEkle";
import { STOK_HAREKETLERI_STORE_KEY } from "@/app/mukellef/_components/stok/DepoHareketleri";

export const STOK_YONU: Record<string, { yon: 1 | -1; tur: "Giriş" | "Çıkış" }> = {
  "gelirler/satis-faturalari": { yon: -1, tur: "Çıkış" },
  "gelirler/alis-iade-faturalari": { yon: -1, tur: "Çıkış" },
  "giderler/alis-faturalari": { yon: 1, tur: "Giriş" },
  "giderler/satis-iade-faturalari": { yon: 1, tur: "Giriş" },
};

export interface StokKalemi {
  stokRowId?: string;
  urun: string;
  miktar: number;
}

const BOS: Record<string, string>[] = [];
const yuvarla = (n: number) => Math.round(n * 1000) / 1000;
let sayac = 0;
const hareketId = () => `stok-hareket-${Date.now()}-${++sayac}`;

/**
 * @param belgeId   belgenin __rowId'si
 * @param eskiNo    belgenin önceki numarası (eski kayıtlardaki hareketleri bulmak için)
 * @param kalemler  yeni kalemler; null → belge silindi, yalnızca geri alınır
 * @returns eksiye düşen ürünlerin listesi (uyarı için)
 */
export function belgeStokunuGuncelle(
  store: MukellefStoreValue,
  opts: {
    moduleKey: string;
    docNoun: string;
    belgeId: string;
    eskiNo?: string;
    yeniNo: string;
    cari: string;
    kalemler: StokKalemi[] | null;
  },
): string[] {
  const yon = STOK_YONU[opts.moduleKey];
  const stokSeed = buildSeedStokRows();
  const kartlar = store.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed).map((r) => ({ r, k: karttanOku(r) }));
  const kartBul = (rowId?: string, ad?: string) =>
    (rowId ? kartlar.find((x) => x.r.__rowId === rowId) : undefined) ??
    (ad ? kartlar.find((x) => x.k.ad.toLocaleLowerCase("tr-TR") === ad.toLocaleLowerCase("tr-TR")) : undefined);

  const delta = new Map<string, number>();
  const ekle = (rowId: string, n: number) => delta.set(rowId, (delta.get(rowId) ?? 0) + n);

  // 1) Bu belgenin önceki hareketlerini geri al
  const eskiHareketler = store
    .getExtraRows(STOK_HAREKETLERI_STORE_KEY, BOS)
    .filter(
      (h) =>
        h.__belgeId === opts.belgeId ||
        (!h.__belgeId && !!opts.eskiNo && h["Belge No"] === opts.eskiNo && (h.Açıklama ?? "").startsWith(`${opts.docNoun} — `)),
    );
  for (const h of eskiHareketler) {
    const kart = kartBul(h.__stokRowId, h["Ürün Adı"]);
    const miktar = Number(h.Miktar) || 0;
    if (kart && miktar) ekle(kart.r.__rowId!, h["Hareket Türü"] === "Giriş" ? -miktar : miktar);
  }

  // 2) Yeni kalemlerin hareketleri
  const yeniHareketler: Record<string, string>[] = [];
  if (yon && opts.kalemler) {
    const toplam = new Map<string, number>();
    for (const k of opts.kalemler) {
      if (!k.urun.trim() || !(k.miktar > 0)) continue;
      const kart = kartBul(k.stokRowId, k.stokRowId ? undefined : k.urun);
      if (!kart || !kart.k.stokTakibi || kart.k.tur !== "Ürün") continue;
      toplam.set(kart.r.__rowId!, (toplam.get(kart.r.__rowId!) ?? 0) + k.miktar);
    }
    for (const [rowId, miktar] of toplam) {
      const kart = kartBul(rowId)!;
      ekle(rowId, yon.yon * miktar);
      yeniHareketler.push({
        __rowId: hareketId(),
        __belgeId: opts.belgeId,
        __stokRowId: rowId,
        Tarih: new Date().toLocaleDateString("tr-TR"),
        "Hareket Türü": yon.tur,
        Depo: kart.k.depo || "—",
        "Ürün Adı": kart.k.ad,
        Miktar: String(yuvarla(miktar)),
        "Belge No": opts.yeniNo,
        Açıklama: `${opts.docNoun} — ${opts.cari}`,
      });
    }
  }

  // 3) Stok miktarlarını tek seferde güncelle
  const eksiye: string[] = [];
  for (const [rowId, d] of delta) {
    if (!d) continue;
    const kart = kartBul(rowId);
    if (!kart || !kart.k.stokTakibi) continue;
    const yeni = yuvarla(kart.k.stokMiktari + d);
    if (yeni < 0) eksiye.push(`${kart.k.ad} (${yeni.toLocaleString("tr-TR")})`);
    store.updateExtraRow(STOK_LISTESI_STORE_KEY, rowId, { "Stok Miktarı": String(yeni) }, stokSeed);
  }
  for (const h of eskiHareketler) store.deleteExtraRow(STOK_HAREKETLERI_STORE_KEY, h.__rowId!, BOS, true);
  for (const h of yeniHareketler) store.addExtraRow(STOK_HAREKETLERI_STORE_KEY, h, BOS);
  return eksiye;
}
