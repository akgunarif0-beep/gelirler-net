/**
 * Destek talepleri — istemci ve sunucu tarafından ortak kullanılan sabitler
 * ve tipler. Sunucuya özel kod (veritabanı, depolama) src/lib/destek-store.ts
 * içindedir; bu dosya "use client" bileşenlerine güvenle import edilebilir.
 */

export const DESTEK_KATEGORILERI = [
  "Teknik Destek",
  "Muhasebe",
  "E-Fatura / e-Arşiv",
  "Faturalama & Ödeme",
  "Lisans & Paket",
  "Öneri / Şikayet",
  "Diğer",
] as const;

export const DESTEK_ONCELIKLERI = ["Düşük", "Orta", "Yüksek"] as const;

/** Talebin açıldığı müşteri paneli — e-postalardaki bağlantılar ve yönetici
 * ekranındaki "Panel" sütunu buna göre belirlenir. */
export const DESTEK_PANELLERI = ["mukellef", "smmm"] as const;
export type DestekPaneli = (typeof DESTEK_PANELLERI)[number];
export const DESTEK_PANEL_ADLARI: Record<DestekPaneli, string> = {
  mukellef: "Mükellef",
  smmm: "SMMM",
};

export function isDestekPaneli(v: string): v is DestekPaneli {
  return (DESTEK_PANELLERI as readonly string[]).includes(v);
}

/** Müşterinin destek sayfası, ör. "/smmm/destek" */
export function destekYolu(panel: DestekPaneli) {
  return `/${panel}/destek`;
}

/**
 * Açık        — müşteri talep açtı ya da yanıt yazdı, destek ekibinin cevabı bekleniyor
 * İşlemde     — destek ekibi talebi üzerine aldı
 * Cevaplandı  — destek ekibi yanıt yazdı, müşterinin okuması/dönüşü bekleniyor
 * Kapalı      — talep sonuçlandı; müşteri yeni mesaj yazamaz
 */
export const DESTEK_DURUMLARI = ["Açık", "İşlemde", "Cevaplandı", "Kapalı"] as const;

export type DestekKategori = (typeof DESTEK_KATEGORILERI)[number];
export type DestekOncelik = (typeof DESTEK_ONCELIKLERI)[number];
export type DestekDurum = (typeof DESTEK_DURUMLARI)[number];

export interface DestekTalebi {
  id: string;
  no: number;
  /** Ekranda gösterilen talep numarası, ör. "DST-1001" */
  kod: string;
  musteriEmail: string;
  musteriAd: string | null;
  panel: DestekPaneli;
  konu: string;
  kategori: string;
  oncelik: DestekOncelik;
  durum: DestekDurum;
  createdAt: string;
  updatedAt: string;
  kapatildiAt: string | null;
}

export interface DestekEki {
  id: string;
  dosyaAdi: string;
  mime: string;
  boyut: number;
}

export interface DestekMesaji {
  id: string;
  gonderen: "musteri" | "destek";
  gonderenAd: string | null;
  mesaj: string;
  createdAt: string;
  ekler: DestekEki[];
}

export function talepKodu(no: number) {
  return `DST-${no}`;
}

/** "DST-1001" veya "1001" → 1001 */
export function talepNoCoz(kod: string | undefined | null): number | null {
  if (!kod) return null;
  const m = /^(?:DST-)?(\d{1,12})$/i.exec(kod.trim());
  return m ? Number(m[1]) : null;
}

/** Dosya ekleri */
export const EK_MAX_ADET = 5;
export const EK_MAX_BOYUT = 10 * 1024 * 1024; // dosya başına 10 MB
export const EK_MAX_TOPLAM = 20 * 1024 * 1024; // mesaj başına toplam 20 MB
export const EK_ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.xlsx,.docx";
export const MESAJ_MAX_UZUNLUK = 5000;

export function formatBoyut(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
  return `${(b / 1024 / 1024).toFixed(1).replace(/\.0$/, "")} MB`;
}

export function formatTarihSaat(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTarih(iso: string) {
  return new Date(iso).toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" });
}
