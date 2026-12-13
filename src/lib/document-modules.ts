// Config-driven definitions for the "rich" Gelirler / Giderler / İrsaliye /
// e-Fatura / e-Arşiv / e-İrsaliye pages — mirrors the multi-tab creation
// forms, filter-chip list pages and line-item/KDV tables of the reference
// UI the user shared. Two components consume this file:
//   - DocumentListPage.tsx  (search, filter chips, column picker, pagination)
//   - DocumentCreateForm.tsx (party card, tabbed info card, line items)
// Both are wired into the /mukellef/[[...slug]] router in page.tsx.

import { mukellefler } from "@/lib/mock-data";
import { ILLER } from "@/lib/il-ilce";
import { SIK_BIRIMLER } from "@/lib/gib-birimler";

export type FieldType = "text" | "number" | "date" | "datetime" | "select" | "textarea";

export interface FormField {
  key: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  options?: string[];
  defaultValue?: string;
}

export interface FormTab {
  key: string;
  label: string;
  fields: FormField[];
}

export interface PartyConfig {
  cardTitle: string;
  cardSubtitle: string;
  fieldLabel: string;
  radioOptions: string[];
  selectPlaceholder: string;
}

export interface ListColumn {
  key: string;
  label: string;
}

export interface ListFilter {
  key: string;
  label: string;
  type: "select" | "date-range";
  options?: string[];
}

export interface CreateFormConfig {
  party: PartyConfig;
  infoCardTitle: string;
  infoCardSubtitle: string;
  tabs: FormTab[];
  lineItemStyle: "fatura" | "irsaliye";
  lineItemButtonLabel: string;
  summaryTitle: string;
  noSuffix: string; // label for the seri/no field used when generating the record's display number
}

export interface DocumentModuleConfig {
  key: string;
  docNoun: string;
  createButtonLabel: string;
  showExcelImport: boolean;
  countBadgeLabel?: string;
  listColumns: ListColumn[];
  filters: ListFilter[];
  searchKey: string;
  searchPlaceholder: string;
  integrationNote?: string;
  createForm?: CreateFormConfig;
  /** true ise, kayıt detay modalında (Gelen e-Faturalar) bir "Kabul Et /
   * Reddet" iş akışı gösterilir — bkz. GelenFaturaKabulPaneli.tsx. */
  incomingInvoiceWorkflow?: boolean;
  /** true ise, kayıt detay modalında (Gelen e-İrsaliyeler) İsNet'in
   * ReceiptAdvice (irsaliye yanıtı) modelini yansıtan bir "Kabul Et /
   * Kısmi Kabul Et / Reddet" iş akışı gösterilir — bkz.
   * GelenIrsaliyeKabulPaneli.tsx ve src/lib/isnet-eirsaliye-servisi.ts. */
  receiptAdviceWorkflow?: boolean;
  /** true ise, kayıt detay modalında "PDF Olarak Görüntüle" butonu
   * gösterilir — bkz. viewBelgeAsPdf (export-utils.ts). */
  pdfViewable?: boolean;
  /** true ise, sabit `integrationNote` metni yerine mükellefin Ayarlar >
   * E-Fatura Entegratör Ayarları'ndaki bağlantı durumuna (store.eFaturaEntegrator)
   * göre DİNAMİK bir banner gösterilir — bağlıysa başarı, değilse uyarı
   * (Luca/GİB e-Belge portalı üzerinden sorgulanabilme durumunu yansıtır). */
  connectionAware?: boolean;
}

// --- shared option lists -----------------------------------------------

export const CURRENCY_OPTIONS = ["TRY", "USD", "EUR", "GBP"];
export const ENTEGRASYON_OPTIONS = [
  "İsnet",
  "Uyumsoft",
  "Foriba",
  "Mikro",
  "Luca",
  "GİB Portalı (e-Belge)",
  "Park Entegrasyon",
  "Hızlı Teknoloji (e-Connect)",
  "izibiz",
];
export const BAYI_OPTIONS = ["Merkez Bayi", "İstanbul Bayi", "Ankara Bayi", "İzmir Bayi"];
export const ODEME_SEKLI_OPTIONS = ["Nakit", "Kredi Kartı", "Havale/EFT", "Çek", "Senet"];
export const IADE_NEDENI_OPTIONS = ["Hatalı Ürün", "Fazla Teslimat", "Sözleşme İptali", "Diğer"];
export const IRSALIYE_SENARYO_OPTIONS = ["Temel", "Ticari", "Yolcu Beraberi Eşya"];
/** Türkiye'nin 81 ili (alfabetik) — bkz. src/lib/il-ilce.ts */
export const CITY_OPTIONS = ILLER.map((i) => i.ad);

export const KDV_OPTIONS: { label: string; rate: number }[] = [
  { label: "KDV'siz (%0)", rate: 0 },
  { label: "%1", rate: 0.01 },
  { label: "%10", rate: 0.1 },
  { label: "%20", rate: 0.2 },
];

