/**
 * WhatsApp "tıkla-gönder" (wa.me) yardımcıları — API ya da hesap gerektirmez.
 * Bağlantı açıldığında WhatsApp (uygulama ya da web) hazır mesajla açılır,
 * gönder tuşuna kullanıcı basar.
 */

export interface WhatsAppAyarlari {
  /** Firmanın WhatsApp numarası (firma tanıtım sayfasındaki düğme için) */
  numara: string;
  /** Firma sayfasında WhatsApp düğmesi gösterilsin mi */
  firmaSayfasindaGoster: boolean;
  teklifSablonu: string;
  hatirlatmaSablonu: string;
  genelSablon: string;
}

export const VARSAYILAN_WHATSAPP: WhatsAppAyarlari = {
  numara: "",
  firmaSayfasindaGoster: true,
  teklifSablonu:
    "Merhaba {cari},\n{teklifNo} numaralı teklifimizin toplam tutarı {tutar} olup {gecerlilik} tarihine kadar geçerlidir. Teklif PDF'ini bu mesajın ardından iletiyoruz.\nSorularınız için bize buradan yazabilirsiniz.\n{firma}",
  hatirlatmaSablonu:
    "Merhaba {cari},\nCari hesabınızda {bakiye} tutarında ödenmemiş bakiye bulunmaktadır. Ödemenizi en kısa sürede yapmanızı rica ederiz. Ödeme yaptıysanız bu mesajı dikkate almayınız.\n{firma}",
  genelSablon: "Merhaba {cari},\n\n{firma}",
};

/** Türkiye numaralarını uluslararası biçime çevirir (0532 → 90532...). Geçersizse null. */
export function waNumara(tel?: string | null): string | null {
  let d = (tel ?? "").replace(/\D/g, "");
  if (!d) return null;
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 11 && d.startsWith("0")) d = `90${d.slice(1)}`;
  else if (d.length === 10 && d.startsWith("5")) d = `90${d}`;
  return d.length >= 10 && d.length <= 15 ? d : null;
}

/** Numara verilmezse WhatsApp kişi seçtirir. */
export function waBaglanti(tel: string | null | undefined, mesaj: string): string {
  const n = waNumara(tel);
  const metin = encodeURIComponent(mesaj);
  return n ? `https://wa.me/${n}?text=${metin}` : `https://wa.me/?text=${metin}`;
}

/** {cari}, {tutar} gibi yer tutucuları doldurur; bilinmeyenleri boş bırakır. */
export function sablonDoldur(sablon: string, degerler: Record<string, string | undefined>): string {
  return sablon
    .replace(/\{(\w+)\}/g, (_, k: string) => degerler[k] ?? "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function waAc(tel: string | null | undefined, mesaj: string) {
  window.open(waBaglanti(tel, mesaj), "_blank", "noopener,noreferrer");
}
