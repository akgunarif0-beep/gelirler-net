"use server";

import { getSession } from "@/lib/auth";
import { setKayitLisans } from "@/lib/kullanicilar-store";

const PLANLAR = new Set(["Başlangıç", "Profesyonel", "Kurumsal"]);

/**
 * Kurucu Paneli > Lisanslar > "Uzat": gerçek bir hesabın lisans bitiş
 * tarihini veritabanına yazar. Müşterinin panelindeki lisans rozeti en geç
 * 1 dakika içinde güncellenir (bkz. src/proxy.ts lisans eşitlemesi).
 *
 * @param bitis "YYYY-MM-DD" — o günün sonuna (İstanbul saati) kadar geçerli
 */
export async function lisansSuresiBelirle(input: {
  email: string;
  bitis: string;
  plan?: string;
}): Promise<{ ok: boolean; hata?: string; licenseUntil?: string }> {
  const session = await getSession();
  if (!session || session.role !== "kurucu" || !session.isKurucu) {
    return { ok: false, hata: "Bu işlem için yönetici girişi gerekir." };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.bitis)) return { ok: false, hata: "Geçersiz tarih." };
  const bitis = new Date(`${input.bitis}T23:59:59+03:00`);
  if (Number.isNaN(bitis.getTime())) return { ok: false, hata: "Geçersiz tarih." };
  const yil = bitis.getUTCFullYear();
  if (yil < 2020 || yil > 2100) return { ok: false, hata: "Geçersiz tarih." };
  if (input.plan && !PLANLAR.has(input.plan)) return { ok: false, hata: "Geçersiz plan." };

  const licenseUntil = bitis.toISOString();
  const ok = await setKayitLisans(input.email, { licenseUntil, plan: input.plan });
  return ok ? { ok: true, licenseUntil } : { ok: false, hata: "Lisans kaydedilemedi. Lütfen tekrar deneyin." };
}
