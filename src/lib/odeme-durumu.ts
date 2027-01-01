/**
 * Faturaların ödeme / tahsilat durumu. Satış faturası ve alış iadesinde para
 * bize gelir (tahsilat); alış faturası ve satış iadesinde biz öderiz (ödeme).
 * "Gecikmiş" ayrıca saklanmaz: ödenmemiş (veya kısmi ödenmiş) bir belgenin
 * vadesi geçtiyse her gösterimde yeniden hesaplanır.
 */

export type OdemeKodu = "bekliyor" | "kismi" | "tam";
export type OdemeYonu = "tahsilat" | "odeme";

const TAHSILAT = new Set(["gelirler/satis-faturalari", "gelirler/alis-iade-faturalari"]);
const ODEME = new Set(["giderler/alis-faturalari", "giderler/satis-iade-faturalari"]);

export function odemeYonu(moduleKey: string): OdemeYonu | null {
  return TAHSILAT.has(moduleKey) ? "tahsilat" : ODEME.has(moduleKey) ? "odeme" : null;
}

export function odemeEtiketi(kod: OdemeKodu, yon: OdemeYonu): string {
  if (kod === "tam") return yon === "tahsilat" ? "Tahsil Edildi" : "Ödendi";
  if (kod === "kismi") return yon === "tahsilat" ? "Kısmi Tahsil" : "Kısmi Ödendi";
  return yon === "tahsilat" ? "Tahsil Bekliyor" : "Ödenecek";
}

export const GECIKMIS = "Gecikmiş";

/** Tamamı ödenmemiş belgeler (bekleyen + kısmi, gecikmişler dahil) — takip listesi filtresi. */
export function acikEtiketi(yon: OdemeYonu): string {
  return yon === "tahsilat" ? "Tahsil Edilmeyenler" : "Ödenmeyenler";
}

/** Filtre seçenekleri (liste ekranı). */
export function odemeFiltreSecenekleri(yon: OdemeYonu): string[] {
  return [acikEtiketi(yon), odemeEtiketi("bekliyor", yon), odemeEtiketi("kismi", yon), GECIKMIS, odemeEtiketi("tam", yon)];
}

/** Filtre menüsünde seçeneğin altında görünen kısa açıklama ve renk. */
export function odemeFiltreAciklamasi(secim: string, yon: OdemeYonu): { aciklama: string; renk: string } {
  if (secim === acikEtiketi(yon)) return { aciklama: "Bekleyen + kısmi, gecikenler dahil", renk: "#1E40AF" };
  if (secim === odemeEtiketi("bekliyor", yon)) return { aciklama: "Hiç ödeme alınmamış", renk: "#D97706" };
  if (secim === odemeEtiketi("kismi", yon)) return { aciklama: "Bir kısmı ödendi, kalan var", renk: "#2563EB" };
  if (secim === GECIKMIS) return { aciklama: "Vadesi geçmiş, kalan var", renk: "#DC2626" };
  return { aciklama: "Tamamı ödendi", renk: "#059669" };
}

/** Ödeme durumu filtresi: "açık" ve "kısmi" seçenekleri gecikmiş olanları da kapsar. */
export function odemeFiltresineUyar(r: Record<string, string>, yon: OdemeYonu, secim: string): boolean {
  const d = odemeDurumu(r, yon);
  // Eski sürümdeki uzun etiket ("Tahsil Edilmeyenler (Bekleyen + Kısmi)") de açık filtre sayılır.
  if (secim === acikEtiketi(yon) || secim.startsWith(acikEtiketi(yon))) return d.kod !== "tam";
  if (secim === odemeEtiketi("kismi", yon)) return d.kod === "kismi";
  if (secim === odemeEtiketi("bekliyor", yon)) return d.kod === "bekliyor" && !d.gecikmis;
  if (secim === GECIKMIS) return d.gecikmis;
  if (secim === odemeEtiketi("tam", yon)) return d.kod === "tam";
  return true;
}

