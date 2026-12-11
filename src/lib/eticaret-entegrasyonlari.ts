/**
 * E-Ticaret pazaryeri/altyapı/ödeme sağlayıcılarının bağlantı formu için
 * MOCK (demo) platform tanımları.
 *
 * Alan adları ve "yetenekler" listesi, her sağlayıcının kendi genel/yayınlanan
 * API dökümantasyonu incelenerek gerçekçi biçimde belirlendi (bkz. her
 * tanımın `kaynak` alanı), ancak bu dosyadaki hiçbir kod GERÇEK bir ağ
 * çağrısı yapmaz — Ayarlar > E-Ticaret Entegrasyonları ekranındaki
 * "Bağlantıyı Test Et" ve senkronizasyon anahtarları tamamen simülasyondur.
 * Gerçek bir mağaza/API hesabınız olduğunda, ilgili sağlayıcı için burada
 * tanımlanan alanlarla eşleşen gerçek bir sunucu tarafı entegrasyon
 * (fetch/SOAP istemcisi) bu katmanın yerine geçebilir.
 */

export type EticaretPlatformTipi = "Pazaryeri" | "E-Ticaret Altyapısı" | "Ödeme Sistemi";

export interface EticaretAlanTanimi {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "password";
}

export interface EticaretPlatformTanimi {
  key: string;
  ad: string;
  tip: EticaretPlatformTipi;
  aciklama: string;
  /** Kimlik doğrulama yöntemi — bağlantı formunda kısa açıklama olarak gösterilir. */
  authAciklama: string;
  alanlar: EticaretAlanTanimi[];
  /** Bu sağlayıcının gerçek API'sinin sunduğu, muhasebe/faturalama için
   * anlamlı yetenekler (rozet olarak gösterilir). */
  yetenekler: string[];
  /** Kaynak dökümantasyona dayanan, forma dair önemli bir not/uyarı. */
  not: string;
  kaynak: string;
}

