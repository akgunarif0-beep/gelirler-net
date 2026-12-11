/**
 * Ayarlar > SMS Ayarları için MOCK (demo) SMS ağ geçidi (gateway) sağlayıcı
 * tanımları.
 *
 * Türkiye'de yaygın kullanılan SMS API sağlayıcılarından temsili bir küme
 * seçildi (Netgsm, İleti Merkezi, Verimor, Infobip, Mutlucell, Bulutfon,
 * Dakik SMS, JetSMS, Posta Güvercini, EdeSMS, Vatan SMS, Gold Mesaj) — her
 * birinin alan adları kendi genel/yayınlanan API dökümantasyonuna göre
 * gerçekçi biçimde belirlendi (bkz. `kaynak`). Ancak bu dosyadaki hiçbir kod
 * GERÇEK bir SMS göndermez — Ayarlar > SMS Ayarları ekranındaki "Bağlantıyı
 * Test Et" ve "Test SMS Gönder" tamamen simülasyondur.
 */

export interface SmsAlanTanimi {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "password";
}

export interface SmsSaglayiciTanimi {
  key: string;
  ad: string;
  aciklama: string;
  authAciklama: string;
  alanlar: SmsAlanTanimi[];
  yetenekler: string[];
  not: string;
  kaynak: string;
}