export interface ProductCatalogEntry {
  name: string;
  birim: string;
  fiyat: number;
}

export const PRODUCT_CATALOG: ProductCatalogEntry[] = [
  { name: "A4 Fotokopi Kağıdı", birim: "Adet", fiyat: 185 },
  { name: "Ofis Sandalyesi", birim: "Adet", fiyat: 2450 },
  { name: "Dizüstü Bilgisayar", birim: "Adet", fiyat: 28500 },
  { name: "Yazıcı Kartuşu", birim: "Adet", fiyat: 620 },
  { name: "Masaüstü Monitör", birim: "Adet", fiyat: 4750 },
  { name: "USB Bellek 64GB", birim: "Adet", fiyat: 210 },
  { name: "Danışmanlık Hizmeti", birim: "Saat", fiyat: 1200 },
  { name: "Nakliye Hizmeti", birim: "Sefer", fiyat: 3500 },
];

/** GİB birim adları (bkz. src/lib/gib-birimler.ts) */
export const BIRIM_OPTIONS = SIK_BIRIMLER;

const PARTY_NAMES = mukellefler.map((m) => m.name);

const genericTab2: FormTab = {
  key: "diger-bilgiler",
  label: "Diğer Bilgiler",
  fields: [
    { key: "siparisNo", label: "Sipariş No", type: "text", placeholder: "Sipariş No" },
    { key: "projeKodu", label: "Proje Kodu", type: "text", placeholder: "Proje Kodu" },
    { key: "odemeSekli", label: "Ödeme Şekli", type: "select", options: ODEME_SEKLI_OPTIONS },
    { key: "aciklama", label: "Açıklama", type: "textarea", placeholder: "Açıklama" },
  ],
};

function iadeTab(): FormTab {
  return {
    key: "iade-bilgileri",
    label: "İade Bilgileri",
    fields: [
      { key: "iadeNedeni", label: "İade Nedeni", type: "select", options: IADE_NEDENI_OPTIONS },
      { key: "orijinalFaturaNo", label: "Orijinal Fatura No", type: "text", placeholder: "Orijinal Fatura No" },
      { key: "iadeAciklama", label: "İade Açıklaması", type: "textarea", placeholder: "İade Açıklaması" },
    ],
  };
}

function faturaBilgileriTab(opts: {
  faturaTipiDefault?: string;
  faturaTipiOptions?: string[];
  withSevkTarihi?: boolean;
  withEntegrasyon?: boolean;
}): FormTab {
  const fields: FormField[] = [];
  if (opts.faturaTipiOptions) {
    fields.push({
      key: "faturaTipi",
      label: "Fatura Tipi",
      type: "select",
      options: opts.faturaTipiOptions,
      defaultValue: opts.faturaTipiDefault,
    });
  }
  fields.push({ key: "faturaSeriNo", label: "Fatura Seri No", type: "text", placeholder: "Fatura Seri No" });
  fields.push({ key: "faturaTarihi", label: "Fatura Tarihi", type: "datetime" });
  if (opts.withSevkTarihi) {
    fields.push({ key: "sevkTarihi", label: "Sevk Tarihi", type: "datetime" });
  }
  fields.push({ key: "vadeTarihi", label: "Vade Tarihi", type: "date" });
  fields.push({ key: "dovizCinsi", label: "Döviz Cinsi", type: "select", options: CURRENCY_OPTIONS, defaultValue: "TRY" });
  fields.push({ key: "dovizKuru", label: "Döviz Kuru", type: "text", defaultValue: "1" });
  if (opts.withEntegrasyon) {
    fields.push({ key: "entegrasyonTipi", label: "Entegrasyon Tipi", type: "select", options: ENTEGRASYON_OPTIONS });
    fields.push({ key: "bayi", label: "Bayi", type: "select", options: BAYI_OPTIONS, placeholder: "Seçiniz" });
  }
  return { key: "fatura-bilgileri", label: "Fatura Bilgileri", fields };
}

function irsaliyeBilgileriTab(irsaliyeTipiDefault: string): FormTab {
  return {
    key: "irsaliye",
    label: "İrsaliye",
    fields: [
      { key: "seriSiraNo", label: "Seri/Sıra No", type: "text", placeholder: "Seri/Sıra No" },
      { key: "irsaliyeTipi", label: "İrsaliye Tipi", type: "select", options: ["SEVK", "İADE", "DİĞER"], defaultValue: irsaliyeTipiDefault },
      { key: "irsaliyeSenaryosu", label: "İrsaliye Senaryosu", type: "select", options: IRSALIYE_SENARYO_OPTIONS, defaultValue: "Temel" },
      { key: "belgeTarihi", label: "Belge Tarihi", type: "datetime" },
      { key: "fiiliSevkTarihi", label: "Fiili Sevk Tarihi", type: "datetime" },
      { key: "dovizCinsi", label: "Döviz Cinsi", type: "select", options: CURRENCY_OPTIONS, defaultValue: "TRY" },
      { key: "dovizKuru", label: "Döviz Kuru", type: "text", defaultValue: "1" },
      { key: "entegrasyonTipi", label: "Entegrasyon Tipi", type: "select", options: ENTEGRASYON_OPTIONS, placeholder: "Seçiniz" },
      { key: "bayi", label: "Bayi", type: "select", options: BAYI_OPTIONS, placeholder: "Seçiniz" },
    ],
  };
}

