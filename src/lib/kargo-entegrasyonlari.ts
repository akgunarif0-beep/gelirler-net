/**
 * Ayarlar > Kargo Entegrasyonu için MOCK (demo) kargo/taşıyıcı firma
 * tanımları.
 *
 * Firma listesi ve alan adları, ilgili taşıyıcıların genel/yayınlanan
 * entegrasyon dökümantasyonu ve kimlik doğrulama yöntemleri baz alınarak
 * gerçekçi biçimde hazırlandı (bkz. her tanımın `kaynak` alanı — örn. Aras
 * Kargo için kullanıcının paylaştığı entegrasyon dökümanında da geçen
 * "SetOrder" gönderi oluşturma ve "Esasweb" raporlama servisleri). Ancak bu
 * dosyadaki hiçbir kod GERÇEK bir ağ çağrısı yapmaz — Ayarlar > Kargo
 * Entegrasyonu ekranındaki "Bağlantıyı Test Et" tamamen simülasyondur.
 */

export interface KargoAlanTanimi {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "password" | "select";
  options?: string[];
  /** false ise (örn. "(opsiyonel)" etiketli alanlar), "Bağlantıyı Test Et"
   * doğrulaması bu alanın doldurulmasını zorunlu tutmaz. Belirtilmemişse
   * (undefined) alan zorunlu kabul edilir. */
  required?: boolean;
}

export interface KargoFirmaTanimi {
  key: string;
  ad: string;
  aciklama: string;
  authAciklama: string;
  alanlar: KargoAlanTanimi[];
  yetenekler: string[];
  not: string;
  kaynak: string;
}

