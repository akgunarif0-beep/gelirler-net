"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/auth";
import { istemciIpBul } from "@/lib/istemci-ip";
import { sendIletisimBildirimi } from "@/lib/bildirim";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { ILETISIM_KONULARI } from "@/lib/iletisim-bilgileri";


const SAATLIK_SINIR = 5;
const EPOSTA_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function yoneticiAdresleri(): string[] {
  return (process.env.DESTEK_BILDIRIM_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => EPOSTA_RE.test(s));
}

export type IletisimSonucu = { ok: true } | { ok: false; hata: string };

/** Web sitesi iletişim formu: kaydedilir, yöneticiye e-posta gider. IP başına saatlik sınır ve bot tuzağı vardır. */
export async function iletisimGonder(g: {
  adSoyad: string;
  sirket?: string;
  eposta: string;
  telefon?: string;
  konu: string;
  mesaj: string;
  kvkk: boolean;
  /** Bot tuzağı: gerçek ziyaretçi bu alanı görmez ve boş bırakır */
  website?: string;
}): Promise<IletisimSonucu> {
  if (g.website) return { ok: true }; // bot — sessizce yut
  const adSoyad = (g.adSoyad ?? "").trim().slice(0, 120);
  const sirket = (g.sirket ?? "").trim().slice(0, 160);
  const eposta = (g.eposta ?? "").trim().toLowerCase().slice(0, 254);
  const telefon = (g.telefon ?? "").replace(/[^\d+\s()-]/g, "").trim().slice(0, 24);
  const konu = (ILETISIM_KONULARI as readonly string[]).includes(g.konu) ? g.konu : ILETISIM_KONULARI[0];
  const mesaj = (g.mesaj ?? "").trim().slice(0, 4000);
  if (adSoyad.length < 2) return { ok: false, hata: "Lütfen adınızı ve soyadınızı yazın." };
  if (!EPOSTA_RE.test(eposta)) return { ok: false, hata: "Geçerli bir e-posta adresi yazın." };
  if (mesaj.length < 10) return { ok: false, hata: "Mesajınız en az 10 karakter olmalı." };
  if (!g.kvkk) return { ok: false, hata: "Devam etmek için KVKK Aydınlatma Metni'ni okuduğunuzu onaylayın." };
  if (!isSupabaseAdminConfigured) return { ok: false, hata: "Şu an mesaj alınamıyor; lütfen e-posta ya da telefonla ulaşın." };

  const ip = istemciIpBul(await headers());
  const db = createAdminClient();
  if (ip) {
    const { count } = await db
      .from("iletisim_mesajlari")
      .select("id", { count: "exact", head: true })
      .eq("ip", ip)
      .gte("created_at", new Date(Date.now() - 3600_000).toISOString());
    if ((count ?? 0) >= SAATLIK_SINIR) return { ok: false, hata: "Çok fazla mesaj gönderildi; lütfen bir süre sonra tekrar deneyin ya da telefonla ulaşın." };
  }
  const { error } = await db.from("iletisim_mesajlari").insert({ ad_soyad: adSoyad, sirket: sirket || null, eposta, telefon: telefon || null, konu, mesaj, ip });
  if (error) {
    console.error("[iletisim] kaydedilemedi", error.message);
    return { ok: false, hata: "Mesajınız kaydedilemedi; lütfen tekrar deneyin ya da e-posta ile ulaşın." };
  }
  const alicilar = yoneticiAdresleri();
  if (alicilar.length) await sendIletisimBildirimi(alicilar, { adSoyad, sirket, eposta, telefon, konu, mesaj }).catch(() => false);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Kurucu: gelen kutusu                                                 */
/* ------------------------------------------------------------------ */

export interface IletisimMesaji {
  id: number;
  adSoyad: string;
  sirket: string | null;
  eposta: string;
  telefon: string | null;
  konu: string;
  mesaj: string;
  durum: "yeni" | "okundu" | "yanitlandi";
  createdAt: string;
}

async function kurucuMu() {
  const s = await getSession();
  return Boolean(s && s.isKurucu && s.role === "kurucu");
}

export async function kurucuIletisimMesajlari(): Promise<IletisimMesaji[] | null> {
  if (!(await kurucuMu()) || !isSupabaseAdminConfigured) return null;
  const { data, error } = await createAdminClient()
    .from("iletisim_mesajlari")
    .select("id, ad_soyad, sirket, eposta, telefon, konu, mesaj, durum, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return null;
  return (data ?? []).map((r) => ({
    id: Number(r.id),
    adSoyad: String(r.ad_soyad),
    sirket: (r.sirket as string) ?? null,
    eposta: String(r.eposta),
    telefon: (r.telefon as string) ?? null,
    konu: String(r.konu),
    mesaj: String(r.mesaj),
    durum: r.durum as IletisimMesaji["durum"],
    createdAt: String(r.created_at),
  }));
}

export async function kurucuIletisimDurum(id: number, durum: IletisimMesaji["durum"]): Promise<boolean> {
  if (!(await kurucuMu()) || !["yeni", "okundu", "yanitlandi"].includes(durum)) return false;
  const { error } = await createAdminClient().from("iletisim_mesajlari").update({ durum }).eq("id", id);
  if (!error) revalidatePath("/kurucu/destek");
  return !error;
}
