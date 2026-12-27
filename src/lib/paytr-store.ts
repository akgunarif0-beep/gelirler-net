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
  iadeTutar: number;
  iadeAt: string | null;
  iadeNotu: string | null;
  bildirimSayisi: number;
  sonBildirimAt: string | null;
  hataKodu: string | null;
  taksit: number | null;
  kartMarka: string | null;
  maskeliKart: string | null;
}

const KOLONLAR =
  "id, merchant_oid, email, rol, plan, donem, tutar, durum, test_mode, odenen_tutar, odeme_tipi, hata, created_at, sonuc_at, iade_tutar, iade_at, iade_notu, bildirim_sayisi, son_bildirim_at, hata_kodu, taksit, kart_marka, masked_pan";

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
    iadeTutar: Number(r.iade_tutar) || 0,
    iadeAt: (r.iade_at as string) ?? null,
    iadeNotu: (r.iade_notu as string) ?? null,
    bildirimSayisi: Number(r.bildirim_sayisi) || 0,
    sonBildirimAt: (r.son_bildirim_at as string) ?? null,
    hataKodu: (r.hata_kodu as string) ?? null,
    taksit: r.taksit == null ? null : Number(r.taksit),
    kartMarka: (r.kart_marka as string) ?? null,
    maskeliKart: (r.masked_pan as string) ?? null,
  };
}

export async function siparisOlustur(
  s: Pick<PaytrSiparisi, "merchantOid" | "email" | "rol" | "plan" | "donem" | "tutar" | "testMode"> & { sozlesmeSurumu?: string; onayIp?: string },
): Promise<boolean> {
  const { error } = await createAdminClient().from("paytr_siparisler").insert({
    merchant_oid: s.merchantOid,
    email: s.email.toLowerCase(),
    rol: s.rol,
    plan: s.plan,
    donem: s.donem,
    tutar: s.tutar,
    test_mode: s.testMode,
    sozlesme_surumu: s.sozlesmeSurumu ?? null,
    sozlesme_onay_at: s.sozlesmeSurumu ? new Date().toISOString() : null,
    onay_ip: s.onayIp ?? null,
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
  sonuc: { durum: "odendi" | "basarisiz"; odenenTutar?: number; odemeTipi?: string; hata?: string; hataKodu?: string },
): Promise<PaytrSiparisi | null> {
  const { data } = await createAdminClient()
    .from("paytr_siparisler")
    .update({
      durum: sonuc.durum,
      odenen_tutar: sonuc.odenenTutar ?? null,
      odeme_tipi: sonuc.odemeTipi ?? null,
      hata: sonuc.hata ?? null,
      hata_kodu: sonuc.hataKodu ?? null,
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

/** Her PayTR bildiriminde (tekrarlar dahil) sayaç ve zaman güncellenir — Kurucu ekranındaki teşhis için. */
export async function bildirimGeldi(merchantOid: string): Promise<void> {
  const db = createAdminClient();
  const { data } = await db.from("paytr_siparisler").select("bildirim_sayisi").eq("merchant_oid", merchantOid).maybeSingle();
  if (!data) return;
  await db
    .from("paytr_siparisler")
    .update({ bildirim_sayisi: (Number(data.bildirim_sayisi) || 0) + 1, son_bildirim_at: new Date().toISOString() })
    .eq("merchant_oid", merchantOid);
}

export async function siparisGuncelle(
  merchantOid: string,
  alan: Partial<{ iade_tutar: number; iade_at: string; iade_notu: string; taksit: number; kart_marka: string; masked_pan: string; odeme_tipi: string }>,
): Promise<boolean> {
  const { error } = await createAdminClient().from("paytr_siparisler").update(alan).eq("merchant_oid", merchantOid);
  if (error) console.error("[paytr] sipariş güncellenemedi", error.message);
  return !error;
}
