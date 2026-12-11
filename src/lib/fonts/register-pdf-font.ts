import type { jsPDF } from "jspdf";
import { NOTO_SANS_TR_BOLD_BASE64, NOTO_SANS_TR_REGULAR_BASE64 } from "./notosans-tr-base64";

const FONT_FAMILY = "NotoSansTR";
let registered = false;

/**
 * jsPDF'in yerleşik "helvetica" fontu Türkçe karakterleri (ç ğ ı İ ö ş ü) ve
 * ₺ sembolünü desteklemez — bu yüzden önceki PDF çıktıları bozuk görünüyordu
 * (örn. "Mü_teri" yerine "Müşteri", "Onaylandı" yerine "Onayland1", "₺" yerine
 * "°"). Bu fonksiyon, Unicode/Türkçe karakter desteği olan gömülü bir TTF
 * fontu (bkz. notosans-tr-base64.ts) verilen jsPDF belgesine kaydeder.
 * Her yeni `new jsPDF()` örneği için bir kez çağrılmalıdır.
 */
export function registerTurkishFont(doc: jsPDF) {
  // addFileToVFS + addFont her belge (VFS) için ayrı çalışır, bu yüzden
  // `registered` yalnızca modül düzeyinde base64 string'lerin bir kez
  // decode edildiğini varsaymak için değil — her doc örneğinde tekrar
  // kaydetmek gerekir. Basit ve güvenli olması için her çağrıda kaydediyoruz;
  // jsPDF aynı dosya adını tekrar eklemeye karşı toleranslıdır.
  doc.addFileToVFS("NotoSansTR-Regular.ttf", NOTO_SANS_TR_REGULAR_BASE64);
  doc.addFont("NotoSansTR-Regular.ttf", FONT_FAMILY, "normal");
  doc.addFileToVFS("NotoSansTR-Bold.ttf", NOTO_SANS_TR_BOLD_BASE64);
  doc.addFont("NotoSansTR-Bold.ttf", FONT_FAMILY, "bold");
  doc.setFont(FONT_FAMILY, "normal");
  registered = true;
  return FONT_FAMILY;
}

export { FONT_FAMILY as TURKISH_FONT_FAMILY };

/** Modülün en az bir kez kullanıldığını dışarıdan kontrol etmek isteyenler için. */
export function isTurkishFontRegistered() {
  return registered;
}
