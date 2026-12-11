/**
 * SMMM ofisinin resmi kurum sistemleriyle (SGK, GİB, özel entegratör,
 * UETS/e-Tebligat, e-Defter saklama) bağlantısı için MOCK (demo) tanımlar.
 *
 * Alan adları ve kimlik doğrulama yöntemleri, ilgili kurumların kendi genel/
 * yayınlanan kullanım kılavuzları incelenerek gerçekçi biçimde belirlendi
 * (bkz. her tanımın `kaynak` alanı):
 *   - SGK e-Bildirge V2: e.sgk.gov.tr, uyg.sgk.gov.tr/EBildirgeV2 — işyeri
 *     sicil no + kullanıcı kodu + işyeri şifresi ile girilir.
 *   - GİB e-Beyanname (Dijital Vergi Dairesi): dijital.gib.gov.tr — klasik
 *     3'lü şifre sistemi (Kullanıcı Kodu + Parola + Şifre) veya e-Devlet.
 *   - UETS (e-Tebligat, PTT): ptt.gov.tr/posta-e-tebligat,
 *     pttbasvuru.etebligat.gov.tr — VKN/TCKN + e-Tebligat şifresi veya KEP
 *     hesabıyla bağlanılır.
 *   - e-Defter saklama: edefter.gov.tr, turmob.org.tr/e-donusum/
 *     e-defter-saklama-uygulamasi — GİB onaylı bir saklayıcı firma hesabı
 *     (kullanıcı kodu/şifre) ve mali mühür gerektirir.
 *
 * Ancak bu dosyadaki hiçbir kod GERÇEK bir ağ çağrısı yapmaz — Ayarlar >
 * Entegrasyon Ayarları ekranındaki "Bağlantıyı Test Et" tamamen simülasyondur.
 * Gerçek kurum hesaplarınız (e-imza/mali mühür dahil) hazır olduğunda, ilgili
 * kurum için burada tanımlanan alanlarla eşleşen gerçek bir sunucu tarafı
 * entegrasyon bu katmanın yerine geçebilir.
 */

export interface OfisAlanTanimi {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "password" | "select";
  options?: string[];
  /** true ise "Bağlantıyı Test Et" bu alanın boş olmasına izin verir. */
  opsiyonel?: boolean;
}

export interface OfisEntegrasyonTanimi {
  key: string;
  ad: string;
  kisaAd: string;
  aciklama: string;
  /** Kimlik doğrulama yöntemi — bağlantı formunda kısa açıklama olarak gösterilir. */
  authAciklama: string;
  alanlar: OfisAlanTanimi[];
  /** Bu kurumun gerçek sisteminin sunduğu, ofis için anlamlı yetenekler (rozet olarak gösterilir). */
  yetenekler: string[];
  /** Kaynak dökümantasyona dayanan, forma dair önemli bir not/uyarı. */
  not: string;
  kaynak: string;
}

