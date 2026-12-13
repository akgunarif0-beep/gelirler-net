import type { DovizKuru } from "./mukellef-store";
import type { TcmbKurBulteni } from "./tcmb-kur";

/** Varsayılan olarak listede tutulan para birimleri */
export const VARSAYILAN_DOVIZLER = ["USD", "EUR", "GBP", "CHF"];

const bicim = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 4, maximumFractionDigits: 4 });

/**
 * Mevcut kur listesini TCMB bülteniyle günceller: listedeki (ve varsayılan)
 * para birimlerinin kuru TCMB'den alınır; TCMB'de olmayan manuel kurlar korunur.
 * TCMB kurları "Unit" başınadır (ör. 100 JPY) — burada 1 birime çevrilir.
 */
export function tcmbKurlariniBirlestir(onceki: DovizKuru[], bulten: TcmbKurBulteni): DovizKuru[] {
  const kodlar = [...new Set([...VARSAYILAN_DOVIZLER, ...onceki.map((k) => k.birim)])];
  return kodlar
    .map((kod): DovizKuru | null => {
      const t = bulten.kurlar.find((k) => k.kod === kod);
      if (t?.dovizAlis) {
        return {
          id: `tcmb-${kod}`,
          birim: kod,
          kur: bicim(t.dovizAlis / t.birim),
          satis: t.dovizSatis ? bicim(t.dovizSatis / t.birim) : undefined,
          tarih: bulten.tarih,
          kaynak: "TCMB",
        };
      }
      return onceki.find((k) => k.birim === kod) ?? null;
    })
    .filter((k): k is DovizKuru => k !== null);
}

/** Kur listesinden bir para biriminin kurunu sayı olarak döndürür (yoksa null). */
export function kurDegeri(kurlar: DovizKuru[] | undefined, kod: string): number | null {
  const k = kurlar?.find((x) => x.birim === kod);
  if (!k) return null;
  const n = Number(k.kur.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? n : null;
}
