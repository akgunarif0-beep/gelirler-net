/** Firma tanıtım sayfası (/firma/<slug>) — istemci ve sunucuda ortak yardımcılar. */

export interface FirmaSayfasiAyari {
  slug: string;
  yayinda: boolean;
  hakkimizda: string;
  vergiGoster: boolean;
  bankaGoster: boolean;
}

const TR: Record<string, string> = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u" };

/** "Örnek İşletme Ltd. Şti." → "ornek-isletme" */
export function slugUret(metin: string): string {
  const s = metin
    .split("")
    .map((c) => TR[c] ?? c)
    .join("")
    .toLowerCase()
    .replace(/\b(ltd|sti|a\.?s|anonim|limited|sirketi|san|tic|ve)\b\.?/g, " ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 50)
    .replace(/-+$/g, "");
  return s.length >= 3 ? s : "";
}

export const SLUG_DESENI = /^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$/;