const eIrsaliyeTab: FormTab = {
  key: "e-irsaliye",
  label: "e-İrsaliye",
  fields: [
    { key: "gibDurumu", label: "GİB Durumu", type: "select", options: ["Taslak", "Gönderilecek", "Gönderildi"], defaultValue: "Taslak" },
    { key: "gibSenaryo", label: "GİB Senaryosu", type: "select", options: ["Temel", "Ticari"] },
    { key: "faturayaDonustur", label: "Faturaya Dönüştürülsün mü?", type: "select", options: ["Hayır", "Evet"], defaultValue: "Hayır" },
    { key: "eIrsaliyeNot", label: "Not", type: "textarea", placeholder: "Not" },
  ],
};

const sevkAdresiTab: FormTab = {
  key: "sevk-adresi",
  label: "Sevk Adresi",
  fields: [
    { key: "adres", label: "Adres", type: "textarea", placeholder: "Sevk adresi" },
    { key: "il", label: "İl", type: "select", options: CITY_OPTIONS },
    { key: "ilce", label: "İlçe", type: "text", placeholder: "İlçe" },
    { key: "postaKodu", label: "Posta Kodu", type: "text", placeholder: "Posta Kodu" },
  ],
};

const soforDorseTab: FormTab = {
  key: "soforler-dorseler",
  label: "Şoförler/Dorseler",
  fields: [
    { key: "soforAdi", label: "Şoför Adı", type: "text", placeholder: "Şoför Adı Soyadı" },
    { key: "soforTc", label: "TC Kimlik No", type: "text", placeholder: "TC Kimlik No" },
    { key: "plaka", label: "Araç Plakası", type: "text", placeholder: "34 ABC 123" },
    { key: "dorsePlaka", label: "Dorse Plakası", type: "text", placeholder: "34 DEF 456" },
  ],
};

const irsaliyeDigerTab: FormTab = {
  key: "diger",
  label: "Diğer",
  fields: [
    { key: "projeKodu", label: "Proje Kodu", type: "text", placeholder: "Proje Kodu" },
    { key: "referansNo", label: "Referans No", type: "text", placeholder: "Referans No" },
    { key: "notlar", label: "Notlar", type: "textarea", placeholder: "Notlar" },
  ],
};

function musteriParty(radioOptions: string[]): PartyConfig {
  return {
    cardTitle: "Alıcı Bilgileri",
    cardSubtitle: "Alıcı bilgilerini düzenleyebilirsiniz.",
    fieldLabel: "Müşteri",
    radioOptions,
    selectPlaceholder: "Müşteri Seçiniz",
  };
}

function tedarikciParty(radioOptions: string[]): PartyConfig {
  return {
    cardTitle: "Satıcı Bilgileri",
    cardSubtitle: "Satıcı bilgilerini düzenleyebilirsiniz.",
    fieldLabel: "Tedarikçi",
    radioOptions,
    selectPlaceholder: "Tedarikçi Seçiniz",
  };
}

const eFaturaListColumns: ListColumn[] = [
  { key: "faturaNo", label: "Fatura No" },
  { key: "musteri", label: "Müşteri" },
  { key: "faturaTipi", label: "Fatura Tipi" },
  { key: "senaryoTipi", label: "Senaryo Tipi" },
  { key: "odenecekTutar", label: "Ödenecek Tutar" },
  { key: "kdvTutari", label: "KDV Tutarı" },
  { key: "dovizKodu", label: "Döviz Kodu" },
  { key: "durum", label: "Durum" },
  { key: "ettn", label: "ETTN" },
  { key: "tarih", label: "Tarih" },
];

const eArsivListColumns: ListColumn[] = [
  { key: "faturaNo", label: "Fatura No" },
  { key: "musteri", label: "Müşteri" },
  { key: "faturaTipi", label: "Fatura Tipi" },
  { key: "senaryoTipi", label: "Senaryo Tipi" },
  { key: "odenecekTutar", label: "Ödenecek Tutar" },
  { key: "dovizCinsi", label: "Döviz Cinsi" },
  { key: "durum", label: "Durum" },
  { key: "ettn", label: "ETTN" },
  { key: "tarih", label: "Tarih" },
];

