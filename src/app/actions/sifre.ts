"use server";

import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { MAX_DENEME, MAX_GONDERIM, YENIDEN_GONDERIM_BEKLEME_SN } from "@/lib/kayit";
import { getKayitByEmail, getKayitlarByTelefon } from "@/lib/kullanicilar-store";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  isEmailEnabled,
  isSmsEnabled,
  normalizeTrMobile,
  sendPasswordResetEmail,
  sendPasswordResetSms,
} from "@/lib/bildirim";
import { codeMatches, gonderimKaydet, gonderimSiniriAsildi } from "@/lib/kayit-store";
import {
  artirTalepDeneme,
  createTalep,
  getTalep,
  silTalep,
  yenileTalepKodu,
  type SifirlamaKanali,
} from "@/lib/sifre-sifirlama-store";

/**
 * "Şifremi unuttum" akışı (e-posta veya SMS ile):
 * 1. sifreSifirlamaBaslat: e-posta adresi / cep numarası kayıtlıysa 6 haneli
 *    kod gönderilir. Kayıtlı değilse de AYNI ekran gösterilir — böylece bu
 *    sayfa, bir adresin/numaranın sitede kayıtlı olup olmadığını öğrenmek
 *    için kullanılamaz.
 * 2. sifreSifirlamaTamamla: kod doğruysa Supabase hesabının şifresi
 *    değiştirilir. Yanlış denemeler ve gönderimler kayıt akışındaki
 *    sınırlarla korunur.
 */

const SIFRE_COOKIE = "gn_sifre_sifirlama";
const SIFRE_COOKIE_MAX_AGE = 60 * 30;
const SECURE_COOKIE = process.env.NODE_ENV === "production";

interface CerezVerisi {
  id: string;
  kanal: SifirlamaKanali;
  /** Kodun gönderildiği e-posta adresi ya da cep numarası (ekranda maskeli gösterilir). */
  hedef: string;
}

async function cerezOku(): Promise<CerezVerisi | null> {
  const raw = (await cookies()).get(SIFRE_COOKIE)?.value;
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<CerezVerisi> & { email?: string };
    if (typeof v.id !== "string") return null;
    const kanal: SifirlamaKanali = v.kanal === "sms" ? "sms" : "email";
    const hedef = typeof v.hedef === "string" ? v.hedef : typeof v.email === "string" ? v.email : "";
    return hedef ? { id: v.id, kanal, hedef } : null;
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

function kodGonder(kanal: SifirlamaKanali, hedef: string, kod: string): Promise<boolean> {
  return kanal === "sms" ? sendPasswordResetSms(hedef, kod) : sendPasswordResetEmail(hedef, kod);
}

export async function sifreSifirlamaBaslat(formData: FormData) {
  const kanal: SifirlamaKanali = formData.get("yontem") === "sms" ? "sms" : "email";
  const geri = kanal === "sms" ? "/sifremi-unuttum?yontem=sms&error=" : "/sifremi-unuttum?error=";

  let hedef: string;
  if (kanal === "sms") {
    if (!isSmsEnabled) redirect("/sifremi-unuttum?error=sms-kapali");
    const telefon = normalizeTrMobile(String(formData.get("telefon") ?? ""));
    if (!telefon) redirect(`${geri}gecersiz-telefon`);
    hedef = telefon;
  } else {
    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      redirect(`${geri}gecersiz-email`);
    }
    if (!isEmailEnabled) redirect(`${geri}sunucu-yapilandirilmadi`);
    hedef = email;
  }
  if (!isSupabaseAdminConfigured) redirect(`${geri}sunucu-yapilandirilmadi`);

  const ip = await istemciIp();
  if (await gonderimSiniriAsildi({ email: hedef, telefon: null, ip })) {
    redirect(`${geri}cok-fazla-istek`);
  }

  // Hedefe ait hesabı bul.
  let hesap: { authUserId: string; email: string } | null = null;
  if (kanal === "sms") {
    const kayitlar = await getKayitlarByTelefon(hedef);
    if (kayitlar.length > 1) redirect(`${geri}birden-fazla-hesap`);
    const k = kayitlar[0];
    if (k?.authUserId) hesap = { authUserId: k.authUserId, email: k.email };
  } else {
    const k = await getKayitByEmail(hedef);
    if (k?.authUserId) hesap = { authUserId: k.authUserId, email: k.email };
  }

  let talepId: string;
  if (hesap) {
    const talep = await createTalep({
      authUserId: hesap.authUserId,
      email: hesap.email,
      kanal,
      telefon: kanal === "sms" ? hedef : null,
      ip,
    });
    if (!talep) redirect(`${geri}gonderilemedi`);
    const gonderildi = await kodGonder(kanal, hedef, talep.kod);
    await gonderimKaydet(kanal, hedef, ip).catch(() => undefined);
    if (!gonderildi) {
      await silTalep(talep.id);
      redirect(`${geri}gonderilemedi`);
    }
    talepId = talep.id;
  } else {
    await gonderimKaydet(kanal, hedef, ip).catch(() => undefined);
    await benzerBekleme();
    talepId = randomUUID();
  }

  await cerezYaz({ id: talepId, kanal, hedef });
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
  const hedef = talep.kanal === "sms" && talep.telefon ? talep.telefon : talep.email;
  const ip = await istemciIp();
  if (await gonderimSiniriAsildi({ email: hedef, telefon: null, ip })) {
    redirect("/sifremi-unuttum/kod?error=cok-fazla-istek");
  }
  const kod = await yenileTalepKodu(talep);
  const gonderildi = kod ? await kodGonder(talep.kanal, hedef, kod) : false;
  await gonderimKaydet(talep.kanal, hedef, ip).catch(() => undefined);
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
