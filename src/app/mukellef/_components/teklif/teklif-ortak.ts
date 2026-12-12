import { useMemo } from "react";
import { useKaliciDurum, useMukellefStore, type MukellefStoreValue } from "@/lib/mukellef-store";
import type { TeklifFirma } from "@/lib/teklif-pdf";
import type { TeklifVeren, TeklifVerisi } from "@/lib/teklif";

/** Teklif Tasarımı: teklifi veren firma bilgileri, logo ve çıktı metinleri. */
export interface TeklifTasarim extends TeklifVeren {
  logoDataUrl: string | null;
  /** Yeni teklifte "Teklif Açıklaması" alanına otomatik yazılan metin */
  varsayilanAciklama: string;
  /** Yeni teklifte "Ödeme Bilgileri" alanına otomatik yazılan metin (banka, IBAN) */
  varsayilanOdemeBilgileri: string;
}

export const TEKLIF_TASARIM_ANAHTARI = "teklif/tasarim";

/** Teklif Tasarımı'nda henüz değiştirilmemiş alanlar Ayarlar > Firma Bilgileri
 * ve Ayarlar > Genel > Firma Logosu'ndan gelir. */
function varsayilanTasarim(store: MukellefStoreValue | null): TeklifTasarim {
  const f = store?.firmaBilgileri;
  return {
    unvan: f?.unvan ?? "",
    adres: f?.adresler?.[0]?.detay ?? "",
    telefon: f?.telefon ?? "",
    gsm: "",
    eposta: f?.eposta ?? "",
    website: f?.website ?? "",
    vergiDairesi: f?.vergiDairesi ?? "",
    vergiNo: f?.vergiNo ?? "",
    baslik: "Fiyat Teklifi",
    altBilgi: "",
    logoDataUrl: store?.genelAyarlar?.logoDataUrl ?? null,
    varsayilanAciklama: "",
    varsayilanOdemeBilgileri: f?.bankaHesap ?? "",
  };
}

const BOS_DEGISIKLIK: Partial<TeklifTasarim> = {};

export function useTeklifTasarim(): [TeklifTasarim, (yeni: Partial<TeklifTasarim>) => void] {
  const store = useMukellefStore();
  const [degisiklik, setDegisiklik] = useKaliciDurum<Partial<TeklifTasarim>>(
    TEKLIF_TASARIM_ANAHTARI,
    BOS_DEGISIKLIK,
    BOS_DEGISIKLIK,
  );
  const tasarim = useMemo(() => ({ ...varsayilanTasarim(store), ...degisiklik }), [store, degisiklik]);
  return [tasarim, setDegisiklik];
}

export function verenBilgisi(t: TeklifTasarim): TeklifVeren {
  return {
    unvan: t.unvan,
    adres: t.adres,
    telefon: t.telefon,
    gsm: t.gsm,
    eposta: t.eposta,
    website: t.website,
    vergiDairesi: t.vergiDairesi,
    vergiNo: t.vergiNo,
    baslik: t.baslik,
    altBilgi: t.altBilgi,
  };
}

/** PDF üst bilgisi: teklifte saklanan "teklif veren" bilgileri (yoksa güncel
 * tasarım) + güncel logo. */
export function teklifFirmasi(veri: TeklifVerisi, tasarim: TeklifTasarim): TeklifFirma {
  const v = veri.veren ?? verenBilgisi(tasarim);
  return { ...v, logoDataUrl: tasarim.logoDataUrl };
}

/**
 * Teklif PDF'ini açar. Açılır pencere engelleyicisine takılmamak için boş
 * sekme tıklama anında açılır, PDF hazır olunca içine yüklenir.
 */
export async function teklifPdfAc(
  veri: TeklifVerisi,
  tasarim: TeklifTasarim,
  store: MukellefStoreValue | null,
  indir = false,
) {
  const pencere = indir ? null : window.open("", "_blank");
  if (pencere) {
    pencere.document.title = "Teklif hazırlanıyor...";
    pencere.document.body.style.fontFamily = "sans-serif";
    pencere.document.body.textContent = "Teklif PDF'i hazırlanıyor...";
  }
  try {
    const { teklifPdfGoster } = await import("@/lib/teklif-pdf");
    await teklifPdfGoster(veri, teklifFirmasi(veri, tasarim), pencere, indir);
  } catch (err) {
    pencere?.close();
    console.error("[teklif] PDF oluşturulamadı", err);
    store?.pushToast("Teklif PDF'i oluşturulamadı.", "destructive");
  }
}
