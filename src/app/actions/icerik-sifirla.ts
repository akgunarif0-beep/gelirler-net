"use server";

import { headers } from "next/headers";
import { getSession } from "@/lib/auth";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { getKayitByEmail } from "@/lib/kullanicilar-store";
import { codeMatches, gonderimKaydet, gonderimSiniriAsildi, hashCode, newCode } from "@/lib/kayit-store";
import { isSmsEnabled, normalizeTrMobile, sendIcerikSifirlamaEmail, sendIcerikSifirlamaSms } from "@/lib/bildirim";
import { deletePanelVerisi } from "@/lib/panel-veri-store";

/**
 * Ayarlar > Genel > Tehlikeli Alan > "İçeriği sıfırla". Hesabın tüm panel
 * verisi (public.panel_verileri) silinir; e-posta veya SMS ile gönderilen
 * 6 haneli kod doğrulanmadan silme yapılmaz.
 */

const KOD_GECERLILIK_MS = 10 * 60 * 1000;
const MAX_DENEME = 5;

export type SifirlamaKanali = "email" | "sms";

async function musteri() {
  const s = await getSession();
  if (!s || s.isKurucu || s.role !== "mukellef") return null;
  return s;
}

async function istemciIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

function maskeleEmail(e: string) {
  const [ad, alan] = e.split("@");
  return alan ? `${ad.slice(0, 2)}${"*".repeat(Math.max(ad.length - 2, 1))}@${alan}` : e;
}

const kodAnahtari = (email: string) => `icerik-sifirla:${email.toLowerCase()}`;

/** Onay penceresinde hangi kanalların sunulacağı */
export async function sifirlamaKanallari(): Promise<{
  ok: boolean;
  email?: string;
  sms?: string | null;
}> {
  const s = await musteri();
  if (!s) return { ok: false };
  const kayit = await getKayitByEmail(s.email).catch(() => null);
  const tel = isSmsEnabled && kayit?.telefon ? normalizeTrMobile(kayit.telefon) : null;
  return {
    ok: true,
    email: maskeleEmail(s.email),
    sms: tel ? `0${tel.slice(0, 3)} *** ** ${tel.slice(-2)}` : null,
  };
}

export async function icerikSifirlamaKoduGonder(
  kanal: SifirlamaKanali,
): Promise<{ ok: boolean; hata?: string }> {
  const s = await musteri();
  if (!s) return { ok: false, hata: "Bu işlem yalnızca kendi hesabınızla giriş yaptığınızda yapılabilir." };
  if (!isSupabaseAdminConfigured) return { ok: false, hata: "Şu anda işlem yapılamıyor." };

  let hedef = s.email.toLowerCase();
  if (kanal === "sms") {
    const kayit = await getKayitByEmail(s.email).catch(() => null);
    const tel = isSmsEnabled && kayit?.telefon ? normalizeTrMobile(kayit.telefon) : null;
    if (!tel) return { ok: false, hata: "SMS ile gönderim şu anda kullanılamıyor." };
    hedef = tel;
  }

  const ip = await istemciIp();
  if (await gonderimSiniriAsildi({ email: hedef, telefon: null, ip })) {
    return { ok: false, hata: "Çok fazla kod istendi. Lütfen bir süre sonra tekrar deneyin." };
  }

  const kod = newCode();
  const { error } = await createAdminClient()
    .from("icerik_sifirlama")
    .upsert(
      { email: s.email.toLowerCase(), kanal, kod_hash: hashCode(kodAnahtari(s.email), kod), deneme: 0, created_at: new Date().toISOString() },
      { onConflict: "email" },
    );
  if (error) {
    console.error("[icerik-sifirla] kod kaydedilemedi", error.message);
    return { ok: false, hata: "Şu anda işlem yapılamıyor." };
  }

  const gonderildi =
    kanal === "sms" ? await sendIcerikSifirlamaSms(hedef, kod) : await sendIcerikSifirlamaEmail(hedef, kod);
  if (!gonderildi) return { ok: false, hata: "Kod gönderilemedi. Lütfen tekrar deneyin." };
  await gonderimKaydet(kanal, hedef, ip);
  return { ok: true };
}

export async function icerikSifirla(kod: string): Promise<{ ok: boolean; hata?: string }> {
  const s = await musteri();
  if (!s) return { ok: false, hata: "Bu işlem yalnızca kendi hesabınızla giriş yaptığınızda yapılabilir." };
  const email = s.email.toLowerCase();
  const db = createAdminClient();
  const { data } = await db
    .from("icerik_sifirlama")
    .select("kod_hash, deneme, created_at")
    .eq("email", email)
    .maybeSingle();
  if (!data) return { ok: false, hata: "Önce onay kodu isteyin." };

  const row = data as { kod_hash: string; deneme: number; created_at: string };
  if (Date.now() - new Date(row.created_at).getTime() > KOD_GECERLILIK_MS) {
    await db.from("icerik_sifirlama").delete().eq("email", email);
    return { ok: false, hata: "Kodun süresi doldu. Lütfen yeni kod isteyin." };
  }
  if (row.deneme >= MAX_DENEME) {
    await db.from("icerik_sifirlama").delete().eq("email", email);
    return { ok: false, hata: "Çok fazla yanlış deneme. Lütfen yeni kod isteyin." };
  }
  if (!codeMatches(kodAnahtari(email), kod.trim(), row.kod_hash)) {
    await db.from("icerik_sifirlama").update({ deneme: row.deneme + 1 }).eq("email", email);
    const kalan = MAX_DENEME - row.deneme - 1;
    return { ok: false, hata: kalan > 0 ? `Kod hatalı. ${kalan} deneme hakkınız kaldı.` : "Kod hatalı. Lütfen yeni kod isteyin." };
  }

  if (!(await deletePanelVerisi(email, "mukellef"))) {
    return { ok: false, hata: "İçerik silinemedi. Lütfen tekrar deneyin." };
  }
  await db.from("icerik_sifirlama").delete().eq("email", email);
  return { ok: true };
}
