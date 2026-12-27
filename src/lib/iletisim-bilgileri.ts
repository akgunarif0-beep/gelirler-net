/** Sitenin herkese açık iletişim bilgileri (alt bilgi, İletişim ve Ödeme sayfaları). */
export const ILETISIM = {
  telefon: "0510 223 14 61",
  telefonHref: "tel:+905102231461",
  eposta: "destek@gelirler.net",
  adres: "Gazipaşa Mah. Dr. Cemil Bulak Sk. Akgün İş Hanı No:7 Kat:2 B1 Ortahisar/TRABZON",
  haritaHref: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Gazipaşa Mah. Dr. Cemil Bulak Sk. No:7 Ortahisar Trabzon"),
  sirket: "Akgun.io Teknoloji ve Sanayi A.Ş.",
  /** WhatsApp destek hattı (uluslararası biçim, başında + olmadan) */
  whatsapp: "905102231461",
  calismaSaatleri: "Hafta içi 09:00–18:00",
  /** Harita (Google Haritalar gömülü görünüm; ziyaretçi tıklayınca yüklenir) */
  haritaGomme: "https://www.google.com/maps?q=" + encodeURIComponent("Gazipaşa Mah. Dr. Cemil Bulak Sk. No:7 Ortahisar Trabzon") + "&z=16&output=embed",
  yolTarifiHref: "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent("Gazipaşa Mah. Dr. Cemil Bulak Sk. No:7 Ortahisar Trabzon"),
} as const;

/** WhatsApp sohbet bağlantısı (isteğe bağlı hazır mesajla). */
export const whatsappLink = (mesaj?: string) => `https://wa.me/${ILETISIM.whatsapp}${mesaj ? `?text=${encodeURIComponent(mesaj)}` : ""}`;

/** İletişim formundaki konu seçenekleri. */
export const ILETISIM_KONULARI = [
  "Genel soru",
  "Satış / fiyat teklifi",
  "Kurumsal plan teklifi",
  "Teknik destek",
  "Fatura ve ödeme",
  "İş birliği / bayilik",
  "KVKK başvurusu",
] as const;
