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

/** Filtre seçenekleri (liste ekranı). */
export function odemeFiltreSecenekleri(yon: OdemeYonu): string[] {
  return [odemeEtiketi("bekliyor", yon), odemeEtiketi("kismi", yon), GECIKMIS, odemeEtiketi("tam", yon)];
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

/** Belge satırından ödeme durumunu hesaplar (__odeme, __odenen, __toplam, __vade alanları). */
export function odemeDurumu(r: Record<string, string>, yon: OdemeYonu, bugun = bugunIso()): OdemeDurumu {
  const kod: OdemeKodu = r.__odeme === "tam" || r.__odeme === "kismi" ? r.__odeme : "bekliyor";
  const toplam = Number(r.__toplam) || 0;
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