export const OFIS_ENTEGRASYONLARI: OfisEntegrasyonTanimi[] = [
  {
    key: "sgk-e-bildirge",
    ad: "SGK e-Bildirge",
    kisaAd: "SGK",
    aciklama:
      "Sosyal Güvenlik Kurumu'nun aylık prim ve hizmet belgesi bildirim sistemi (e-Bildirge V2) — işyeri sicil numaranızla bağlanılır.",
    authAciklama: "İşyeri Sicil No + Kullanıcı Kodu + İşyeri Şifresi (e-Bildirge V2 sistemi).",
    alanlar: [
      { key: "isyeriSicilNo", label: "İşyeri Sicil No", placeholder: "Örn. 1234567.890.1234567" },
      { key: "kullaniciKodu", label: "Kullanıcı Kodu" },
      { key: "isyeriSifresi", label: "İşyeri Şifresi", type: "password" },
    ],
    yetenekler: [
      "Aylık Prim Hizmet Belgesi",
      "İşe Giriş/Çıkış Bildirimi",
      "Teşvik Sorgulama",
      "e-Vizite İş Göremezlik Sorgulama",
      "Mahsuplaştırma (Prim Borcu Offseti)",
    ],
    not: "Gerçek sistemde işyeri şifresi SGK tarafından posta yoluyla veya e-Devlet üzerinden zarf içinde teslim edilir ve düzenli aralıklarla yenilenmesi istenir. e-Vizite sorgulama ve istirahat raporuna bağlı prim borcu mahsuplaştırması, SGK API'lerini kullanan özel entegratörler (örn. Filika) üzerinden de otomatikleştirilebilir.",
    kaynak: "e.sgk.gov.tr · uyg.sgk.gov.tr/EBildirgeV2 · filika.co (SGK API entegrasyon örneği)",
  },
  {
    key: "gib-e-beyanname",
    ad: "GİB e-Beyanname",
    kisaAd: "GİB",
    aciklama:
      "Gelir İdaresi Başkanlığı'nın Dijital Vergi Dairesi üzerinden beyanname gönderim ve tahakkuk sorgulama sistemi.",
    authAciklama: "Dijital Vergi Dairesi'nin klasik 3'lü şifre sistemi: Kullanıcı Kodu + Parola + Şifre.",
    alanlar: [
      { key: "kullaniciKodu", label: "Kullanıcı Kodu" },
      { key: "parola", label: "Parola", type: "password" },
      { key: "sifre", label: "Şifre", type: "password" },
    ],
    yetenekler: ["KDV/Muhtasar Beyanname Gönderimi", "Beyanname Onay Durumu", "Tahakkuk Fişi Sorgulama"],
    not: "Alternatif olarak e-Devlet kimlik doğrulaması ile de girilebilir; bu ekran özel entegratör/ofis yazılımlarının kullandığı klasik 3'lü şifre akışını modeller. Daha güncel bir yöntem olan ebeyan.gib.gov.tr entegratör API'sinde ise kimlik doğrulama, ana kullanıcının oluşturduğu ve yalnızca bir kez gösterilen bir Bearer API anahtarı/token ile birlikte IP beyaz listesi gerektirir (Pre-Prod/Pilot/Prod ortamları ayrı anahtarlara sahiptir).",
    kaynak: "dijital.gib.gov.tr · ebeyan.gib.gov.tr/entegrator/docs (Bearer token + IP beyaz listesi modeli)",
  },
  {
    key: "e-fatura-entegrator",
    ad: "e-Fatura / e-Arşiv Entegratörü",
    kisaAd: "e-Fatura",
    aciklama:
      "Ofis genelinde varsayılan olarak kullanılacak özel entegratör hesabı — toplu e-Fatura/e-Arşiv gönderimi ve durum sorgulama için.",
    authAciklama:
      "Entegratör seçimi + Kullanıcı Adı/API Anahtarı — gerçek kimlik doğrulama şekli entegratöre göre değişir (IP-VKN beyaz listesi, kullanıcı adı/şifre → Bearer token, ApiKey+şifreli kullanıcı adı/şifre, ya da T.C. Kimlik No/şifre).",
    alanlar: [
      {
        key: "entegrator",
        label: "Entegratör",
        type: "select",
        options: [
          "İsnet",
          "Uyumsoft",
          "Foriba",
          "Mikro",
          "Park Entegrasyon",
          "Hızlı Teknoloji (e-Connect)",
          "Luca",
          "izibiz",
        ],
      },
      { key: "kullaniciAdi", label: "Kullanıcı Adı / API Anahtarı", type: "password" },
      {
        key: "ikinciKimlikAlani",
        label: "Ek Kimlik Bilgisi (opsiyonel — örn. ApiKey / T.C. Kimlik No, sağlayıcıya göre)",
        opsiyonel: true,
      },
    ],
    yetenekler: ["Toplu e-Fatura Gönderimi", "e-Arşiv Raporlama", "Fatura Durum Sorgulama"],
    not: "Bu bağlantı ofis genelinde varsayılan olarak kullanılır; bir mükellef için farklı bir entegratör gerekiyorsa Mükellef Portalı'ndaki ilgili mükellefin Ayarlar > E-Fatura Entegratör Ayarları sayfasından (sağlayıcıya göre tam alan seti ile) ayrıca seçilebilir. Park Entegrasyon REST API'si kullanıcı adı/şifre ile 8 saat geçerli bir Bearer accessToken döner; Hızlı Teknoloji e-Connect bir ApiKey ile şifrelenmiş kullanıcı bilgisi ister; Luca'nın TÜRMOB üyelerine özel e-Fatura API'si T.C. Kimlik No/şifre ile giriş yapar.",
    kaynak:
      "İsNet SaveDocument API modeli (bkz. src/lib/isnet-efatura-servisi.ts) · devdocument.parkentegrasyon.com.tr · econnecttest.hizliteknoloji.com.tr · einvoiceapiturmob.luca.com.tr",
  },
  {
    key: "e-tebligat-ptt-gib",
    ad: "e-Tebligat (PTT/GİB)",
    kisaAd: "e-Tebligat",
    aciklama:
      "UETS (Ulusal Elektronik Tebligat Sistemi) — vergi dairesi, SGK ve diğer kurumlardan gelen resmi tebligatların elektronik ortamda alınması.",
    authAciklama: "Vergi Kimlik No/TCKN + e-Tebligat Şifresi; isteğe bağlı olarak bir KEP hesabı da eşlenebilir.",
    alanlar: [
      { key: "vknTckn", label: "Vergi Kimlik No / TCKN" },
      { key: "eTebligatSifresi", label: "e-Tebligat Şifresi", type: "password" },
      { key: "kepAdresi", label: "KEP Adresi (opsiyonel)", placeholder: "ornek@hs01.kep.tr", opsiyonel: true },
    ],
    yetenekler: ["Tebligat Alma Bildirimi", "Okundu/Okunmadı Takibi", "Toplu Tebligat Sorgulama"],
    not: "Tüzel kişiler için UETS başvurusu zorunludur; tebligat, sisteme düştüğü tarihten itibaren 5 gün içinde okunmasa dahi tebliğ edilmiş sayılır.",
    kaynak: "ptt.gov.tr/posta-e-tebligat · pttbasvuru.etebligat.gov.tr",
  },
  {
    key: "e-defter",
    ad: "e-Defter",
    kisaAd: "e-Defter",
    aciklama:
      "GİB onaylı bir saklayıcı firma üzerinden yevmiye defteri/defter-i kebir berat dosyalarının oluşturulması, imzalanması ve GİB'e yüklenmesi.",
    authAciklama: "Saklayıcı firma seçimi + Kullanıcı Kodu/Şifre (berat dosyaları mali mühür ile onaylanır).",
    alanlar: [
      { key: "saklayiciFirma", label: "Saklayıcı Firma", type: "select", options: ["Logo", "Mikro", "Luca", "Nes Bilişim", "izibiz"] },
      { key: "kullaniciKodu", label: "Kullanıcı Kodu" },
      { key: "sifre", label: "Şifre", type: "password" },
    ],
    yetenekler: ["Defter Beratı Oluşturma", "GİB'e Yükleme Takibi", "10 Yıllık Saklama Süresi Takibi"],
    not: "Gerçek akışta berat dosyaları önce mali mühür/e-imza ile imzalanıp GİB'e yüklenir, ardından GİB onaylı bir saklayıcıda elektronik ortamda saklanır — bu ekran yalnızca bağlantı adımını simüle eder.",
    kaynak: "edefter.gov.tr · turmob.org.tr/e-donusum/e-defter-saklama-uygulamasi",
  },
  {
    key: "turmob-e-birlik",
    ad: "TÜRMOB e-Birlik (Alıcı Sorgulama)",
    kisaAd: "e-Birlik",
    aciklama:
      "TÜRMOB'un e-Birlik sistemi üzerinden alınan bir 'Mensup Key' ile, fatura ekranında alıcı VKN/TCKN'sinin otomatik sorgulanıp firma/unvan bilgisinin doldurulmasını sağlar (Hızlı Portal entegrasyonu modeli).",
    authAciklama: "e-Birlik'e giriş yapılıp üretilen Mensup Key'in tek bir entegrasyon parametresi olarak girilmesiyle çalışır.",
    alanlar: [{ key: "mensupKey", label: "Mensup Key", placeholder: "e-Birlik üzerinden üretilen anahtar" }],
    yetenekler: ["Alıcı VKN/TCKN Otomatik Doldurma", "Mükellef Unvan Sorgulama"],
    not: "Gerçek akışta muhasebeci önce e-Birlik'e giriş yapar, bir Mensup Key üretir ve bunu fatura/muhasebe yazılımına entegrasyon parametresi olarak kaydeder; fatura ekranındaki 'Müşteri Sorgula' aksiyonu bu anahtarla alıcı bilgilerini otomatik doldurur. Bu ekran yalnızca anahtarın kaydedilmesini simüle eder, e-Birlik'e gerçek bir sorgu göndermez.",
    kaynak: "portal.hizliteknoloji.com.tr (TÜRMOB e-Birlik / Hızlı Portal entegrasyonu)",
  },
  {
    key: "ibys-csgb",
    ad: "İBYS (İş Sağlığı ve Güvenliği)",
    kisaAd: "İBYS",
    aciklama:
      "Çalışma ve Sosyal Güvenlik Bakanlığı'nın İş Sağlığı ve Güvenliği Bilgi Yönetim Sistemi — OSGB/İSG uzmanı tarafından girilen periyodik muayene ve risk değerlendirmesi verilerinin görüntülenmesi.",
    authAciklama: "OSGB/Firma Kodu + Kullanıcı Adı + Şifre (genellikle OSGB'nin kullandığı İSG yazılımı üzerinden).",
    alanlar: [
      { key: "osgbFirmaKodu", label: "OSGB / Firma Kodu" },
      { key: "kullaniciAdi", label: "Kullanıcı Adı" },
      { key: "sifre", label: "Şifre", type: "password" },
    ],
    yetenekler: ["Periyodik Muayene Takibi", "Risk Değerlendirmesi Görüntüleme"],
    not: "İBYS'ye veri girişi genellikle işverenin kendisi tarafından değil, sözleşmeli OSGB'nin (Ortak Sağlık ve Güvenlik Birimi) veya bağımsız İSG uzmanının kullandığı sertifikalı yazılım üzerinden yapılır — bu entegrasyon ofise yalnızca görüntüleme amaçlı eklenmiştir, gerçek veri girişi sorumluluğu OSGB'dedir.",
    kaynak: "ibys.csgb.gov.tr/webservis",
  },
];
