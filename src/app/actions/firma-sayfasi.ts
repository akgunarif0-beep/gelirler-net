"use server";

import { getSession } from "@/lib/auth";
import { getKayitByEmail } from "@/lib/kullanicilar-store";
import { SLUG_DESENI, slugUret, type FirmaSayfasiAyari } from "@/lib/firma-sayfasi";
import { firmaSayfasiByEmail, firmaSayfasiBySlug, firmaSayfasiKaydet } from "@/lib/firma-sayfasi-store";

const AYRILMIS = new Set(["admin", "kurucu", "mukellef", "smmm", "giris", "api", "yeni", "duzenle", "gelirler", "destek"]);

export async function firmaSayfasiAyariGetir(): Promise<
  { ok: true; ayar: FirmaSayfasiAyari; kayitli: boolean } | { ok: false; hata: string }
> {
  const session = await getSession();
  if (!session || session.role !== "mukellef") return { ok: false, hata: "Oturum bulunamadı." };
  if (session.isKurucu) return { ok: false, hata: "Yönetici önizlemesinde firma sayfası yayınlanamaz." };
  try {
    const mevcut = await firmaSayfasiByEmail(session.email);
    if (mevcut) return { ok: true, kayitli: true, ayar: mevcut };
    const kayit = await getKayitByEmail(session.email).catch(() => null);
    return {
      ok: true,
      kayitli: false,
      ayar: { slug: slugUret(kayit?.adSoyadUnvan ?? session.name ?? ""), yayinda: false, hakkimizda: "", vergiGoster: false, bankaGoster: false },
    };
  } catch {
    return { ok: false, hata: "Ayarlar okunamadı." };
  }
}

export async function firmaSayfasiAyariKaydet(ayar: FirmaSayfasiAyari): Promise<{ ok: true } | { ok: false; hata: string }> {
  const session = await getSession();
  if (!session || session.role !== "mukellef" || session.isKurucu) return { ok: false, hata: "Oturum bulunamadı." };
  const slug = String(ayar?.slug ?? "").trim().toLowerCase();
  if (!SLUG_DESENI.test(slug)) {
    return { ok: false, hata: "Adres 3-60 karakter olmalı; yalnızca küçük harf (a-z), rakam ve tire içerebilir." };
  }
  if (AYRILMIS.has(slug)) return { ok: false, hata: "Bu adres kullanılamaz, lütfen başka bir adres seçin." };
  const diger = await firmaSayfasiBySlug(slug).catch(() => null);
  if (diger && diger.email !== session.email.toLowerCase()) {
    return { ok: false, hata: "Bu adres başka bir firma tarafından kullanılıyor." };
  }
  const sonuc = await firmaSayfasiKaydet(session.email, {
    slug,
    yayinda: Boolean(ayar.yayinda),
    hakkimizda: String(ayar.hakkimizda ?? "").slice(0, 2000),
    vergiGoster: Boolean(ayar.vergiGoster),
    bankaGoster: Boolean(ayar.bankaGoster),
  });
  if (!sonuc.ok) {
    return { ok: false, hata: sonuc.hata === "slug-dolu" ? "Bu adres başka bir firma tarafından kullanılıyor." : "Kaydedilemedi." };
  }
  return { ok: true };
}