export const ETICARET_PLATFORMLARI: EticaretPlatformTanimi[] = [
  {
    key: "hepsiburada",
    ad: "Hepsiburada",
    tip: "Pazaryeri",
    aciklama: "Hepsiburada Pazaryeri (HMS) API'si — ürün, stok/fiyat, sipariş, kargo ve e-Fatura entegrasyonu.",
    authAciklama: "HTTP Basic Auth — Merchant ID + Kullanıcı Adı + Şifre",
    alanlar: [
      { key: "merchantId", label: "Merchant ID" },
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre / API Anahtarı", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Kargo", "İade", "Fatura", "Webhook"],
    not: "Gerçek entegrasyonda her istekte \"Merchant ID - Uygulama Adı\" biçiminde bir User-Agent başlığı zorunludur; eksikse 401 hatası döner.",
    kaynak: "developers.hepsiburada.com/tr/",
  },
  {
    key: "trendyol",
    ad: "Trendyol",
    tip: "Pazaryeri",
    aciklama: "Trendyol Marketplace API'si — satıcı panelindeki entegrasyon bilgileriyle bağlanır.",
    authAciklama: "HTTP Basic Auth — Satıcı ID (Supplier ID) + API Key + API Secret Key",
    alanlar: [
      { key: "saticiId", label: "Satıcı ID (Supplier ID)" },
      { key: "apiKey", label: "API Key" },
      { key: "apiSecret", label: "API Secret Key", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Kargo", "İade", "Fatura", "Webhook"],
    not: "Gerçek API'de aynı uç noktaya 10 saniyede en fazla 50 istek sınırı vardır; ayrıca her istekte \"{Satıcı ID} - SelfIntegration\" biçiminde bir User-Agent başlığı zorunludur, eksikse istek reddedilir.",
    kaynak: "developers.trendyol.com/",
  },
  {
    key: "ikas",
    ad: "İkas",
    tip: "E-Ticaret Altyapısı",
    aciklama: "İkas GraphQL Admin API'si — mağazanızda oluşturduğunuz özel (private) uygulama kimlik bilgileriyle bağlanır.",
    authAciklama: "OAuth2 Client Credentials — Mağaza Adı + Client ID + Client Secret",
    alanlar: [
      { key: "magazaAdi", label: "Mağaza Adı", placeholder: "magazaniz.myikas.com" },
      { key: "clientId", label: "Client ID" },
      { key: "clientSecret", label: "Client Secret", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok", "Sipariş", "Webhook"],
    not: "Gerçek entegrasyonda erişim jetonu (access token) 4 saatte bir yenilenir; İkas'ta yerleşik bir GİB e-Fatura nesnesi yoktur — fatura eşlemesi bu panelden ayrıca yapılır.",
    kaynak: "ikas.dev/docs/intro, builders.ikas.com/docs",
  },
  {
    key: "ideasoft",
    ad: "İdeasoft",
    tip: "E-Ticaret Altyapısı",
    aciklama: "İdeasoft mağaza API'si — mağazanıza kayıtlı bir uygulamanın kimlik bilgileriyle bağlanır.",
    authAciklama: "OAuth2 — Mağaza Alt Alan Adı + Client ID + Client Secret",
    alanlar: [
      { key: "magazaAdi", label: "Mağaza Alt Alan Adı", placeholder: "magazaniz.myideasoft.com" },
      { key: "clientId", label: "Client ID" },
      { key: "clientSecret", label: "Client Secret", type: "password" },
    ],
    yetenekler: ["Stok", "Fiyat", "Sipariş"],
    not: "Gerçek akışta yetkilendirme, mağaza yöneticisinin uygulamaya Read veya Read/Write izni vermesiyle tamamlanır.",
    kaynak: "apidoc.ideasoft.dev, ideasoft.com.tr/yardim/api-kullanimi",
  },
  {
    key: "ticimax",
    ad: "Ticimax",
    tip: "E-Ticaret Altyapısı",
    aciklama: "Ticimax SOAP tabanlı web servisleri — mağaza alan adı ve üye koduyla bağlanır.",
    authAciklama: "SOAP/WSDL — Mağaza Alan Adı + Üye Kodu (API Şifresi)",
    alanlar: [
      { key: "magazaAlanAdi", label: "Mağaza Alan Adı", placeholder: "https://magazaniz.com" },
      { key: "uyeKodu", label: "Üye Kodu (API Şifresi)", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Kargo", "Fatura No Eşleme"],
    not: "Gerçek servis REST değil SOAP/WSDL tabanlıdır (SiparisServis.svc, UrunServis.svc); fatura numarası SetFaturaNo çağrısıyla siparişe işlenir.",
    kaynak: "static.ticimax.com/dokumanlar/webservis.pdf, SiparisServis.pdf",
  },
  {
    key: "shopify",
    ad: "Shopify",
    tip: "E-Ticaret Altyapısı",
    aciklama: "Shopify GraphQL Admin API'si — özel (custom) uygulama erişim jetonuyla bağlanır.",
    authAciklama: "Admin API Access Token — Shop Domain + Access Token",
    alanlar: [
      { key: "shopDomain", label: "Shop Domain", placeholder: "magazaniz.myshopify.com" },
      { key: "accessToken", label: "Admin API Access Token", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Webhook"],
    not: "Shopify'da Türkiye e-Fatura desteği yerleşik değildir — fatura eşlemesi bu panel üzerinden ayrıca yapılır.",
    kaynak: "shopify.dev/docs, shopify.dev/docs/api",
  },
  {
    key: "shopier",
    ad: "Shopier",
    tip: "Ödeme Sistemi",
    aciklama: "Shopier ödeme (checkout) entegrasyonu — API anahtarı/gizli anahtar çiftiyle bağlanır. Ürün/stok senkronizasyonu içermez, yalnızca ödeme tahsilatıdır.",
    authAciklama: "Statik API Key + API Secret",
    alanlar: [
      { key: "apiKey", label: "API Key" },
      { key: "apiSecret", label: "API Secret", type: "password" },
      { key: "donusUrl", label: "Dönüş / Callback URL", placeholder: "https://gelirler.net/odeme/donus" },
    ],
    yetenekler: ["Ödeme Tahsilatı", "Sipariş Tutarı"],
    not: "Shopier temelde bir ödeme butonu/checkout entegrasyonudur; OAuth akışı yoktur, sabit bir API anahtarı/gizli anahtar çifti kullanılır.",
    kaynak: "appstore.shopier.com/developer, github.com/shopier/api",
  },

  // -------------------------------------------------------------------------
  // Aşağıdaki 15 platform, kullanıcının paylaştığı pazaryeri/firma logo
  // ızgarasındaki (ekran görüntüleri) tanınabilir, gerçek e-ticaret satış
  // kanallarını kapsayacak şekilde eklendi. Işgaradaki bazı logolar (WHMCS,
  // adisyo, GanjiPara, ASÜTS, 101, sabeeapp, İKAMPUS, MyBasicCRM, DinamikCRM
  // vb.) bilinçli olarak eklenmedi çünkü bunlar bir "sipariş/pazaryeri satış
  // kanalı" değil, barındırma/faturalama, adisyon/POS veya CRM ürünleridir —
  // bu ekranın kapsamı (e-ticaret sipariş kaynağı) dışındadır.
  // -------------------------------------------------------------------------
  {
    key: "pttavm",
    ad: "PTTAVM",
    tip: "Pazaryeri",
    aciklama: "PTTAVM pazaryeri entegrasyonu — ürün, stok/fiyat, sipariş ve kargo (PTT Kargo öncelikli) senkronizasyonu.",
    authAciklama: "Kullanıcı Adı + Şifre + Satıcı (Mağaza) Kodu",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
      { key: "saticiKodu", label: "Satıcı (Mağaza) Kodu" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Kargo", "Fatura No Eşleme"],
    not: "PTTAVM'de sipariş ve kargo bilgileri XML tabanlı bir web servisiyle alınır; fatura numarası ayrıca siparişe işlenmelidir.",
    kaynak: "pttavm.com/SatciPaneli — kullanıcının paylaştığı PTTAVM entegrasyon dökümanı",
  },
  {
    key: "amazon",
    ad: "Amazon",
    tip: "Pazaryeri",
    aciklama: "Amazon Selling Partner API (SP-API) — satıcı hesabınızdaki bir uygulama üzerinden ürün, sipariş ve kargo verilerine erişir. (Eski MWS API'si kapatılmıştır, güncel ürün SP-API'dir.)",
    authAciklama: "SP-API — LWA OAuth2 (Refresh Token + Client ID/Secret); Satıcı Kimliği ve Marketplace ID her API çağrısında ayrıca gönderilir",
    alanlar: [
      { key: "saticiKimligi", label: "Satıcı Kimliği (Seller ID)" },
      { key: "refreshToken", label: "Refresh Token", type: "password" },
      { key: "clientId", label: "Client ID" },
      { key: "clientSecret", label: "Client Secret", type: "password" },
      { key: "marketplaceId", label: "Marketplace ID", placeholder: "A33AVAJ2PDY3EV (Amazon.com.tr)" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Kargo", "İade", "Webhook (SP-API Notifications)"],
    not: "SP-API'de her istek AWS SigV4 ile imzalanır ve erişim jetonu Refresh Token üzerinden kısa ömürlü olarak yenilenir.",
    kaynak: "developer-docs.amazon.com/sp-api/",
  },
  {
    key: "n11",
    ad: "N11",
    tip: "Pazaryeri",
    aciklama: "N11 pazaryeri REST API'si — mağaza panelinizdeki uygulama anahtarlarıyla ürün, stok/fiyat ve sipariş verilerine erişir.",
    authAciklama: "Uygulama Anahtarı (App Key) + Uygulama Şifresi (App Secret) — özel HTTP başlıklarıyla gönderilir",
    alanlar: [
      { key: "appKey", label: "Uygulama Anahtarı (App Key)" },
      { key: "appSecret", label: "Uygulama Şifresi (App Secret)", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Paket Bölme", "İade/İptal", "Kargo", "Fatura No Eşleme"],
    not: "N11'in klasik SOAP API'si, REST tabanlı güncel API'ye kademeli olarak taşınmaktadır; bu form güncel REST API'yi (appKey/appSecret) esas alır.",
    kaynak: "developer.n11.com/",
  },
  {
    key: "ciceksepeti",
    ad: "ÇiçekSepeti",
    tip: "Pazaryeri",
    aciklama: "ÇiçekSepeti pazaryeri entegrasyonu — çiçek/hediye ve genel ürün kategorilerinde sipariş ve kargo takibi.",
    authAciklama: "Api Key + Şube (Supplier) ID",
    alanlar: [
      { key: "apiKey", label: "Api Key", type: "password" },
      { key: "subeId", label: "Şube ID (Supplier ID)" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Kargo"],
    not: "ÇiçekSepeti'nde zamana duyarlı ürünler (çiçek, pasta vb.) için teslimat saat dilimi bilgisi siparişle birlikte gelir.",
    kaynak: "cicek-sepeti.com/satici-paneli",
  },
  {
    key: "pazarama",
    ad: "Pazarama",
    tip: "Pazaryeri",
    aciklama: "Pazarama pazaryeri entegrasyonu — Trendyol'a benzer bir kimlik doğrulama ve uç nokta yapısı kullanır.",
    authAciklama: "HTTP Basic Auth — Client Key + Client Secret",
    alanlar: [
      { key: "clientKey", label: "Client Key" },
      { key: "clientSecret", label: "Client Secret", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Kargo", "İade"],
    not: "Pazarama satıcı paneli, entegrasyon anahtarlarını Trendyol/Hepsiburada'ya benzer bir Basic Auth + anahtar çifti biçiminde sağlar.",
    kaynak: "pazarama.com/Satici",
  },
  {
    key: "idefix",
    ad: "İdefix",
    tip: "Pazaryeri",
    aciklama: "İdefix pazaryeri entegrasyonu — ağırlıklı olarak kitap/kırtasiye/hobi kategorilerinde satış yapan mağazalar için.",
    authAciklama: "API Key + API Secret Key (Base64 kodlanmış, X-API-KEY başlığı)",
    alanlar: [
      { key: "apiKey", label: "API Key" },
      { key: "apiSecretKey", label: "API Secret Key", type: "password" },
    ],
    yetenekler: ["Ürün/Kategori/Marka", "Stok/Fiyat Gönderimi", "Sipariş", "Kargo Durumu/Takip", "İade Onay/Red"],
    not: "İdefix, kitap/kırtasiye/hobi kategorilerinde uzmanlaşmış bir pazaryeridir; API Key/Secret satıcı panelinde bir kez üretilip e-posta ile gönderilir ve tekrar görüntülenemez.",
    kaynak: "developer.idefix.com/authorization",
  },
  {
    key: "etsy",
    ad: "Etsy",
    tip: "Pazaryeri",
    aciklama: "Etsy Open API v3 — el yapımı/tasarım ürünler için uluslararası (sınır ötesi) satış entegrasyonu.",
    authAciklama: "OAuth2 (PKCE) — Keystring (API Key) + Shop ID + Access Token",
    alanlar: [
      { key: "keystring", label: "Keystring (API Key)" },
      { key: "shopId", label: "Shop ID" },
      { key: "accessToken", label: "Access Token", type: "password" },
    ],
    yetenekler: ["Ürün", "Sipariş", "Uluslararası Kargo Takip"],
    not: "Etsy Open API v3, PKCE tabanlı OAuth2 akışı kullanır ve erişim jetonları kısa ömürlüdür; Türkiye e-Fatura desteği yerleşik değildir.",
    kaynak: "developers.etsy.com/documentation/",
  },
  {
    key: "aliexpress",
    ad: "AliExpress",
    tip: "Pazaryeri",
    aciklama: "AliExpress Open Platform — büyük ölçüde sınır ötesi (cross-border) satış için sipariş/kargo entegrasyonu.",
    authAciklama: "App Key + App Secret + Access Token",
    alanlar: [
      { key: "appKey", label: "App Key" },
      { key: "appSecret", label: "App Secret", type: "password" },
      { key: "accessToken", label: "Access Token", type: "password" },
    ],
    yetenekler: ["Ürün", "Sipariş", "Uluslararası Kargo"],
    not: "AliExpress Open Platform, Taobao Open Platform (TOP) altyapısını temel alan bir imza (HMAC/MD5) protokolü kullanır.",
    kaynak: "openservice.aliexpress.com/doc/api.htm",
  },
  {
    key: "temu",
    ad: "Temu",
    tip: "Pazaryeri",
    aciklama: "Temu Open API — hızlı büyüyen bir sınır ötesi pazaryeri; satıcı onaylı uygulama üzerinden sipariş erişimi.",
    authAciklama: "App Key + App Secret + Access Token",
    alanlar: [
      { key: "appKey", label: "App Key" },
      { key: "appSecret", label: "App Secret", type: "password" },
      { key: "accessToken", label: "Access Token", type: "password" },
    ],
    yetenekler: ["Ürün", "Sipariş", "Uluslararası Kargo"],
    not: "Temu Open API, satıcı onaylı bir uygulama üzerinden App Key/Secret ile erişim jetonu alır.",
    kaynak: "seller.temu.com, openapi.temu.com",
  },
  {
    key: "wix",
    ad: "Wix",
    tip: "E-Ticaret Altyapısı",
    aciklama: "Wix Stores REST API — Wix üzerinde kurulu mağazanızın API anahtarı ve Site ID'siyle bağlanır.",
    authAciklama: "API Key + Site ID",
    alanlar: [
      { key: "apiKey", label: "API Key", type: "password" },
      { key: "siteId", label: "Site ID" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Webhook"],
    not: "Wix'te Türkiye e-Fatura desteği yerleşik değildir; fatura eşlemesi bu panel üzerinden ayrıca yapılır.",
    kaynak: "dev.wix.com/api/rest/getting-started",
  },
  {
    key: "woocommerce",
    ad: "WooCommerce",
    tip: "E-Ticaret Altyapısı",
    aciklama: "WooCommerce (WordPress eklentisi) REST API — mağazanızın Consumer Key/Secret çiftiyle bağlanır.",
    authAciklama: "REST API — Consumer Key + Consumer Secret + Mağaza URL",
    alanlar: [
      { key: "magazaUrl", label: "Mağaza URL", placeholder: "https://magazaniz.com" },
      { key: "consumerKey", label: "Consumer Key" },
      { key: "consumerSecret", label: "Consumer Secret", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Webhook"],
    not: "WooCommerce bir WordPress eklentisi olduğundan API anahtarları mağaza sahibinin kendi WordPress panelinden (WooCommerce > Ayarlar > Gelişmiş > REST API) üretilir.",
    kaynak: "woocommerce.github.io/woocommerce-rest-api-docs/",
  },
  {
    key: "prestashop",
    ad: "PrestaShop",
    tip: "E-Ticaret Altyapısı",
    aciklama: "PrestaShop Webservice API — mağaza panelinden üretilen bir anahtar ile bağlanır.",
    authAciklama: "Webservice Key + Mağaza URL",
    alanlar: [
      { key: "magazaUrl", label: "Mağaza URL", placeholder: "https://magazaniz.com" },
      { key: "webserviceKey", label: "Webservice Key", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat (Kombinasyonlar)", "Sipariş", "İade (Order Returns)", "Kargo Firması"],
    not: "PrestaShop Webservice API'si HTTP Basic Auth kullanır (kullanıcı adı = Webservice Key, şifre alanı boş bırakılır); Webservice API'sinde yerleşik bir webhook mekanizması yoktur, anlık bildirimler için PrestaShop'un dahili \"Hooks\" modül sistemi gerekir.",
    kaynak: "devdocs.prestashop-project.org/9/webservice/",
  },
  {
    key: "opencart",
    ad: "OpenCart",
    tip: "E-Ticaret Altyapısı",
    aciklama: "OpenCart API — mağaza yöneticisinde tanımlanan bir API kullanıcısı üzerinden bağlanır.",
    authAciklama: "API Kullanıcı Adı + API Anahtarı + Mağaza URL",
    alanlar: [
      { key: "magazaUrl", label: "Mağaza URL", placeholder: "https://magazaniz.com" },
      { key: "apiKullaniciAdi", label: "API Kullanıcı Adı" },
      { key: "apiAnahtari", label: "API Anahtarı", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş"],
    not: "OpenCart API'sinde kullanıcı adı/anahtar önce api/login'e gönderilip bir oturum token'ı alınır, sonraki her istek bu token ile yapılır; ayrıca çağrı yapılacak IP adresi mağaza panelinde beyaz listeye eklenmelidir.",
    kaynak: "docs.opencart.com/admin-interface/system/users/api",
  },
  {
    key: "tsoft",
    ad: "T-Soft",
    tip: "E-Ticaret Altyapısı",
    aciklama: "T-Soft mağaza API'si — mağaza alan adı ve API kullanıcı bilgileriyle bağlanır.",
    authAciklama: "API Kullanıcı Adı + API Şifresi + Mağaza Alan Adı",
    alanlar: [
      { key: "magazaAlanAdi", label: "Mağaza Alan Adı", placeholder: "magazaniz.com" },
      { key: "apiKullaniciAdi", label: "API Kullanıcı Adı" },
      { key: "apiSifresi", label: "API Şifresi", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş", "Kargo"],
    not: "T-Soft SOAP/REST karma bir API sunar; API erişimi mağaza yönetim panelinden ayrıca etkinleştirilmelidir.",
    kaynak: "t-soft.com.tr — mağaza yönetim paneli API dökümantasyonu",
  },
  {
    key: "proticaret",
    ad: "ProTicaret",
    tip: "E-Ticaret Altyapısı",
    aciklama: "ProTicaret mağaza API'si — bayi panelinden talep üzerine açılan bir API anahtarıyla bağlanır.",
    authAciklama: "API Anahtarı + Mağaza Kodu",
    alanlar: [
      { key: "magazaKodu", label: "Mağaza Kodu" },
      { key: "apiAnahtari", label: "API Anahtarı", type: "password" },
    ],
    yetenekler: ["Ürün", "Stok/Fiyat", "Sipariş"],
    not: "ProTicaret API erişimi, bayi panelinden talep üzerine açılan bir API anahtarı ile sağlanır.",
    kaynak: "proticaret.com — bayi paneli API dökümantasyonu",
  },
];

export const ETICARET_PLATFORM_TIPI_RENGI: Record<EticaretPlatformTipi, string> = {
  Pazaryeri: "bg-[#EFF6FF] text-primary",
  "E-Ticaret Altyapısı": "bg-[#F5F3FF] text-[#7C3AED]",
  "Ödeme Sistemi": "bg-[#ECFDF5] text-[#059669]",
};
