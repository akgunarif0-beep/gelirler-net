"use server";

import { getSession } from "@/lib/auth";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { savePanelVerisi } from "@/lib/panel-veri-store";

/** Tek bir hesabın panel verisi için üst sınır (JSON olarak) */
const MAX_BOYUT = 5 * 1024 * 1024;

/**
 * Mükellef panelindeki değişiklikleri kaydeder (bkz. MukellefStoreProvider
 * otomatik kayıt). Yönetici önizlemesinde hiçbir şey kaydedilmez.
 */
export async function panelVerisiKaydet(
  veri: unknown,
  beklenenSurum: number,
): Promise<{ ok: true; surum: number } | { ok: false; hata: "oturum" | "boyut" | "catisma" | "sunucu" }> {
  const session = await getSession();
  if (!session || session.isKurucu || session.role !== "mukellef") return { ok: false, hata: "oturum" };
  if (!isSupabaseAdminConfigured) return { ok: false, hata: "sunucu" };
  if (!veri || typeof veri !== "object" || Array.isArray(veri)) return { ok: false, hata: "sunucu" };
  if (!Number.isInteger(beklenenSurum) || beklenenSurum < 0) return { ok: false, hata: "sunucu" };
  if (JSON.stringify(veri).length > MAX_BOYUT) return { ok: false, hata: "boyut" };

  return savePanelVerisi(session.email, "mukellef", veri as Record<string, unknown>, beklenenSurum);
}
