"use server";

import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { MAX_DENEME, MAX_GONDERIM, YENIDEN_GONDERIM_BEKLEME_SN } from "@/lib/kayit";
import { getKayitByEmail } from "@/lib/kullanicilar-store";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { isEmailEnabled, sendPasswordResetEmail } from "@/lib/bildirim";
import { codeMatches, gonderimKaydet, gonderimSiniriAsildi } from "@/lib/kayit-store";
import {
  artirTalepDeneme,
  createTalep,
  getTalep,
  silTalep,
  yenileTalepKodu,
} from "@/lib/sifre-sifirlama-store";

/**
 * "Şifremi unuttum" akışı:
 * 1. sifreSifirlamaBaslat: e-posta kayıtlıysa 6 haneli kod gönderilir.
 *    Kayıtlı değilse de AYNI ekran gösterilir — böylece bu sayfa, bir
 *    e-postanın sitede kayıtlı olup olmadığını öğrenmek için kullanılamaz.
 * 2. sifreSifirlamaTamamla: kod doğruysa Supabase hesabının şifresi
 *    değiştirilir. Yanlış denemeler ve gönderimler kayıt akışındaki
 *    sınırlarla korunur.
 */

const SIFRE_COOKIE = "gn_sifre_sifirlama";
const SIFRE_COOKIE_MAX_AGE = 60 * 30;
const SECURE_COOKIE = process.env.NODE_ENV === "production";

interface CerezVerisi {
  id: string;
  email: string;
}

async function cerezOku(): Promise<CerezVerisi | null> {
  const raw = (await cookies()).get(SIFRE_COOKIE)?.value;
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as CerezVerisi;
    return typeof v.id === "string" && typeof v.email === "string" ? v : null;
  } catch {
    return null;
  }
}

async function cerezYaz(v: CerezVerisi) {
  (await cookies()).set(SIFRE_COOKIE, JSON.stringify(v), {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: SIFRE_COOKIE_MAX_AGE,
    path: "/",
  });
}

async function cerezSil() {
  (await cookies()).delete(SIFRE_COOKIE);
}

async function istemciIp(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || null;
}

/** Kayıtlı olmayan e-postalarda yanıt süresinden bile ipucu vermemek için
 * gerçek gönderime benzer kısa bir bekleme. */
function benzerBekleme() {
  return new Promise((r) => setTimeout(r, 300 + Math.random() * 400));
}

export async function sifreSifirlamaBaslat(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    redirect("/sifremi-unuttum?error=gecersiz-email");
  }
  if (!isSupabaseAdminConfigured || !isEmailEnabled) {
    redirect("/sifremi-unuttum?error=sunucu-yapilandirilmadi");
  }

  const ip = await istemciIp();
  if (await gonderimSiniriAsildi({ email, telefon: null, ip })) {
    redirect("/sifremi-unuttum?error=cok-fazla-istek");
  }

  const kayit = await getKayitByEmail(email);
  let talepId: string;
  if (kayit?.authUserId) {
    const talep = await createTalep({ authUserId: kayit.authUserId, email, ip });
    if (!talep) redirect("/sifremi-unuttum?error=gonderilemedi");
    const gonderildi = await sendPasswordResetEmail(email, talep.kod);
    await gonderimKaydet("email", email, ip).catch(() => undefined);
    if (!gonderildi) {
      await silTalep(talep.id);
      redirect("/sifremi-unuttum?error=gonderilemedi");
    }
    talepId = talep.id;
  } else {
    await gonderimKaydet("email", email, ip).catch(() => undefined);
    await benzerBekleme();
    talepId = randomUUID();
  }

  await cerezYaz({ id: talepId, email });
  redirect("/sifremi-unuttum/kod");
}

export async function sifreKoduYenidenGonder() {
  const c = await cerezOku();
  if (!c) redirect("/sifremi-unuttum");
  const talep = await getTalep(c.id);
  if (!talep) {
    await benzerBekleme();
    redirect("/sifremi-unuttum/kod?yenilendi=1");
  }
  if ((Date.now() - talep.sonGonderimAt.getTime()) / 1000 < YENIDEN_GONDERIM_BEKLEME_SN) {
    redirect("/sifremi-unuttum/kod?error=bekle");
  }
  if (talep.gonderimSayisi >= MAX_GONDERIM) {
    redirect("/sifremi-unuttum/kod?error=gonderim-siniri");
  }
  const ip = await istemciIp();
  if (await gonderimSiniriAsildi({ email: talep.email, telefon: null, ip })) {
    redirect("/sifremi-unuttum/kod?error=cok-fazla-istek");
  }
  const kod = await yenileTalepKodu(talep);
  const gonderildi = kod ? await sendPasswordResetEmail(talep.email, kod) : false;
  await gonderimKaydet("email", talep.email, ip).catch(() => undefined);
  if (!gonderildi) redirect("/sifremi-unuttum/kod?error=gonderilemedi");
  redirect("/sifremi-unuttum/kod?yenilendi=1");
}

export async function sifreSifirlamaTamamla(formData: FormData) {
  const c = await cerezOku();
  if (!c) redirect("/sifremi-unuttum?error=sure-doldu");

  const kod = String(formData.get("kod") ?? "").trim();
  const sifre = String(formData.get("sifre") ?? "");
  const sifreTekrar = String(formData.get("sifreTekrar") ?? "");
  if (sifre.length < 8) redirect("/sifremi-unuttum/kod?error=sifre-kisa");
  if (sifre !== sifreTekrar) redirect("/sifremi-unuttum/kod?error=sifre-uyusmuyor");

  const talep = await getTalep(c.id);
  if (!talep) {
    await benzerBekleme();
    redirect("/sifremi-unuttum/kod?error=kod-hatali");
  }
  if (talep.denemeSayisi >= MAX_DENEME) {
    await silTalep(talep.id);
    await cerezSil();
    redirect("/sifremi-unuttum?error=cok-fazla-deneme");
  }
  if (talep.expiresAt.getTime() < Date.now()) {
    redirect("/sifremi-unuttum/kod?error=kod-suresi-doldu");
  }
  if (!codeMatches(talep.id, kod, talep.kodHash)) {
    const deneme = await artirTalepDeneme(talep);
    if (deneme >= MAX_DENEME) {
      await silTalep(talep.id);
      await cerezSil();
      redirect("/sifremi-unuttum?error=cok-fazla-deneme");
    }
    redirect(`/sifremi-unuttum/kod?error=kod-hatali&kalan=${MAX_DENEME - deneme}`);
  }

  const { error } = await createAdminClient().auth.admin.updateUserById(talep.authUserId, {
    password: sifre,
  });
  if (error) {
    console.error("[sifre] şifre güncellenemedi", error.message);
    redirect("/sifremi-unuttum/kod?error=tamamlanamadi");
  }

  await silTalep(talep.id);
  await cerezSil();
  redirect("/giris?sifre=yenilendi");
}
