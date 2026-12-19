import { createAdminClient } from "@/lib/supabase/admin";

/** PayTR siparişleri (public.paytr_siparisler) — yalnızca sunucuda. */

export type SiparisDurumu = "bekliyor" | "odendi" | "basarisiz";

export interface PaytrSiparisi {
  id: string;
  merchantOid: string;
  email: string;
  rol: string;
  plan: string;
  donem: "aylik" | "yillik";
  tutar: number;
  durum: SiparisDurumu;
  testMode: boolean;
  odenenTutar: number | null;
  odemeTipi: string | null;
  hata: string | null;
  createdAt: string;
  sonucAt: string | null;
}

const KOLONLAR = "id, merchant_oid, email, rol, plan, donem, tutar, durum, test_mode, odenen_tutar, odeme_tipi, hata, created_at, sonuc_at";

function map(r: Record<string, unknown>): PaytrSiparisi {
  return {
    id: String(r.id),
    merchantOid: String(r.merchant_oid),
    email: String(r.email),
    rol: String(r.rol),
    plan: String(r.plan),
    donem: r.donem === "yillik" ? "yillik" : "aylik",
    tutar: Number(r.tutar),
    durum: (r.durum as SiparisDurumu) ?? "bekliyor",
    testMode: Boolean(r.test_mode),
    odenenTutar: r.odenen_tutar == null ? null : Number(r.odenen_tutar),
    odemeTipi: (r.odeme_tipi as string) ?? null,
    hata: (r.hata as string) ?? null,
    createdAt: String(r.created_at),
    sonucAt: (r.sonuc_at as string) ?? null,
  };
}

export async function siparisOlustur(s: Pick<PaytrSiparisi, "merchantOid" | "email" | "rol" | "plan" | "donem" | "tutar" | "testMode">): Promise<boolean> {
  const { error } = await createAdminClient().from("paytr_siparisler").insert({
    merchant_oid: s.merchantOid,
    email: s.email.toLowerCase(),
    rol: s.rol,
    plan: s.plan,
    donem: s.donem,
    tutar: s.tutar,
    test_mode: s.testMode,
  });
  if (error) console.error("[paytr] sipariş yazılamadı", error.message);
  return !error;
}

export async function siparisGetir(merchantOid: string): Promise<PaytrSiparisi | null> {
  const { data } = await createAdminClient().from("paytr_siparisler").select(KOLONLAR).eq("merchant_oid", merchantOid).maybeSingle();
  return data ? map(data) : null;
}

/**
 * Siparişi yalnızca "bekliyor" durumundaysa sonuçlandırır ve sonuçlandıranın
 * bu çağrı olup olmadığını döner — PayTR aynı bildirimi birden çok kez
 * gönderebildiği için lisans yalnızca ilk bildirimde tanımlanır.
 */
export async function siparisSonuclandir(
  merchantOid: string,
  sonuc: { durum: "odendi" | "basarisiz"; odenenTutar?: number; odemeTipi?: string; hata?: string },
): Promise<PaytrSiparisi | null> {
  const { data } = await createAdminClient()
    .from("paytr_siparisler")
    .update({
      durum: sonuc.durum,
      odenen_tutar: sonuc.odenenTutar ?? null,
      odeme_tipi: sonuc.odemeTipi ?? null,
      hata: sonuc.hata ?? null,
      sonuc_at: new Date().toISOString(),
    })
    .eq("merchant_oid", merchantOid)
    .eq("durum", "bekliyor")
    .select(KOLONLAR);
  return data?.[0] ? map(data[0]) : null;
}

export async function sonSiparisler(limit = 30): Promise<PaytrSiparisi[]> {
  const { data } = await createAdminClient().from("paytr_siparisler").select(KOLONLAR).order("created_at", { ascending: false }).limit(limit);
  return (data ?? []).map(map);
}
