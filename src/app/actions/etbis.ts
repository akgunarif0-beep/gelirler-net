"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getSession } from "@/lib/auth";
import { ETBIS_AZAMI_BAYT, ETBIS_ETIKET, etbisKaydet, etbisKaydiOku, etbisKodunuCoz, etbisLinkGecerli } from "@/lib/etbis";
import { sistemLoguYaz } from "@/lib/sistem-log-store";

async function kurucu() {
  const s = await getSession();
  return s && s.isKurucu && s.role === "kurucu" ? s : null;
}

export async function kurucuEtbisDurumu(): Promise<{ aktif: boolean; link: string; gorsel: string; guncelleme: string } | null> {
  if (!(await kurucu())) return null;
  return (await etbisKaydiOku()) ?? { aktif: false, link: "", gorsel: "", guncelleme: "" };
}

/**
 * ETBİS kaydını günceller. `html` verilirse (ETBİS'in "sitenize ekleyin" kodu) bağlantı ve QR görseli oradan alınır;
 * ayrıca görsel dosyası (data URL) ve bağlantı ayrı ayrı da gönderilebilir. Boş gönderilen alan mevcut değeri korur.
 */
export async function kurucuEtbisKaydet(g: { aktif: boolean; link?: string; gorsel?: string; html?: string; gorseliSil?: boolean }): Promise<{ ok: true } | { ok: false; hata: string }> {
  const s = await kurucu();
  if (!s) return { ok: false, hata: "Bu işlem için kurucu girişi gerekir." };
  const mevcut = (await etbisKaydiOku()) ?? { aktif: false, link: "", gorsel: "", guncelleme: "" };
  let link = (g.link ?? "").trim();
  let gorsel = (g.gorsel ?? "").trim();
  if (g.html?.trim()) {
    const c = etbisKodunuCoz(g.html);
    if (!c.link && !c.gorsel) return { ok: false, hata: "Yapıştırılan kodda ETBİS bağlantısı ya da QR görseli bulunamadı." };
    link = link || c.link;
    gorsel = gorsel || c.gorsel;
  }
  link = link || mevcut.link;
  gorsel = g.gorseliSil ? "" : gorsel || mevcut.gorsel;
  if (link && !etbisLinkGecerli(link)) return { ok: false, hata: "Doğrulama bağlantısı https://etbis.eticaret.gov.tr/... gibi resmi bir adres olmalı." };
  if (gorsel) {
    const m = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(gorsel);
    if (!m) return { ok: false, hata: "Görsel PNG, JPG, WEBP ya da GIF olmalı." };
    if (Math.floor((m[2].length * 3) / 4) > ETBIS_AZAMI_BAYT) return { ok: false, hata: "Görsel en fazla 300 KB olabilir." };
  }
  if (g.aktif && !gorsel) return { ok: false, hata: "Sitede göstermek için önce QR kodlu logoyu yükleyin." };
  const r = await etbisKaydet({ aktif: g.aktif, link, gorsel }, s.email);
  if (!r.ok) return r;
  updateTag(ETBIS_ETIKET);
  revalidatePath("/", "layout");
  try {
    await sistemLoguYaz({ email: s.email, panel: "kurucu", kullaniciAdi: "gelirler.net Yönetimi", kullaniciTipi: "Sistem Yöneticisi" }, [
      { modul: "Site Ayarları", islem: "ETBİS kaydı güncellendi", aciklama: `${g.aktif ? "Sitede gösteriliyor" : "Gizli"}${link ? ` · ${link}` : ""}` },
    ]);
  } catch {
    /* günlük yazılamasa da kayıt geçerli */
  }
  return { ok: true };
}
