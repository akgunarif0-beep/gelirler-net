"use client";

/**
 * Ana sayfa kartlarının canlı verisi. Tüm değerler kullanıcının girdiği
 * kayıtlardan anlık hesaplanır (faturalar, giderler, cariler, kasa/banka,
 * çek/senet, banka borçları). Tutarlar TL'dir; döviz belgeler kayıtlı kurla
 * çevrilir. Fatura tutarları KDV dahildir (tahsil/ödeme edilecek tutar).
 */

import { useMemo } from "react";
import { useMukellefStore, type MukellefStoreValue } from "@/lib/mukellef-store";
import { odemeDurumu, odemeYonu } from "@/lib/odeme-durumu";
import { BANKA_BORCLARI_STORE_KEY, borcDurumu, borcuOku } from "@/lib/banka-borc";
import { kurDegeri } from "@/lib/doviz-kuru-yardimci";
import { sayiCoz, tarihCoz } from "../reports/GercekRaporlar";

export interface AylikTahsilat {
  ay: number;
  satis: number;
  tahsil: number;
  vadesiGecen: number;
}

export interface PanoVerisi {
  yil: number;
  aylik: AylikTahsilat[];
  /** Alacaklar */
  tahsilEdilecekFatura: number;
  tahsilEdilecekFaturaAdet: number;
  gecikenTahsilat: number;
  gecikenTahsilatAdet: number;
  cariAlacak: number;
  portfoyCek: number;
  portfoySenet: number;
  /** Borçlar */
  odenecekFatura: number;
  odenecekFaturaAdet: number;
  gecikenOdeme: number;
  gecikenOdemeAdet: number;
  odenecekGider: number;
  odenecekGiderAdet: number;
  cariBorc: number;
  verilenCekSenet: number;
  bankaBorcu: number;
  gecikenTaksit: number;
  /** Nakit */
  kasa: number;
  banka: number;
  /** Toplamlar */
  toplamAlacak: number;
  toplamVarlik: number;
  toplamYukumluluk: number;
  kayitVar: boolean;
}

const BOS: Record<string, string>[] = [];

