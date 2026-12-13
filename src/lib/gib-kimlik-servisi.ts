/**
 * "GİB'den Sorgula" düğmelerinin kullandığı istemci tarafı yardımcı.
 *
 * Sorgu, sunucuda GİB'in herkese açık yayımladığı e-Fatura / e-İrsaliye
 * kayıtlı kullanıcı listesinde yapılır (bkz. src/lib/gib-mukellef.ts ve
 * scripts/gib-mukellef-guncelle.mjs). Listede kayıtlı olanlar için ünvan,
 * e-Fatura / e-İrsaliye durumu ve etiketler gelir. Vergi dairesi, adres ve
 * MERSİS bilgisi bu listede yoktur; kullanıcı elle girer.
 */

import { gibMukellefSorgulaAction } from "@/app/actions/gib-mukellef";
import type { GibSorguSonucu } from "./gib-numara";

export * from "./gib-numara";

export async function gibMukellefSorgula(numara: string): Promise<GibSorguSonucu> {
  try {
    return await gibMukellefSorgulaAction(numara);
  } catch {
    return { ok: false, hata: "Sorgu sırasında bağlantı hatası oluştu. Lütfen tekrar deneyin." };
  }
}