const irsaliyeListColumns: ListColumn[] = [
  { key: "irsaliyeSeriNo", label: "İrsaliye Seri/No" },
  { key: "musteriTedarikci", label: "Müşteri/Tedarikçi" },
  { key: "evrakTarihi", label: "Evrak Tarihi" },
  { key: "sevkTarihi", label: "Sevk Tarihi" },
  { key: "faturalasma", label: "Faturalaşma" },
  { key: "durum", label: "Durum" },
  { key: "grupKodu", label: "Grup Kodu" },
  { key: "ozelKod", label: "Özel Kod" },
  { key: "aciklama", label: "Açıklama" },
  { key: "tip", label: "Tip" },
];

function irsaliyeCreateForm(opts: {
  party: PartyConfig;
  irsaliyeTipiDefault: string;
}): CreateFormConfig {
  return {
    party: opts.party,
    infoCardTitle: "İrsaliye Bilgileri",
    infoCardSubtitle: "İrsaliye detaylarını düzenleyebilirsiniz.",
    tabs: [irsaliyeBilgileriTab(opts.irsaliyeTipiDefault), eIrsaliyeTab, sevkAdresiTab, soforDorseTab, irsaliyeDigerTab],
    lineItemStyle: "irsaliye",
    lineItemButtonLabel: "Yeni İrsaliye Kalemi Ekle",
    summaryTitle: "İRSALİYE ÖZETİ",
    noSuffix: "İRS",
  };
}

