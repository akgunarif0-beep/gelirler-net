"use server";

import { getSession } from "@/lib/auth";
import { tcmbKurlari, type TcmbKurBulteni } from "@/lib/tcmb-kur";

/** TCMB'nin günlük gösterge kurlarını döndürür (oturum gerektirir). */
export async function tcmbKurlariniGetir(): Promise<{ ok: true; bulten: TcmbKurBulteni } | { ok: false; hata: string }> {
  const session = await getSession();
  if (!session) return { ok: false, hata: "Oturum bulunamadı." };
  try {
    return { ok: true, bulten: await tcmbKurlari() };
  } catch (e) {
    console.error("[tcmb]", e instanceof Error ? e.message : e);
    return { ok: false, hata: "TCMB kurları şu an alınamadı. Lütfen biraz sonra tekrar deneyin." };
  }
}
