"use server";

import { getSession } from "@/lib/auth";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { sistemLoguYaz } from "@/lib/sistem-log-store";
import { yedekIstegiEkle, yedekOzeti, type YedekOzeti } from "@/lib/yedek-store";

/** Kurucu > Ayarlar > Yedekleme & Güvenlik — gerçek sunucu yedekleri ve sağlık durumu. */

type Sonuc<T = object> = ({ ok: true } & T) | { ok: false; hata: string };

async function kurucu() {
  const s = await getSession();
  return s && s.isKurucu && s.role === "kurucu" ? s : null;
}

export async function kurucuYedekDurumu(): Promise<Sonuc<{ ozet: YedekOzeti }>> {
  if (!(await kurucu())) return { ok: false, hata: "Bu işlem için kurucu girişi gerekir." };
  if (!isSupabaseAdminConfigured) return { ok: false, hata: "Veritabanı bağlantısı yapılandırılmamış." };
  try {
    return { ok: true, ozet: await yedekOzeti() };
  } catch (e) {
    return { ok: false, hata: `Yedek kayıtları okunamadı: ${e instanceof Error ? e.message : String(e)}` };
  }
}

export async function kurucuYedekIste(tur: "manuel" | "kontrol"): Promise<Sonuc<{ id: number }>> {
  const s = await kurucu();
  if (!s) return { ok: false, hata: "Bu işlem için kurucu girişi gerekir." };
  if (tur !== "manuel" && tur !== "kontrol") return { ok: false, hata: "Geçersiz istek." };
  if (!isSupabaseAdminConfigured) return { ok: false, hata: "Veritabanı bağlantısı yapılandırılmamış." };
  const r = await yedekIstegiEkle(tur, s.email);
  if (r.ok) {
    try {
      await sistemLoguYaz({ email: s.email, panel: "kurucu", kullaniciAdi: "gelirler.net Yönetimi", kullaniciTipi: "Sistem Yöneticisi" }, [
        { modul: "Yedekleme", islem: tur === "manuel" ? "Manuel yedek istendi" : "Güvenlik kontrolü istendi", aciklama: `İstek #${r.id}` },
      ]);
    } catch {
      /* günlük yazılamasa da istek geçerli */
    }
  }
  return r;
}
