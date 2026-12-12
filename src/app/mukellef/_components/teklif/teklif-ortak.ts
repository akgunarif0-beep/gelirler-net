import type { MukellefStoreValue } from "@/lib/mukellef-store";
import type { TeklifFirma } from "@/lib/teklif-pdf";
import type { TeklifVerisi } from "@/lib/teklif";

/** Teklif PDF'inin üst bilgisindeki firma bilgileri: Ayarlar > Firma Bilgileri
 * ve Ayarlar > Genel > Firma Logosu. */
export function teklifFirmasi(store: MukellefStoreValue | null): TeklifFirma {
  const f = store?.firmaBilgileri;
  return {
    unvan: f?.unvan ?? "",
    adres: f?.adresler?.[0]?.detay ?? "",
    telefon: f?.telefon ?? "",
    eposta: f?.eposta ?? "",
    website: f?.website ?? "",
    vergiDairesi: f?.vergiDairesi ?? "",
    vergiNo: f?.vergiNo ?? "",
    logoDataUrl: store?.genelAyarlar?.logoDataUrl ?? null,
  };
}

/**
 * Teklif PDF'ini açar. Açılır pencere engelleyicisine takılmamak için boş
 * sekme tıklama anında açılır, PDF hazır olunca içine yüklenir.
 */
export async function teklifPdfAc(veri: TeklifVerisi, store: MukellefStoreValue | null, indir = false) {
  const pencere = indir ? null : window.open("", "_blank");
  if (pencere) {
    pencere.document.title = "Teklif hazırlanıyor...";
    pencere.document.body.style.fontFamily = "sans-serif";
    pencere.document.body.textContent = "Teklif PDF'i hazırlanıyor...";
  }
  try {
    const { teklifPdfGoster } = await import("@/lib/teklif-pdf");
    await teklifPdfGoster(veri, teklifFirmasi(store), pencere, indir);
  } catch (err) {
    pencere?.close();
    console.error("[teklif] PDF oluşturulamadı", err);
    store?.pushToast("Teklif PDF'i oluşturulamadı.", "destructive");
  }
}