export function panoHesapla(store: MukellefStoreValue): PanoVerisi {
  const belge = (k: string) => store.getDocumentRows(k);
  const ekstra = (k: string) => store.getExtraRows(k, BOS);
  const kurlar = store.genelAyarlar?.kurlar;
  const tlye = (tutar: number, doviz?: string, kur?: string) => {
    if (!doviz || doviz === "TRY" || doviz === "TL" || doviz === "₺") return tutar;
    const k = Number(kur) || kurDegeri(kurlar, doviz) || 1;
    return tutar * k;
  };
  const bugun = new Date();
  const yil = bugun.getFullYear();
  const aylik: AylikTahsilat[] = Array.from({ length: 12 }, (_, ay) => ({ ay, satis: 0, tahsil: 0, vadesiGecen: 0 }));

  let tahsilEdilecekFatura = 0;
  let tahsilEdilecekFaturaAdet = 0;
  let gecikenTahsilat = 0;
  let gecikenTahsilatAdet = 0;
  let odenecekFatura = 0;
  let odenecekFaturaAdet = 0;
  let gecikenOdeme = 0;
  let gecikenOdemeAdet = 0;

  for (const modul of ["gelirler/satis-faturalari", "gelirler/alis-iade-faturalari", "giderler/alis-faturalari", "giderler/satis-iade-faturalari"]) {
    const yon = odemeYonu(modul)!;
    for (const r of belge(modul)) {
      const d = odemeDurumu(r, yon);
      const tl = (n: number) => tlye(n, r.__doviz, r.__kur);
      const kalan = tl(d.kalan);
      if (yon === "tahsilat") {
        if (kalan > 0) {
          tahsilEdilecekFatura += kalan;
          tahsilEdilecekFaturaAdet++;
        }
        if (d.gecikmis && kalan > 0) {
          gecikenTahsilat += kalan;
          gecikenTahsilatAdet++;
        }
      } else {
        if (kalan > 0) {
          odenecekFatura += kalan;
          odenecekFaturaAdet++;
        }
        if (d.gecikmis && kalan > 0) {
          gecikenOdeme += kalan;
          gecikenOdemeAdet++;
        }
      }
      // Tahsilat grafiği: yalnızca satış faturaları (iade satıştan düşülür)
      if (modul === "gelirler/satis-faturalari" || modul === "giderler/satis-iade-faturalari") {
        const t = tarihCoz(r.__tarih) ?? tarihCoz(r.tarih);
        if (!t || t.getFullYear() !== yil) continue;
        const isaret = modul === "gelirler/satis-faturalari" ? 1 : -1;
        const a = aylik[t.getMonth()];
        a.satis += isaret * tl(d.toplam);
        if (isaret > 0) {
          a.tahsil += tl(d.odenen);
          if (d.gecikmis) a.vadesiGecen += kalan;
        }
      }
    }
  }

  let odenecekGider = 0;
  let odenecekGiderAdet = 0;
  for (const g of ekstra("giderler/gider-listesi")) {
    if (g.Ödeme === "Ödendi") continue;
    const b = sayiCoz(g.Bakiye);
    if (b > 0) {
      odenecekGider += b;
      odenecekGiderAdet++;
    }
    const vade = tarihCoz(g["Ödeme Tarihi"]);
    if (vade && b > 0 && vade < new Date(yil, bugun.getMonth(), bugun.getDate())) {
      gecikenOdeme += b;
      gecikenOdemeAdet++;
    }
  }

  // Cari açılış bakiyeleri: "Borcu Var" → cari bize borçlu (alacağımız)
  let cariAlacak = 0;
  let cariBorc = 0;
  for (const c of ekstra("musteri-tedarikci/cari-listesi")) {
    const n = Number(c["Bakiye Sayi"]) || 0;
    if (!n) continue;
    const tl = tlye(n, c["Para Birimi"]);
    if (c["Bakiye Durum"] === "Borcu Var") cariAlacak += tl;
    else if (c["Bakiye Durum"] === "Alacağı Var") cariBorc += tl;
  }

  // Çek/senet: portföydeki alınanlar varlık, verilenler borç
  let portfoyCek = 0;
  let portfoySenet = 0;
  let verilenCekSenet = 0;
  for (const [anahtar, tur] of [
    ["cek-senet/cekler", "cek"],
    ["cek-senet/senetler", "senet"],
  ] as const) {
    for (const k of ekstra(anahtar)) {
      if (k.Durum && k.Durum !== "Portföyde") continue;
      const tl = tlye(sayiCoz(k.Tutar), k["Para Birimi"]);
      if (k.Tip === "Çıkış") verilenCekSenet += tl;
      else if (tur === "cek") portfoyCek += tl;
      else portfoySenet += tl;
    }
  }

  const hesaplar = ekstra("nakit/kasa-ve-bankalar");
  const kasa = hesaplar.filter((h) => /kasa/i.test(h.Tür ?? "")).reduce((t, h) => t + sayiCoz(h.Bakiye), 0);
  const banka = hesaplar.filter((h) => !/kasa/i.test(h.Tür ?? "")).reduce((t, h) => t + sayiCoz(h.Bakiye), 0);

  const borclar = ekstra(BANKA_BORCLARI_STORE_KEY).map(borcuOku).map((b) => borcDurumu(b));
  const bankaBorcu = borclar.reduce((t, d) => t + d.kalanBorc, 0);
  const gecikenTaksit = borclar.reduce((t, d) => t + d.geciken.length, 0);

  const toplamAlacak = tahsilEdilecekFatura + cariAlacak + portfoyCek + portfoySenet;
  const toplamVarlik = toplamAlacak + kasa + banka;
  const toplamYukumluluk = odenecekFatura + odenecekGider + cariBorc + verilenCekSenet + bankaBorcu;

  return {
    yil,
    aylik,
    tahsilEdilecekFatura,
    tahsilEdilecekFaturaAdet,
    gecikenTahsilat,
    gecikenTahsilatAdet,
    cariAlacak,
    portfoyCek,
    portfoySenet,
    odenecekFatura,
    odenecekFaturaAdet,
    gecikenOdeme,
    gecikenOdemeAdet,
    odenecekGider,
    odenecekGiderAdet,
    cariBorc,
    verilenCekSenet,
    bankaBorcu,
    gecikenTaksit,
    kasa,
    banka,
    toplamAlacak,
    toplamVarlik,
    toplamYukumluluk,
    kayitVar: aylik.some((a) => a.satis) || toplamVarlik !== 0 || toplamYukumluluk !== 0,
  };
}

export function usePanoVerisi(): PanoVerisi | null {
  const store = useMukellefStore();
  return useMemo(() => (store ? panoHesapla(store) : null), [store]);
}

export const tlBicim = (n: number, kesir = 2) =>
  `₺${n.toLocaleString("tr-TR", { minimumFractionDigits: kesir, maximumFractionDigits: kesir })}`;
