import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

/**
 * Müşteri panellerinin (şimdilik mükellef) verileri — faturalar, cariler,
 * irsaliyeler, hatırlatıcılar, ayarlar vb. — hesap başına tek bir JSON
 * belge olarak public.panel_verileri tablosunda tutulur. Yalnızca sunucuda
 * çalışır; tabloya anon/authenticated erişimi kapalıdır.
 *
 * `surum`, aynı hesabın iki sekmede açık olduğu durumda bir sekmenin
 * diğerinin değişikliklerini fark etmeden ezmesini engeller (iyimser kilit).
 */

export type PanelAdi = "mukellef" | "smmm";

export async function getPanelVerisi(
  email: string,
  panel: PanelAdi,
): Promise<{ veri: Record<string, unknown>; surum: number } | null> {
  if (!isSupabaseAdminConfigured) return null;
  const { data, error } = await createAdminClient()
    .from("panel_verileri")
    .select("veri, surum")
    .eq("email", email.toLowerCase())
    .eq("panel", panel)
    .maybeSingle();
  if (error) {
    console.error("[panel-veri] okunamadı", error.message);
    throw new Error("panel verisi okunamadı");
  }
  return data ? { veri: (data.veri ?? {}) as Record<string, unknown>, surum: Number(data.surum) } : null;
}

export async function savePanelVerisi(
  email: string,
  panel: PanelAdi,
  veri: Record<string, unknown>,
  beklenenSurum: number,
): Promise<{ ok: true; surum: number } | { ok: false; hata: "catisma" | "sunucu" }> {
  const db = createAdminClient();
  const e = email.toLowerCase();
  const now = new Date().toISOString();

  if (beklenenSurum === 0) {
    const { error } = await db.from("panel_verileri").insert({ email: e, panel, veri, surum: 1, updated_at: now });
    if (!error) return { ok: true, surum: 1 };
    if (error.code === "23505") return { ok: false, hata: "catisma" };
    console.error("[panel-veri] eklenemedi", error.message);
    return { ok: false, hata: "sunucu" };
  }

  const { data, error } = await db
    .from("panel_verileri")
    .update({ veri, surum: beklenenSurum + 1, updated_at: now })
    .eq("email", e)
    .eq("panel", panel)
    .eq("surum", beklenenSurum)
    .select("surum");
  if (error) {
    console.error("[panel-veri] kaydedilemedi", error.message);
    return { ok: false, hata: "sunucu" };
  }
  if (!data || data.length === 0) return { ok: false, hata: "catisma" };
  return { ok: true, surum: Number(data[0].surum) };
}

export async function deletePanelVerisi(email: string, panel: PanelAdi): Promise<boolean> {
  const { error } = await createAdminClient()
    .from("panel_verileri")
    .delete()
    .eq("email", email.toLowerCase())
    .eq("panel", panel);
  if (error) {
    console.error("[panel-veri] silinemedi", error.message);
    return false;
  }
  return true;
}
