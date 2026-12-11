import { randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { KOD_GECERLILIK_DK } from "@/lib/kayit";
import { hashCode, newCode } from "@/lib/kayit-store";

/**
 * Şifre sıfırlama talepleri (public.sifre_sifirlama) — yalnızca sunucuda.
 * Kod, kayıt doğrulamasındaki gibi yalnızca HMAC özeti olarak saklanır.
 */

export type SifirlamaKanali = "email" | "sms";

export interface SifirlamaTalebi {
  id: string;
  authUserId: string;
  email: string;
  kanal: SifirlamaKanali;
  /** kanal "sms" ise kodun gönderildiği numara (5XXXXXXXXX) */
  telefon: string | null;
  kodHash: string;
  denemeSayisi: number;
  gonderimSayisi: number;
  sonGonderimAt: Date;
  expiresAt: Date;
}

interface Row {
  id: string;
  auth_user_id: string;
  email: string;
  kanal: SifirlamaKanali;
  telefon: string | null;
  kod_hash: string;
  deneme_sayisi: number;
  gonderim_sayisi: number;
  son_gonderim_at: string;
  expires_at: string;
}

const COLUMNS = "id, auth_user_id, email, kanal, telefon, kod_hash, deneme_sayisi, gonderim_sayisi, son_gonderim_at, expires_at";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function mapRow(r: Row): SifirlamaTalebi {
  return {
    id: r.id,
    authUserId: r.auth_user_id,
    email: r.email,
    kanal: r.kanal,
    telefon: r.telefon,
    kodHash: r.kod_hash,
    denemeSayisi: r.deneme_sayisi,
    gonderimSayisi: r.gonderim_sayisi,
    sonGonderimAt: new Date(r.son_gonderim_at),
    expiresAt: new Date(r.expires_at),
  };
}

function expiryFromNow() {
  return new Date(Date.now() + KOD_GECERLILIK_DK * 60_000).toISOString();
}

export function isGecerliTalepNo(id: string | undefined): id is string {
  return Boolean(id && UUID_RE.test(id));
}

export async function getTalep(id: string | undefined): Promise<SifirlamaTalebi | null> {
  if (!isGecerliTalepNo(id)) return null;
  const { data, error } = await createAdminClient()
    .from("sifre_sifirlama")
    .select(COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  return mapRow(data as Row);
}

/** Kullanıcının önceki taleplerini silip yenisini oluşturur. */
export async function createTalep(input: {
  authUserId: string;
  email: string;
  kanal: SifirlamaKanali;
  telefon: string | null;
  ip: string | null;
}): Promise<{ id: string; kod: string } | null> {
  const admin = createAdminClient();
  await admin.from("sifre_sifirlama").delete().eq("auth_user_id", input.authUserId);
  const id = randomUUID();
  const kod = newCode();
  const { error } = await admin.from("sifre_sifirlama").insert({
    id,
    auth_user_id: input.authUserId,
    email: input.email,
    kanal: input.kanal,
    telefon: input.telefon,
    kod_hash: hashCode(id, kod),
    expires_at: expiryFromNow(),
    ip: input.ip,
  });
  if (error) {
    console.error("[sifre] talep oluşturulamadı", error.message);
    return null;
  }
  return { id, kod };
}

export async function yenileTalepKodu(t: SifirlamaTalebi): Promise<string | null> {
  const kod = newCode();
  const { error } = await createAdminClient()
    .from("sifre_sifirlama")
    .update({
      kod_hash: hashCode(t.id, kod),
      deneme_sayisi: 0,
      gonderim_sayisi: t.gonderimSayisi + 1,
      son_gonderim_at: new Date().toISOString(),
      expires_at: expiryFromNow(),
    })
    .eq("id", t.id);
  return error ? null : kod;
}

export async function artirTalepDeneme(t: SifirlamaTalebi): Promise<number> {
  const yeni = t.denemeSayisi + 1;
  await createAdminClient().from("sifre_sifirlama").update({ deneme_sayisi: yeni }).eq("id", t.id);
  return yeni;
}

export async function silTalep(id: string): Promise<void> {
  await createAdminClient().from("sifre_sifirlama").delete().eq("id", id);
  // 1 günden eski artıkları da temizle.
  const esik = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  await createAdminClient().from("sifre_sifirlama").delete().lt("created_at", esik);
}