export const SMS_SAGLAYICILARI: SmsSaglayiciTanimi[] = [
  {
    key: "netgsm",
    ad: "Netgsm",
    aciklama: "Netgsm toplu SMS ve OTP/doğrulama API'si.",
    authAciklama: "API Kullanıcı Kodu + Şifre + Gönderici Başlığı (header)",
    alanlar: [
      { key: "kullaniciAdi", label: "API Kullanıcı Kodu (usercode)" },
      { key: "sifre", label: "Şifre", type: "password" },
      { key: "gondericiBasligi", label: "Gönderici Başlığı (msgheader)" },
    ],
    yetenekler: ["Toplu SMS", "OTP/Doğrulama", "Sesli Mesaj/Santral", "İYS Kaydı", "Rapor Sorgulama"],
    not: "API erişimi için panelde ayrıca bir \"API alt kullanıcısı\" oluşturulmalıdır — ana hesabın web paneli şifresiyle API isteği yapılamaz.",
    kaynak: "bilgibankasi.netgsm.com.tr/sms/toplu-sms/api-ile-sms",
  },
  {
    key: "iletimerkezi",
    ad: "İleti Merkezi",
    aciklama: "İleti Merkezi toplu SMS gönderim API'si.",
    authAciklama: "API Key + API Hash (kullanıcı adı/şifre değil)",
    alanlar: [
      { key: "apiKey", label: "API Key" },
      { key: "apiHash", label: "API Hash", type: "password" },
      { key: "gondericiAdi", label: "Gönderici Adı" },
    ],
    yetenekler: ["Toplu SMS", "Zamanlanmış Gönderim", "İptal", "Rapor Sorgulama", "OTP", "İYS Kaydı", "Webhook (Teslim Raporu)"],
    not: "İleti Merkezi kullanıcı adı/şifre ile değil, panelde Ayarlar > Güvenlik'ten üretilen ayrı bir API Key + API Hash çiftiyle çalışır; bu ayrıca aktif edilmelidir.",
    kaynak: "iletimerkezi.com/docs/api/send-sms",
  },
  {
    key: "verimor",
    ad: "Verimor",
    aciklama: "Verimor SMS API'si — toplu SMS ve iki yönlü mesajlaşma.",
    authAciklama: "Hesap Kullanıcı Adı (telefon no) + API Şifresi + Gönderen (Source Addr)",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı (Hesap Telefon No)" },
      { key: "sifre", label: "API Şifresi (panelden üretilir)", type: "password" },
      { key: "gonderenAdi", label: "Gönderen (Source Addr)" },
    ],
    yetenekler: ["Toplu SMS", "Zamanlanmış Gönderim", "İptal", "İki Yönlü Mesajlaşma", "Kara Liste", "İYS Kaydı", "Rapor Sorgulama"],
    not: "Kullanıcı adı giriş şifreniz değil panelden üretilen bir API şifresidir; ayrıca gönderim yapacak sunucunun IP adresi BTK gereği panelde whitelist'e eklenmelidir.",
    kaynak: "developer.verimor.com.tr/",
  },
  {
    key: "infobip",
    ad: "Infobip",
    aciklama: "Infobip küresel SMS/omnichannel mesajlaşma API'si.",
    authAciklama: "API Key (Authorization: App header) + hesaba özel Base URL",
    alanlar: [
      { key: "apiKey", label: "API Key", type: "password" },
      { key: "baseUrl", label: "Base URL (hesabınıza özel)", placeholder: "xxxxx.api.infobip.com" },
    ],
    yetenekler: ["Toplu SMS", "2FA/OTP (ayrı ürün)", "Uluslararası Gönderim", "Delivery Report", "Webhook"],
    not: "Base URL kullanıcının seçtiği bir değer değil, Infobip'in hesabınıza atadığı kişiselleştirilmiş bir alt alan adıdır; API Key isteklerde \"Authorization: App {key}\" başlığıyla gönderilir.",
    kaynak: "infobip.com/docs/api",
  },
  {
    key: "mutlucell",
    ad: "Mutlucell",
    aciklama: "Mutlucell toplu SMS gönderim API'si.",
    authAciklama: "Kullanıcı Adı + Şifre + Gönderici Başlığı (Originator)",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
      { key: "gondericiBasligi", label: "Gönderici Başlığı (Originator)" },
    ],
    yetenekler: ["Toplu SMS", "OTP", "Gelen SMS Sorgulama", "Gönderici Sorgulama"],
    not: "Mutlucell API'sinde istekler XML gövdeli olup kimlik bilgileri ka (kullanıcı adı), pwd (şifre) ve org (gönderici başlığı) parametreleriyle gönderilir; gönderici başlığı panelde önceden onaylanmış olmalıdır.",
    kaynak: "mutlucell.com.tr/toplusmsapi/",
  },
  {
    key: "bulutfon",
    ad: "Bulutfon",
    aciklama: "Bulutfon bulut santral (PBX) API'si — toplu SMS ürünü ayrı ve sınırlı erişimli (beta) bir üründür.",
    authAciklama: "E-posta + Şifre (veya panelden alınan Access Token)",
    alanlar: [
      { key: "eposta", label: "E-posta" },
      { key: "sifre", label: "Şifre / Access Token", type: "password" },
    ],
    yetenekler: ["Sesli Arama/Santral Entegrasyonu", "Toplu SMS (beta, sınırlı erişim)", "Rapor Sorgulama"],
    not: "api.bulutfon.com/docs esasen bulut santral (PBX) API'sidir; toplu/OTP SMS ürünü ayrı ve genel kullanıma açık olmayan (beta) bir üründür — gerçek kullanım için Bulutfon ile ayrıca görüşülmesi gerekir.",
    kaynak: "api.bulutfon.com/docs",
  },
  {
    key: "dakik-sms",
    ad: "Dakik SMS",
    aciklama: "Dakik SMS toplu gönderim API'si.",
    authAciklama: "Kullanıcı Adı + Şifre + Gönderici Başlığı",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
      { key: "gondericiBasligi", label: "Gönderici Başlığı" },
    ],
    yetenekler: ["Toplu SMS", "Rapor Sorgulama"],
    not: "Dakik SMS'te gönderici başlığı onayı, ilk kullanımdan önce tamamlanmalıdır.",
    kaynak: "dakiksms.com",
  },
  {
    key: "jetsms",
    ad: "JetSMS",
    aciklama: "JetSMS toplu SMS gönderim API'si.",
    authAciklama: "Kullanıcı Adı + Şifre + Gönderici Başlığı",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
      { key: "gondericiBasligi", label: "Gönderici Başlığı" },
    ],
    yetenekler: ["Toplu SMS", "Rapor Sorgulama"],
    not: "JetSMS API'sinde gönderim limiti, hesap paketinize göre değişir.",
    kaynak: "jetsms.com.tr",
  },
  {
    key: "posta-guvercini",
    ad: "Posta Güvercini",
    aciklama: "Posta Güvercini toplu SMS gönderim API'si.",
    authAciklama: "Kullanıcı Adı + Şifre + Gönderici Başlığı",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
      { key: "gondericiBasligi", label: "Gönderici Başlığı" },
    ],
    yetenekler: ["Toplu SMS", "Rapor Sorgulama"],
    not: "Gönderici başlığı BTK düzenlemeleri gereği önceden onaylanmış olmalıdır.",
    kaynak: "postaguvercini.com",
  },
  {
    key: "edesms",
    ad: "EdeSMS",
    aciklama: "EdeSMS toplu SMS gönderim API'si.",
    authAciklama: "Kullanıcı Adı + Şifre + Gönderici Başlığı",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
      { key: "gondericiBasligi", label: "Gönderici Başlığı" },
    ],
    yetenekler: ["Toplu SMS", "Gelen SMS", "Rehber/Kişi Yönetimi", "Kredi Sorgulama", "Rapor Sorgulama"],
    not: "EdeSMS XML tabanlı bir POST protokolü kullanır; gönderici başlığı önceden onaylanmış olmalıdır.",
    kaynak: "edesms.com/Dokuman/Giris",
  },
  {
    key: "vatan-sms",
    ad: "Vatan SMS",
    aciklama: "Vatan SMS toplu gönderim API'si.",
    authAciklama: "Müşteri No (kno) + Kullanıcı Adı + Şifre + Gönderici Başlığı",
    alanlar: [
      { key: "musteriNo", label: "Müşteri No (kno)" },
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
      { key: "gondericiBasligi", label: "Gönderici Başlığı" },
    ],
    yetenekler: ["Toplu SMS", "Kişiselleştirilmiş SMS (N:N)", "OTP", "Zamanlanmış Gönderim", "Rapor Sorgulama", "Webhook (Report URL)"],
    not: "Vatan SMS'te ayrı bir API anahtarı üretilmez; istekler kno (panelde görünen müşteri no), kullanıcı adı ve şifre üçlüsüyle doğrulanır.",
    kaynak: "vatansms.com/toplu-sms/sms-api/",
  },
  {
    key: "gold-mesaj",
    ad: "Gold Mesaj",
    aciklama: "Gold Mesaj toplu SMS gönderim API'si.",
    authAciklama: "Kullanıcı Adı/E-posta + Şifre (giriş sonrası alınan Token ile istek)",
    alanlar: [
      { key: "kullaniciAdi", label: "Kullanıcı Adı / E-posta" },
      { key: "sifre", label: "Şifre", type: "password" },
      { key: "gondericiBasligi", label: "Gönderici (Alfanumerik)" },
    ],
    yetenekler: ["Tekli/Toplu SMS", "Mesaj ID Bazlı Rapor", "Kredi Sorgulama", "Alfanumerik Gönderici"],
    not: "Gold Mesaj kullanıcı adı/şifre ile giriş yapıp dönen bir Token'ı sonraki JSON REST isteklerinde kullanan bir akışa sahiptir; kimlik bilgileri her istekte tekrar gönderilmez.",
    kaynak: "github.com/alirizaoztetik/ci-goldsms",
  },
];
