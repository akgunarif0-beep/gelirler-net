import { genericModuleRows } from "@/lib/mock-data";

interface CategoryTemplate {
  columns: string[];
  integrationNote?: string;
}

/** Column templates + integration-status copy for the SMMM alt-modül
 * categories that don't have a hand-built page yet. Each of these will be
 * wired to a real SGK/GİB/e-Fatura call once credentials are available —
 * see README.md. */
const CATEGORY_TEMPLATES: Record<string, CategoryTemplate> = {
  sgk: {
    columns: ["Mükellef", "SGK Sicil No", "Dönem", "Durum"],
    integrationNote: "SGK e-Bildirge servisi henüz bağlanmadı — bu ekran mock veriyle çalışıyor.",
  },
  "vergi-beyanname": {
    columns: ["Mükellef", "Vergi No", "Dönem", "Tutar", "Durum"],
    integrationNote: "GİB Beyanname servisi henüz bağlanmadı — bu ekran mock veriyle çalışıyor.",
  },
  "e-tebligat": {
    columns: ["Mükellef", "Tebligat No", "Tarih", "Durum"],
    integrationNote: "e-Tebligat (PTT/GİB) servisi henüz bağlanmadı — bu ekran mock veriyle çalışıyor.",
  },
  "e-fatura": {
    columns: ["Mükellef", "Fatura No", "Tarih", "Tutar", "Durum"],
    integrationNote: "e-Fatura/e-Arşiv entegratör bağlantısı henüz kurulmadı — bu ekran mock veriyle çalışıyor.",
  },
  "mukellef-portali": {
    columns: ["Mükellef", "Kayıt No", "Tarih", "Durum"],
  },
  "e-defter": {
    columns: ["Mükellef", "Dönem", "Defter Türü", "Durum"],
    integrationNote: "e-Defter saklama entegrasyonu (bkz. Ayarlar > Entegrasyon Ayarları) henüz bağlanmadı — bu ekran mock veriyle çalışıyor.",
  },
  dilekceler: {
    columns: ["Mükellef", "Dilekçe Türü", "Tarih", "Durum"],
    integrationNote: "GİB/SGK dilekçe gönderim servisi henüz bağlanmadı — bu ekran mock veriyle çalışıyor.",
  },
  "bordro-takip": {
    columns: ["Mükellef", "Personel", "Dönem", "Tutar", "Durum"],
  },
  odeme: {
    columns: ["Mükellef", "Dönem", "Tutar", "Vade Tarihi", "Durum"],
  },
  "cari-mali": {
    columns: ["Mükellef", "Kayıt No", "Tarih", "Bakiye", "Durum"],
  },
  "sorgulama-analiz": {
    columns: ["Mükellef", "Sorgu No", "Tarih", "Durum"],
  },
  diger: {
    columns: ["Mükellef", "Kayıt No", "Tarih", "Durum"],
  },
  "personel-yonetimi": {
    columns: ["Personel", "Pozisyon", "Dönem", "Durum"],
  },

  // --- Mükellef Paneli (ERP modülleri) ---
  gelirler: { columns: ["Belge No", "Müşteri", "Tarih", "Tutar", "Durum"] },
  giderler: { columns: ["Belge No", "Tedarikçi", "Tarih", "Tutar", "Durum"] },
  "e-faturalar": {
    columns: ["Fatura No", "Müşteri", "Tarih", "Tutar", "Durum"],
    integrationNote: "GİB e-Fatura entegratör bağlantısı henüz kurulmadı — bu ekran mock veriyle çalışıyor.",
  },
  "e-arsiv-faturalari": {
    columns: ["Fatura No", "Müşteri", "Tarih", "Tutar", "Durum"],
    integrationNote: "GİB e-Arşiv raporlama servisi henüz bağlanmadı — bu ekran mock veriyle çalışıyor.",
  },
  irsaliye: { columns: ["İrsaliye No", "Müşteri", "Tarih", "Durum"] },
  "e-irsaliyeler": {
    columns: ["İrsaliye No", "Müşteri", "Tarih", "Durum"],
    integrationNote: "GİB e-İrsaliye entegratör bağlantısı henüz kurulmadı — bu ekran mock veriyle çalışıyor.",
  },
  "urun-hizmet": { columns: ["Ürün/Hizmet Kodu", "Ürün Adı", "Kategori", "Stok", "Tutar"] },
  depo: { columns: ["Depo Kodu", "Depo Adı", "Şehir", "Ürün Adı", "Stok"] },
  // Note: personel, kullanici, raporlar, tanimlar, finans (renamed "Nakit"),
  // cek-senet, gider, siparis, teklif and musteri-tedarikci removed — now
  // handled by dedicated components (PersonelSection, KullaniciSection,
  // ReportsSection, TanimlarSection, NakitSection, CekSenetSection,
  // GiderSection, SiparisSection, TeklifSection, MusteriTedarikciSection)
  // wired directly in the [[...slug]] page switch statement, since the
  // reference UI for these sections is far richer than the generic table
  // fallback.
};

export interface ModuleContent {
  columns: string[];
  rows: Record<string, string>[];
  integrationNote?: string;
}

export function getGenericModuleContent(
  categorySlug: string,
  itemSlug: string,
): ModuleContent | null {
  const template = CATEGORY_TEMPLATES[categorySlug];
  if (!template) return null;
  return {
    columns: template.columns,
    rows: genericModuleRows(`${categorySlug}-${itemSlug}`, template.columns, 7),
    integrationNote: template.integrationNote,
  };
}

export const GENERIC_CATEGORY_SLUGS = Object.keys(CATEGORY_TEMPLATES);