export const KARGO_FIRMALARI: KargoFirmaTanimi[] = [
  {
    key: "yurtici-kargo",
    ad: "Yurtiçi Kargo",
    aciklama: "Yurtiçi Kargo KOPS Web Servisi (ShippingOrderDispatcherServices) — gönderi oluşturma, barkod/etiket ve takip.",
    authAciklama: "SOAP Web Servisi — Web Servis Kullanıcı Adı + Şifre",
    alanlar: [
      { key: "wsKullaniciAdi", label: "Web Servis Kullanıcı Adı (wsUserName)" },
      { key: "wsSifre", label: "Web Servis Şifresi (wsPassword)", type: "password" },
    ],
    yetenekler: ["Gönderi Oluşturma", "Barkod/Etiket", "Kargo Takip", "Kapıda Ödeme"],
    not: "Gerçek KOPS SOAP servisi yalnızca web servis kullanıcı adı/şifresiyle doğrulanır (yurticikargo.com portal giriş bilgilerinizden farklıdır); şube/müşteri kodu ve kapıda ödeme bilgisi ayrı bir kimlik alanı değil, gönderi (cargoKey) gövdesinin bir parçasıdır.",
    kaynak: "webservices.yurticikargo.com:8080/KOPSWebServices/ShippingOrderDispatcherServices",
  },
  {
    key: "surat-kargo",
    ad: "Sürat Kargo",
    aciklama: "Sürat Kargo SOAP web servisleri — gönderi oluşturma/iptal, müşteri koduyla takip ve web entegrasyon paneli.",
    authAciklama: "SOAP Web Servisi — Gönderi Kullanıcı Adı/Şifre + Müşteri Kodu + Web Entegrasyon Şifresi",
    alanlar: [
      { key: "gonderiKullaniciAdi", label: "Gönderi Kullanıcı Adı" },
      { key: "gonderiSifre", label: "Gönderi Şifresi", type: "password" },
      { key: "musteriKodu", label: "Müşteri Kodu" },
      { key: "webEntegrasyonSifresi", label: "Web Entegrasyon Paneli Şifresi", type: "password" },
    ],
    yetenekler: ["Gönderi Oluşturma", "İptal", "Barkod/Etiket", "Kargo Takip"],
    not: "Sürat Kargo'da sandbox/test ortamı yoktur — tüm API çağrıları doğrudan canlı (prod) ortama gider; dikkatli test edilmelidir.",
    kaynak: "suratkargo.com.tr/GonderiWebServiceGercek/service.asmx",
  },
  {
    key: "dhl-express",
    ad: "DHL Express (MyDHL API)",
    aciklama: "DHL Express MyDHL API — uluslararası gönderiler için gönderi oluşturma, etiket ve takip. (DHL eCommerce yalnızca Amerika/Avrupa'da yurt içi paket dağıtımını kapsar; Türkiye için geçerli ürün MyDHL API'dir.)",
    authAciklama: "REST API — Client ID + Client Secret (OAuth2 Client Credentials)",
    alanlar: [
      { key: "clientId", label: "Client ID" },
      { key: "clientSecret", label: "Client Secret", type: "password" },
    ],
    yetenekler: ["Gönderi Oluşturma", "Uluslararası Takip", "Barkod/Etiket (Waybill)"],
    not: "OAuth2 client_credentials akışıyla alınan erişim jetonu 1 saat (3600 sn) geçerlidir ve her istekte yenilenmesi gerekir.",
    kaynak: "developer.dhl.com/",
  },
  {
    key: "aras-kargo",
    ad: "Aras Kargo",
    aciklama: "Aras Kargo SetOrder/XML web servisi (gönderi oluşturma) + Esasweb raporlama servisi entegrasyonu.",
    authAciklama: "SetOrder Web Servisi (Kullanıcı Adı + Şifre + Müşteri Kodu) + ayrı Esasweb raporlama servisi kimlik bilgileri",
    alanlar: [
      { key: "setOrderKullaniciKodu", label: "SetOrder Kullanıcı Kodu" },
      { key: "setOrderSifre", label: "SetOrder Şifresi", type: "password" },
      { key: "musteriKodu", label: "Müşteri Kodu" },
      { key: "esaswebKullaniciAdi", label: "Esasweb Kullanıcı Adı (raporlama, opsiyonel)", required: false },
      { key: "esaswebSifre", label: "Esasweb Şifresi (opsiyonel)", type: "password", required: false },
      { key: "entegrasyonKodu", label: "Entegrasyon Kodu (opsiyonel)", required: false },
    ],
    yetenekler: ["Gönderi Oluşturma (SetOrder)", "Raporlama (Esasweb)", "Barkod/Etiket", "Kargo Takip"],
    not: "Temel gönderi oluşturma SetOrder/XML servisi kullanıcı adı, şifre ve müşteri koduyla çalışır; Esasweb yalnızca gelişmiş raporlama isteyen entegratörler için ayrı ve opsiyonel bir servistir.",
    kaynak: "araskargo.com.tr/kurumsal/entegrasyon-hizmetleri, github.com/ismail0234/aras-kargo-php-api",
  },
  {
    key: "ups",
    ad: "UPS",
    aciklama: "UPS REST API — uluslararası ve yurt içi gönderi oluşturma, adres doğrulama.",
    authAciklama: "REST API — Client ID + Client Secret (OAuth2 Client Credentials)",
    alanlar: [
      { key: "clientId", label: "Client ID" },
      { key: "clientSecret", label: "Client Secret", type: "password" },
      { key: "hesapNo", label: "UPS Hesap No (opsiyonel, x-merchant-id)", required: false },
    ],
    yetenekler: ["Gönderi Oluşturma", "Barkod/Etiket", "Uluslararası Kargo", "Kargo Takip", "Adres Doğrulama"],
    not: "UPS, Haziran 2024 itibarıyla eski kullanıcı kodu/şifre tabanlı XML API'sini kapattı — artık OAuth2 Client Credentials (Client ID + Client Secret → Bearer token) zorunludur.",
    kaynak: "developer.ups.com/catalog?loc=tr_TR",
  },
  {
    key: "ptt-kargo",
    ad: "PTT Kargo",
    aciklama: "PTT Kargo kurumsal web servisi — gönderi oluşturma ve takip.",
    authAciklama: "Kullanıcı Adı + Şifre",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
    ],
    yetenekler: ["Gönderi Oluşturma", "Kargo Takip"],
    not: "PTT Kargo kurumsal anlaşma numaranız web servis kullanıcı adınızla ilişkilendirilir.",
    kaynak: "ptt.gov.tr/kurumsal-cozumler",
  },
  {
    key: "hepsijet",
    ad: "hepsiJET",
    aciklama: "hepsiJET hızlı teslimat entegrasyonu — gönderi tipi (standart/aynı gün/ertesi gün) ve depo seçimiyle gönderi oluşturma.",
    authAciklama: "Kullanıcı Adı + Şifre + Gönderi Tipi + Depo",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
      {
        key: "gonderiTipi",
        label: "Gönderi Tipi",
        type: "select",
        options: ["Hepsini Seç", "Standart", "Aynı Gün", "Ertesi Gün"],
      },
      { key: "depoKodu", label: "Depo Kodu" },
    ],
    yetenekler: ["Gönderi Oluşturma", "Aynı Gün Teslimat", "Kargo Takip"],
    not: "Depo kodu, hepsiJET panelinizde tanımlı depo/şube ile eşleşmelidir; aksi halde gönderiler işlenemez.",
    kaynak: "hepsijet.com/kurumsal",
  },
  {
    key: "byexpress",
    ad: "BYEXPRESS",
    aciklama: "BYEXPRESS kurye/kargo entegrasyonu — sözleşme numarası ile kimlik doğrulama.",
    authAciklama: "Sözleşme Numarası + Kullanıcı Adı + Şifre",
    alanlar: [
      { key: "sozlesmeNo", label: "Sözleşme Numarası" },
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
    ],
    yetenekler: ["Gönderi Oluşturma", "Kargo Takip"],
    not: "Sözleşme numarası BYEXPRESS ile yapılan kurumsal anlaşmaya göre atanır.",
    kaynak: "byexpress.com.tr",
  },
  {
    key: "kolay-gelsin",
    ad: "Kolay Gelsin",
    aciklama: "Kolay Gelsin şehir içi/şehirler arası gönderi entegrasyonu.",
    authAciklama: "Kullanıcı Adı + Şifre",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
    ],
    yetenekler: ["Gönderi Oluşturma", "Kargo Takip"],
    not: "Kolay Gelsin API kimlik bilgileri kurumsal panelden alınır.",
    kaynak: "kolaygelsin.com",
  },
  {
    key: "scotty",
    ad: "Scotty",
    aciklama: "Scotty anlık şehir içi kurye entegrasyonu.",
    authAciklama: "Kullanıcı Adı + Şifre",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
    ],
    yetenekler: ["Şehir İçi Kurye", "Anlık Takip"],
    not: "Scotty entegrasyonu şehir içi anlık teslimat siparişleri için tasarlanmıştır.",
    kaynak: "scotty.com.tr",
  },
  {
    key: "hepsilojistik",
    ad: "hepsiLojistik",
    aciklama: "hepsiLojistik fulfillment entegrasyonu — pazaryeri, depo ve kargo firması eşlemesiyle gönderi/stok yönetimi.",
    authAciklama: "Kullanıcı Adı + Şifre + Pazaryeri/Depo/Kargo Firması eşlemesi",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
      {
        key: "pazaryeri",
        label: "Pazaryeri",
        type: "select",
        options: ["Trendyol", "Hepsiburada", "Diğer"],
      },
      { key: "depo", label: "Depo" },
      { key: "kargoFirmasi", label: "Kargo Firması" },
    ],
    yetenekler: ["Fulfillment", "Depo Yönetimi", "Gönderi Oluşturma"],
    not: "hepsiLojistik entegrasyonunda depo ve kargo firması eşlemesi, siparişlerin doğru şubeden sevk edilmesi için gereklidir.",
    kaynak: "hepsilojistik.com",
  },
  {
    key: "oplog",
    ad: "OPLOG",
    aciklama: "OPLOG e-ticaret fulfillment entegrasyonu — depo ve gönderi süreçleri.",
    authAciklama: "Static Token + X-Tenant-Id başlığı",
    alanlar: [
      { key: "staticToken", label: "Static Token", type: "password" },
      { key: "xTenantId", label: "X-Tenant-Id" },
    ],
    yetenekler: ["Fulfillment", "Depo Entegrasyonu", "Kargo Takip"],
    not: "OPLOG API çağrıları her istekte Static Token ve X-Tenant-Id başlıklarını birlikte gerektirir.",
    kaynak: "oplog.com/entegrasyon",
  },
  {
    key: "pts",
    ad: "PTS",
    aciklama: "PTS uluslararası kargo/gümrük entegrasyonu — gönderi oluşturma, toplama (pickup) ve gümrük belgeleri.",
    authAciklama: "Token Tabanlı — Developer Key + User Key (OAuth2 password grant, Bearer token)",
    alanlar: [
      { key: "developerKey", label: "Developer Key" },
      { key: "userKey", label: "User Key", type: "password" },
    ],
    yetenekler: ["Gönderi Oluşturma/İptal", "Toplama (Pickup)", "Gümrük/Fatura Belgeleri", "Fiyat Sorgulama", "Kargo Takip"],
    not: "Developer Key + User Key, OAuth2 \"password grant\" ile bir Bearer erişim jetonuna (yaklaşık 1 saat geçerli) dönüştürülür; her istekte doğrudan kullanılmaz.",
    kaynak: "developer.pts.net",
  },
  {
    key: "ase",
    ad: "ASE",
    aciklama: "ASE kargo takibi — kendi API'si yerine AfterShip'in taşıyıcıyı temsilen sunduğu üçüncü parti takip servisi üzerinden çalışır.",
    authAciklama: "AfterShip API Key (as-api-key header) — ASE'nin kendi hesabı gerekmez",
    alanlar: [{ key: "asApiKey", label: "AfterShip API Key", type: "password" }],
    yetenekler: ["Kargo Takip"],
    not: "Bu entegrasyon yalnızca takiptir (tracking) — AfterShip üzerinden gönderi oluşturma, barkod/etiket veya kapıda ödeme desteklenmez; API anahtarı ASE'den değil AfterShip hesabından alınır.",
    kaynak: "aftership.com/carriers/ase/api",
  },
  {
    key: "umt",
    ad: "UMT",
    aciklama: "UMT kargo entegrasyonu — gönderi oluşturma ve takip.",
    authAciklama: "Kullanıcı Adı + Şifre",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
    ],
    yetenekler: ["Gönderi Oluşturma", "Kargo Takip"],
    not: "UMT entegrasyon kimlik bilgileri kurumsal anlaşmanızla birlikte tanımlanır.",
    kaynak: "umtkargo.com",
  },
  {
    key: "navlungo",
    ad: "Navlungo",
    aciklama: "Navlungo uluslararası nakliye/lojistik rezervasyon platformu entegrasyonu — sipariş→gönderi dönüştürme ve fiyat teklifi.",
    authAciklama: "OAuth2 (Client Credentials) — Client ID + Client Secret",
    alanlar: [
      { key: "clientId", label: "Client ID" },
      { key: "clientSecret", label: "Client Secret", type: "password" },
    ],
    yetenekler: ["Uluslararası Nakliye", "Fiyat Teklifi (300 kg'a kadar Express)", "Rezervasyon", "Kargo Takip"],
    not: "Navlungo, kargo/kuryeden çok uluslararası taşıma (deniz/hava/kara) rezervasyonlarını kapsar; makineden makineye (client credentials) erişim varsayılan olarak açık değildir, Navlungo ile ayrıca görüşülmesi gerekir.",
    kaynak: "github.com/Navlungo/public-api-docs",
  },
  {
    key: "basit-kargo",
    ad: "Basit Kargo",
    aciklama: "Basit Kargo entegrasyonu — küçük ölçekli gönderiler için gönderi oluşturma ve takip.",
    authAciklama: "Bearer Token — Hesap Ayarlarından Oluşturulan API Token",
    alanlar: [{ key: "apiToken", label: "API Token", type: "password" }],
    yetenekler: ["Gönderi Oluşturma/Güncelleme/Silme", "Barkod/Etiket", "Kargo Takip", "İade Gönderisi", "Fiyat Teklifi", "Kapıda Ödeme", "Webhook"],
    not: "Basit Kargo, düşük hacimli gönderiler için sadeleştirilmiş bir entegrasyondur; API isteklerinde token başına dakikada 120 istek sınırı vardır.",
    kaynak: "basitkargo.com/api",
  },
];
