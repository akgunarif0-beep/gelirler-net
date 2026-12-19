"use server";

import { redirect } from "next/navigation";
import { sifreLinkiKullan } from "@/lib/kurucu-hesap-store";

/** /sifre-belirle formu: kurucunun gönderdiği tek kullanımlık linkle yeni şifre. */
export async function sifreLinkiyleBelirle(formData: FormData) {
  const token = String(formData.get("t") ?? "");
  const sifre = String(formData.get("sifre") ?? "");
  const tekrar = String(formData.get("sifreTekrar") ?? "");
  const geri = (hata: string) => redirect(`/sifre-belirle?t=${encodeURIComponent(token)}&error=${hata}`);
  if (sifre.length < 8) geri("sifre-kisa");
  if (sifre !== tekrar) geri("sifre-uyusmuyor");
  const s = await sifreLinkiKullan(token, sifre);
  if (!s.ok) geri(s.hata?.includes("zayıf") ? "sifre-zayif" : "link-gecersiz");
  redirect("/giris?sifre=yenilendi");
}
