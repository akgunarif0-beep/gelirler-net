/**
 * İş emirlerinin stok etkisi: tamamlanan emir hammaddeleri stoktan düşer,
 * mamulü stoğa ekler. Faturalardaki gibi (bkz. belge-stok.ts) emir her
 * kaydedildiğinde önce o emrin eski hareketleri geri alınır, sonra yenileri
 * yazılır — emir düzenlense, geri alınsa ya da silinse de stok doğru kalır.
 */

import type { MukellefStoreValue } from "@/lib/mukellef-store";
import { karttanOku } from "@/lib/urun-karti";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "@/app/mukellef/_components/stok/StokKartiEkle";
import { STOK_HAREKETLERI_STORE_KEY } from "@/app/mukellef/_components/stok/DepoHareketleri";

export interface UretimStokKalemi {
  stokRowId?: string;
  ad: string;
  miktar: number;
  yon: 1 | -1;
  lot?: string;
}

const BOS: Record<string, string>[] = [];
const yuvarla = (v: number) => Math.round(v * 1000) / 1000;
let sayac = 0;
const hareketId = () => `stok-hareket-u-${Date.now()}-${++sayac}`;
const kucuk = (s: string) => s.trim().toLocaleLowerCase("tr-TR");

/**
 * @param kalemler null → emir silindi / tamamlanmadı: yalnızca eski hareketler geri alınır
 * @returns eksiye düşen ürünler (uyarı için)
 */
export function uretimStokunuGuncelle(
  store: MukellefStoreValue,
  opts: { belgeId: string; belgeNo: string; aciklama: string; tarih: string; kalemler: UretimStokKalemi[] | null },
): string[] {
  const stokSeed = buildSeedStokRows();
  const kartlar = store.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed).map((r) => ({ r, k: karttanOku(r) }));
  const kartBul = (rowId?: string, ad?: string) =>
    (rowId ? kartlar.find((x) => x.r.__rowId === rowId) : undefined) ??
    (ad ? kartlar.find((x) => kucuk(x.k.ad) === kucuk(ad)) : undefined);

  const delta = new Map<string, number>();
  const ekle = (rowId: string, v: number) => delta.set(rowId, (delta.get(rowId) ?? 0) + v);

  const eskiHareketler = store.getExtraRows(STOK_HAREKETLERI_STORE_KEY, BOS).filter((h) => h.__belgeId === opts.belgeId);
  for (const h of eskiHareketler) {
    const kart = kartBul(h.__stokRowId, h["Ürün Adı"]);
    const m = Number(h.Miktar) || 0;
    if (kart && m) ekle(kart.r.__rowId!, h["Hareket Türü"] === "Giriş" ? -m : m);
  }

  const yeniHareketler: Record<string, string>[] = [];
  if (opts.kalemler) {
    const toplam = new Map<string, { miktar: number; lot?: string }>();
    for (const k of opts.kalemler) {
      if (!(k.miktar > 0)) continue;
      const kart = kartBul(k.stokRowId, k.ad);
      if (!kart || kart.k.tur !== "Ürün" || !kart.k.stokTakibi) continue;
      const anahtar = `${kart.r.__rowId}|${k.yon}`;
      const o = toplam.get(anahtar);
      toplam.set(anahtar, { miktar: (o?.miktar ?? 0) + k.miktar, lot: k.lot ?? o?.lot });
    }
    for (const [anahtar, { miktar, lot }] of toplam) {
      const [rowId, yonS] = anahtar.split("|");
      const yon = Number(yonS) as 1 | -1;
      const kart = kartBul(rowId)!;
      ekle(rowId, yon * miktar);
      yeniHareketler.push({
        __rowId: hareketId(),
        __belgeId: opts.belgeId,
        __stokRowId: rowId,
        Tarih: opts.tarih,
        "Hareket Türü": yon === 1 ? "Giriş" : "Çıkış",
        Depo: kart.k.depo || "—",
        "Ürün Adı": kart.k.ad,
        Miktar: String(yuvarla(miktar)),
        "Belge No": opts.belgeNo,
        Açıklama: `${opts.aciklama}${lot ? ` · Lot ${lot}` : ""}`,
      });
    }
  }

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