export const DOCUMENT_MODULES: Record<string, DocumentModuleConfig> = {
  "gelirler/satis-faturalari": {
    key: "gelirler/satis-faturalari",
    docNoun: "Fatura",
    createButtonLabel: "Yeni Fatura Oluştur",
    showExcelImport: true,
    listColumns: [
      { key: "faturaNo", label: "Fatura No" },
      { key: "musteri", label: "Müşteri" },
      { key: "faturaTuru", label: "Fatura Türü" },
      { key: "faturaTipi", label: "Fatura Tipi" },
      { key: "senaryoTipi", label: "Senaryo Tipi" },
      { key: "tutar", label: "Tutar" },
      { key: "dovizCinsi", label: "Döviz Cinsi" },
      { key: "durum", label: "Durum" },
      { key: "iptalItiraz", label: "İptal / İtiraz" },
      { key: "vadeTarihi", label: "Vade Tarihi" },
      { key: "tarih", label: "Tarih" },
      { key: "muhasebelesmeDurumu", label: "Muhasebeleşme Durumu" },
    ],
    filters: [
      { key: "musteri", label: "Müşteri", type: "select", options: PARTY_NAMES },
      { key: "faturaTipi", label: "Fatura Tipi", type: "select", options: ["Satış", "İhraç Kayıtlı", "Özel Matrah", "İstisna"] },
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "durum", label: "Durum", type: "select", options: ["Taslak", "Onaylandı", "Gönderildi", "İptal Edildi"] },
      { key: "entegratorDurum", label: "Entegratör Durum", type: "select", options: ["Bekliyor", "Gönderildi", "Başarılı", "Hatalı"] },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "faturaNo",
    searchPlaceholder: "Fatura No",
    createForm: {
      party: musteriParty(["Müşteri", "Geçici Müşteri", "Muhtelif Müşteri"]),
      infoCardTitle: "Fatura Bilgileri",
      infoCardSubtitle: "Fatura detaylarını düzenleyebilirsiniz.",
      tabs: [
        faturaBilgileriTab({
          faturaTipiDefault: "Satış",
          faturaTipiOptions: ["Satış", "İhraç Kayıtlı", "Özel Matrah", "İstisna"],
          withSevkTarihi: true,
          withEntegrasyon: true,
        }),
        genericTab2,
      ],
      lineItemStyle: "fatura",
      lineItemButtonLabel: "Yeni Fatura Kalemi Ekle",
      summaryTitle: "FATURA ÖZETİ",
      noSuffix: "SAT",
    },
  },

  "gelirler/alis-iade-faturalari": {
    key: "gelirler/alis-iade-faturalari",
    docNoun: "Fatura",
    createButtonLabel: "Yeni Fatura Oluştur",
    showExcelImport: false,
    listColumns: [
      { key: "faturaNo", label: "Fatura No" },
      { key: "musteri", label: "Müşteri" },
      { key: "faturaTuru", label: "Fatura Türü" },
      { key: "senaryoTipi", label: "Senaryo Tipi" },
      { key: "tutar", label: "Tutar" },
      { key: "dovizCinsi", label: "Döviz Cinsi" },
      { key: "durum", label: "Durum" },
      { key: "vadeTarihi", label: "Vade Tarihi" },
      { key: "tarih", label: "Tarih" },
      { key: "muhasebelesmeDurumu", label: "Muhasebeleşme Durumu" },
    ],
    filters: [
      { key: "musteri", label: "Müşteri", type: "select", options: PARTY_NAMES },
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "entegratorDurum", label: "Entegratör Durum", type: "select", options: ["Bekliyor", "Gönderildi", "Başarılı", "Hatalı"] },
      { key: "entegratorDurum2", label: "Entegratör Durum 2", type: "select", options: ["Bekliyor", "Onaylandı", "Reddedildi"] },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "faturaNo",
    searchPlaceholder: "Fatura No",
    createForm: {
      party: tedarikciParty(["Tedarikçi", "Geçici Tedarikçi", "Muhtelif Tedarikçi"]),
      infoCardTitle: "Fatura Bilgileri",
      infoCardSubtitle: "Fatura detaylarını düzenleyebilirsiniz.",
      tabs: [
        faturaBilgileriTab({
          faturaTipiDefault: "İade",
          faturaTipiOptions: ["İade", "Kısmi İade"],
          withSevkTarihi: true,
          withEntegrasyon: true,
        }),
        genericTab2,
        iadeTab(),
      ],
      lineItemStyle: "fatura",
      lineItemButtonLabel: "Yeni Fatura Kalemi Ekle",
      summaryTitle: "FATURA ÖZETİ",
      noSuffix: "AİF",
    },
  },

  "giderler/alis-faturalari": {
    key: "giderler/alis-faturalari",
    docNoun: "Alış Faturası",
    createButtonLabel: "Yeni Ekle",
    showExcelImport: true,
    countBadgeLabel: "Alış Faturası",
    listColumns: [
      { key: "faturaNo", label: "Fatura No" },
      { key: "musteri", label: "Müşteri" },
      { key: "faturaTuru", label: "Fatura Türü" },
      { key: "faturaTipi", label: "Fatura Tipi" },
      { key: "senaryoTipi", label: "Senaryo Tipi" },
      { key: "tutar", label: "Tutar" },
      { key: "dovizCinsi", label: "Döviz Cinsi" },
      { key: "durum", label: "Durum" },
      { key: "iptalItiraz", label: "İptal / İtiraz" },
      { key: "vadeTarihi", label: "Vade Tarihi" },
      { key: "tarih", label: "Tarih" },
      { key: "muhasebelesmeDurumu", label: "Muhasebeleşme Durumu" },
    ],
    filters: [
      { key: "musteri", label: "Müşteri", type: "select", options: PARTY_NAMES },
      { key: "faturaTipi", label: "Fatura Tipi", type: "select", options: ["Alış", "İthalat", "Özel Matrah"] },
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "durum", label: "Durum", type: "select", options: ["Taslak", "Onaylandı", "Gönderildi", "İptal Edildi"] },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "faturaNo",
    searchPlaceholder: "Fatura No",
    createForm: {
      party: tedarikciParty(["Tedarikçi", "Geçici Tedarikçi"]),
      infoCardTitle: "Fatura Bilgileri",
      infoCardSubtitle: "Fatura detaylarını düzenleyebilirsiniz.",
      tabs: [faturaBilgileriTab({ withSevkTarihi: false, withEntegrasyon: false }), genericTab2],
      lineItemStyle: "fatura",
      lineItemButtonLabel: "Yeni Fatura Kalemi Ekle",
      summaryTitle: "FATURA ÖZETİ",
      noSuffix: "ALF",
    },
  },

  "giderler/satis-iade-faturalari": {
    key: "giderler/satis-iade-faturalari",
    docNoun: "Fatura",
    createButtonLabel: "Yeni Fatura Oluştur",
    showExcelImport: false,
    listColumns: [
      { key: "faturaNo", label: "Fatura No" },
      { key: "musteri", label: "Müşteri" },
      { key: "faturaTuru", label: "Fatura Türü" },
      { key: "senaryoTipi", label: "Senaryo Tipi" },
      { key: "tutar", label: "Tutar" },
      { key: "dovizCinsi", label: "Döviz Cinsi" },
      { key: "durum", label: "Durum" },
      { key: "vadeTarihi", label: "Vade Tarihi" },
      { key: "tarih", label: "Tarih" },
      { key: "muhasebelesmeDurumu", label: "Muhasebeleşme Durumu" },
    ],
    filters: [
      { key: "musteri", label: "Müşteri", type: "select", options: PARTY_NAMES },
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "entegratorDurum", label: "Entegratör Durum", type: "select", options: ["Bekliyor", "Gönderildi", "Başarılı", "Hatalı"] },
      { key: "entegratorDurum2", label: "Entegratör Durum 2", type: "select", options: ["Bekliyor", "Onaylandı", "Reddedildi"] },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "faturaNo",
    searchPlaceholder: "Fatura No",
    createForm: {
      party: musteriParty(["Müşteri", "Geçici Müşteri", "Muhtelif Müşteri"]),
      infoCardTitle: "Fatura Bilgileri",
      infoCardSubtitle: "Fatura detaylarını düzenleyebilirsiniz.",
      tabs: [
        faturaBilgileriTab({ faturaTipiDefault: "İade", faturaTipiOptions: ["İade", "Kısmi İade"], withSevkTarihi: false, withEntegrasyon: false }),
        genericTab2,
        iadeTab(),
      ],
      lineItemStyle: "fatura",
      lineItemButtonLabel: "Yeni Fatura Kalemi Ekle",
      summaryTitle: "FATURA ÖZETİ",
      noSuffix: "SİF",
    },
  },

  "e-faturalar/gelen-e-faturalar": {
    key: "e-faturalar/gelen-e-faturalar",
    docNoun: "Fatura",
    createButtonLabel: "",
    showExcelImport: false,
    listColumns: eFaturaListColumns,
    filters: [
      { key: "faturaTipi", label: "Fatura Tipi", type: "select", options: ["Satış", "İade", "İstisna"] },
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "faturaNo",
    searchPlaceholder: "Fatura No",
    integrationNote: "GİB e-Fatura entegratör bağlantısı henüz kurulmadı — bu ekran mock veriyle çalışıyor.",
    incomingInvoiceWorkflow: true,
    connectionAware: true,
    pdfViewable: true,
  },

  "e-faturalar/giden-e-faturalar": {
    key: "e-faturalar/giden-e-faturalar",
    docNoun: "Fatura",
    createButtonLabel: "",
    showExcelImport: false,
    listColumns: eFaturaListColumns,
    filters: [
      { key: "faturaTipi", label: "Fatura Tipi", type: "select", options: ["Satış", "İade", "İstisna"] },
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "faturaNo",
    searchPlaceholder: "Fatura No",
    integrationNote:
      "Ayarlar > E-Fatura Entegratör Ayarları'ndan seçtiğiniz entegratöre (İsNet, Uyumsoft, Foriba, Mikro, Luca, GİB e-Belge Portalı) fatura ekranından \"E-Fatura Gönder\" ile gönderdiğiniz belgeler burada listelenir. Bu bir demo entegrasyondur — gerçek entegratör hesabı/GİB bağlantısı olmadan belge gerçekte iletilmez, ETTN ve durum bilgisi simüle edilir.",
    connectionAware: true,
    pdfViewable: true,
  },

  "e-arsiv-faturalari/gelen-e-arsiv-faturalari": {
    key: "e-arsiv-faturalari/gelen-e-arsiv-faturalari",
    docNoun: "Fatura",
    createButtonLabel: "",
    showExcelImport: false,
    listColumns: eArsivListColumns,
    filters: [
      { key: "faturaTipi", label: "Fatura Tipi", type: "select", options: ["Satış", "İade", "İstisna"] },
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "faturaNo",
    searchPlaceholder: "Fatura No",
    incomingInvoiceWorkflow: true,
    connectionAware: true,
    pdfViewable: true,
  },

  "e-arsiv-faturalari/giden-e-arsiv-faturalari": {
    key: "e-arsiv-faturalari/giden-e-arsiv-faturalari",
    docNoun: "Fatura",
    createButtonLabel: "",
    showExcelImport: false,
    listColumns: eArsivListColumns,
    filters: [
      { key: "faturaTipi", label: "Fatura Tipi", type: "select", options: ["Satış", "İade", "İstisna"] },
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "faturaNo",
    searchPlaceholder: "Fatura No",
    integrationNote:
      "Fatura ekranından e-Fatura mükellefi olmayan bir alıcıya \"E-Fatura Gönder\" ile gönderdiğiniz belgeler (entegratör bunları otomatik e-Arşiv Fatura olarak işler) burada listelenir. Demo entegrasyondur — gerçek entegratör hesabı/GİB bağlantısı olmadan belge gerçekte iletilmez.",
    connectionAware: true,
    pdfViewable: true,
  },

  "irsaliye/alis-irsaliyesi": {
    key: "irsaliye/alis-irsaliyesi",
    docNoun: "İrsaliye",
    createButtonLabel: "Yeni Alış İrsaliyesi Ekle",
    showExcelImport: false,
    countBadgeLabel: "İrsaliye",
    listColumns: irsaliyeListColumns,
    filters: [
      { key: "musteriTedarikci", label: "Müşteri", type: "select", options: PARTY_NAMES },
      { key: "evrakTarihi", label: "Tarih", type: "date-range" },
    ],
    searchKey: "irsaliyeSeriNo",
    searchPlaceholder: "İrsaliye No",
    createForm: irsaliyeCreateForm({ party: tedarikciParty(["Tedarikçi", "Geçici Tedarikçi"]), irsaliyeTipiDefault: "SEVK" }),
  },

  "irsaliye/alis-iade-irsaliyesi": {
    key: "irsaliye/alis-iade-irsaliyesi",
    docNoun: "İrsaliye",
    createButtonLabel: "Yeni Alış İade İrsaliyesi Ekle",
    showExcelImport: false,
    countBadgeLabel: "İrsaliye",
    listColumns: irsaliyeListColumns,
    filters: [
      { key: "musteriTedarikci", label: "Müşteri", type: "select", options: PARTY_NAMES },
      { key: "evrakTarihi", label: "Tarih", type: "date-range" },
    ],
    searchKey: "irsaliyeSeriNo",
    searchPlaceholder: "İrsaliye No",
    createForm: irsaliyeCreateForm({
      party: tedarikciParty(["Tedarikçi", "Geçici Tedarikçi", "Muhtelif Tedarikçi"]),
      irsaliyeTipiDefault: "İADE",
    }),
  },

  "irsaliye/satis-irsaliyesi": {
    key: "irsaliye/satis-irsaliyesi",
    docNoun: "İrsaliye",
    createButtonLabel: "Yeni Satış İrsaliyesi Ekle",
    showExcelImport: false,
    countBadgeLabel: "İrsaliye",
    listColumns: irsaliyeListColumns,
    filters: [
      { key: "musteriTedarikci", label: "Müşteri", type: "select", options: PARTY_NAMES },
      { key: "evrakTarihi", label: "Tarih", type: "date-range" },
    ],
    searchKey: "irsaliyeSeriNo",
    searchPlaceholder: "İrsaliye No",
    createForm: irsaliyeCreateForm({ party: musteriParty(["Müşteri", "Geçici Müşteri"]), irsaliyeTipiDefault: "SEVK" }),
  },

  "irsaliye/satis-iade-irsaliyesi": {
    key: "irsaliye/satis-iade-irsaliyesi",
    docNoun: "İrsaliye",
    createButtonLabel: "Yeni Satış İade İrsaliyesi Ekle",
    showExcelImport: false,
    countBadgeLabel: "İrsaliye",
    listColumns: irsaliyeListColumns,
    filters: [
      { key: "musteriTedarikci", label: "Müşteri", type: "select", options: PARTY_NAMES },
      { key: "evrakTarihi", label: "Tarih", type: "date-range" },
    ],
    searchKey: "irsaliyeSeriNo",
    searchPlaceholder: "İrsaliye No",
    createForm: irsaliyeCreateForm({
      party: musteriParty(["Müşteri", "Geçici Müşteri", "Muhtelif Müşteri"]),
      irsaliyeTipiDefault: "İADE",
    }),
  },

  "e-irsaliyeler/gelen-e-irsaliyeler": {
    key: "e-irsaliyeler/gelen-e-irsaliyeler",
    docNoun: "İrsaliye",
    createButtonLabel: "",
    showExcelImport: false,
    listColumns: [
      { key: "irsaliyeSeriNo", label: "İrsaliye Seri/No" },
      { key: "musteriTedarikci", label: "Müşteri/Tedarikçi" },
      { key: "irsaliyeTipi", label: "İrsaliye Tipi" },
      { key: "senaryoTipi", label: "Senaryo Tipi" },
      { key: "dovizCinsi", label: "Döviz Cinsi" },
      { key: "durum", label: "Durum" },
      { key: "ettn", label: "ETTN" },
      { key: "tarih", label: "Tarih" },
    ],
    filters: [
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "irsaliyeSeriNo",
    searchPlaceholder: "İrsaliye No",
    integrationNote:
      "Satış İrsaliyesi ekranından \"İrsaliye Gönder\" ile size gönderilen e-İrsaliye'ler burada listelenir (demo). Kayıt detayından İsNet'in ReceiptAdvice modelini yansıtan bir kabul/red yanıtı gönderebilirsiniz.",
    receiptAdviceWorkflow: true,
    pdfViewable: true,
  },

  "e-irsaliyeler/giden-e-irsaliyeler": {
    key: "e-irsaliyeler/giden-e-irsaliyeler",
    docNoun: "İrsaliye",
    createButtonLabel: "",
    showExcelImport: false,
    listColumns: [
      { key: "irsaliyeSeriNo", label: "İrsaliye Seri/No" },
      { key: "musteriTedarikci", label: "Müşteri/Tedarikçi" },
      { key: "irsaliyeTipi", label: "İrsaliye Tipi" },
      { key: "senaryoTipi", label: "Senaryo Tipi" },
      { key: "dovizCinsi", label: "Döviz Cinsi" },
      { key: "durum", label: "Durum" },
      { key: "ettn", label: "ETTN" },
      { key: "tarih", label: "Tarih" },
    ],
    filters: [
      { key: "senaryoTipi", label: "Senaryo Tipi", type: "select", options: IRSALIYE_SENARYO_OPTIONS },
      { key: "tarih", label: "Tarih", type: "date-range" },
    ],
    searchKey: "irsaliyeSeriNo",
    searchPlaceholder: "İrsaliye No",
    integrationNote:
      "Satış İrsaliyesi ekranından \"İrsaliye Gönder\" ile gönderdiğiniz e-İrsaliye'ler (İsNet'in SendDespatchAdviceXml servisini model alan bir simülasyon) burada listelenir. Demo entegrasyondur — GİB'e/alıcıya gerçekte belge iletilmez, ETTN ve durum bilgisi simüle edilir.",
    pdfViewable: true,
  },
};

export const DOCUMENT_MODULE_KEYS = new Set(Object.keys(DOCUMENT_MODULES));

export function getDocumentModule(category: string, item: string): DocumentModuleConfig | null {
  return DOCUMENT_MODULES[`${category}/${item}`] ?? null;
}

// --- deterministic mock row seeding --------------------------------------

function seededRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
}

const DURUM_OPTIONS = ["Taslak", "Onaylandı", "Gönderildi", "İptal Edildi"];
const MUHASEBE_OPTIONS = ["Muhasebeleşti", "Muhasebeleşmedi"];
const FATURA_TURU_OPTIONS = ["e-Fatura", "e-Arşiv Fatura", "Kağıt Fatura"];
const IPTAL_ITIRAZ_OPTIONS = ["—", "İptal Talebi", "İtiraz Talebi"];
const FATURALASMA_OPTIONS = ["Faturalaştı", "Faturalaşmadı"];
const TIP_OPTIONS = ["Mal", "Hizmet", "Karışık"];

function randomDate(rand: () => number) {
  const day = 1 + Math.floor(rand() * 27);
  const month = 1 + Math.floor(rand() * 9);
  return `${String(day).padStart(2, "0")}.${String(month).padStart(2, "0")}.2026`;
}

function randomCurrency(rand: () => number) {
  return `₺${(1500 + Math.floor(rand() * 62000)).toLocaleString("tr-TR")},${String(Math.floor(rand() * 100)).padStart(2, "0")}`;
}

function cellValue(colKey: string, rand: () => number, seed: string, index: number): string {
  switch (colKey) {
    case "faturaNo":
      return `FTR2026${String(1000 + index).padStart(6, "0")}`;
    case "irsaliyeSeriNo":
      return `IRS2026${String(1000 + index).padStart(6, "0")}`;
    case "musteri":
    case "musteriTedarikci":
      return PARTY_NAMES[Math.floor(rand() * PARTY_NAMES.length)];
    case "faturaTuru":
      return FATURA_TURU_OPTIONS[Math.floor(rand() * FATURA_TURU_OPTIONS.length)];
    case "faturaTipi":
      return rand() > 0.5 ? "Satış" : "İade";
    case "irsaliyeTipi":
      return rand() > 0.5 ? "SEVK" : "İADE";
    case "senaryoTipi":
      return IRSALIYE_SENARYO_OPTIONS[Math.floor(rand() * IRSALIYE_SENARYO_OPTIONS.length)];
    case "tutar":
    case "odenecekTutar":
      return randomCurrency(rand);
    case "kdvTutari":
      return `₺${(150 + Math.floor(rand() * 6000)).toLocaleString("tr-TR")},00`;
    case "dovizCinsi":
    case "dovizKodu":
      return rand() > 0.85 ? "USD" : "TRY";
    case "durum":
      return DURUM_OPTIONS[Math.floor(rand() * DURUM_OPTIONS.length)];
    case "ettn": {
      const hex = (n: number) => Math.floor(n).toString(16).padStart(8, "0");
      const parts = [hex(rand() * 0xffffffff), hex(rand() * 0xffffffff), hex(rand() * 0xffffffff), hex(rand() * 0xffffffff)].join("");
      return `${parts.slice(0, 8)}-${parts.slice(8, 12)}-${parts.slice(12, 16)}-${parts.slice(16, 20)}-${parts.slice(20, 32)}`;
    }
    case "iptalItiraz":
      return IPTAL_ITIRAZ_OPTIONS[Math.floor(rand() * IPTAL_ITIRAZ_OPTIONS.length)];
    case "vadeTarihi":
    case "evrakTarihi":
    case "sevkTarihi":
    case "tarih":
      return randomDate(rand);
    case "muhasebelesmeDurumu":
      return MUHASEBE_OPTIONS[Math.floor(rand() * MUHASEBE_OPTIONS.length)];
    case "faturalasma":
      return FATURALASMA_OPTIONS[Math.floor(rand() * FATURALASMA_OPTIONS.length)];
    case "grupKodu":
      return ["Genel", "Bölge 1", "Bölge 2", "Proje A"][Math.floor(rand() * 4)];
    case "ozelKod":
      return rand() > 0.6 ? `ÖZ-${100 + Math.floor(rand() * 899)}` : "—";
    case "aciklama":
      return rand() > 0.5 ? "—" : "Standart teslimat";
    case "tip":
      return TIP_OPTIONS[Math.floor(rand() * TIP_OPTIONS.length)];
    default:
      return `${seed}-${1000 + index}`;
  }
}

export function buildDocRows(moduleKey: string, columns: ListColumn[], count = 5): Record<string, string>[] {
  const rand = seededRandom(moduleKey);
  const rows: Record<string, string>[] = [];
  for (let i = 0; i < count; i++) {
    const row: Record<string, string> = { __rowId: `${moduleKey}-seed-${i}` };
    for (const col of columns) {
      row[col.key] = cellValue(col.key, rand, moduleKey, i);
    }
    rows.push(row);
  }
  return rows;
}