/** Bir belgeye yapılan tek bir tahsilat / ödeme (taksit). Tutar belge para biriminde. */
export interface OdemeKaydi {
  id: string;
  /** YYYY-MM-DD */
  tarih: string;
  tutar: number;
  /** Yansıdığı kasa/banka hesabının satır kimliği ("" → hesaba yansımadı) */
  hesapId: string;
}

/**
 * Belgenin tahsilat / ödeme kayıtları. Yeni kayıtlar `__tahsilatlar` alanında tutulur; bu alan yoksa
 * (eski belge) mevcut ödeme bilgisi tek bir kayıt sayılır.
 */
export function odemeKayitlari(r: Record<string, string>): OdemeKaydi[] {
  if (r.__tahsilatlar) {
    try {
      const l = JSON.parse(r.__tahsilatlar) as OdemeKaydi[];
      if (Array.isArray(l)) return l.filter((k) => k && Number(k.tutar) > 0).map((k) => ({ ...k, tutar: Number(k.tutar) }));
    } catch {
      /* bozuk kayıt: aşağıdaki eski biçime düş */
    }
  }
  const kod = r.__odeme;
  if (kod !== "tam" && kod !== "kismi") return [];
  const tutar = kod === "tam" ? Number(r.__toplam) || 0 : Number(r.__odenen) || 0;
  return tutar > 0 ? [{ id: "k1", tarih: (r.__odemeTarihi || r.__tarih || "").slice(0, 10), tutar, hesapId: r.__odemeHesapId || "" }] : [];
}

export interface OdemeDurumu {
  kod: OdemeKodu;
  /** Ekranda gösterilen etiket ("Gecikmiş" dahil) */
  etiket: string;
  gecikmis: boolean;
  gecikmeGun: number;
  toplam: number;
  odenen: number;
  kalan: number;
  vade: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
export const bugunIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function tutarMetniCoz(s?: string): number {
  const t = (s ?? "").replace(/[^\d.,]/g, "");
  if (!t) return 0;
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t);
  return Number.isFinite(n) ? n : 0;
}

/** Belge satırından ödeme durumunu hesaplar (__odeme, __odenen, __toplam, __vade alanları). */
export function odemeDurumu(r: Record<string, string>, yon: OdemeYonu, bugun = bugunIso()): OdemeDurumu {
  const kod: OdemeKodu = r.__odeme === "tam" || r.__odeme === "kismi" ? r.__odeme : "bekliyor";
  // Eski/örnek kayıtlarda __toplam yoksa listedeki "Tutar" metninden okunur ("2.500,00 TRY", "₺52.650,25")
  const toplam = Number(r.__toplam) || tutarMetniCoz(r.tutar ?? r.Tutar);
  const odenen = kod === "tam" ? toplam : kod === "kismi" ? Math.min(Number(r.__odenen) || 0, toplam || Infinity) : 0;
  const vade = (r.__vade || "").slice(0, 10);
  const gecikmis = kod !== "tam" && !!vade && vade < bugun;
  const gecikmeGun = gecikmis
    ? Math.round((new Date(`${bugun}T00:00:00`).getTime() - new Date(`${vade}T00:00:00`).getTime()) / 86400000)
    : 0;
  return {
    kod,
    etiket: gecikmis ? GECIKMIS : odemeEtiketi(kod, yon),
    gecikmis,
    gecikmeGun,
    toplam,
    odenen,
    kalan: Math.max(0, toplam - odenen),
    vade,
  };
}

/** Rozet renkleri: tamamı ödendi yeşil, kısmi mavi, bekliyor sarı, gecikmiş kırmızı. */
export function odemeTonu(d: Pick<OdemeDurumu, "kod" | "gecikmis">): "success" | "info" | "warning" | "destructive" {
  if (d.kod === "tam") return "success";
  if (d.gecikmis) return "destructive";
  return d.kod === "kismi" ? "info" : "warning";
}
