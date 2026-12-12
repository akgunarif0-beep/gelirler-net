// Mock data for gelirler.net — Phase 1 (kodlama aşaması).
// Gerçek veriler Supabase tabloları ve SGK/GİB entegrasyonları bağlandığında
// bu dosyanın yerini alacak. Bkz. README.md "Sonraki adımlar".

export const kurucuKpis = [
  { label: "Toplam Kullanıcı", value: "2.184", delta: "+12.4%", tone: "up" as const },
  { label: "Aktif Lisanslar", value: "1.940", delta: "+6.1%", tone: "up" as const },
  { label: "Aylık Yinelenen Gelir", value: "₺486.200", delta: "+9.8%", tone: "up" as const },
  { label: "Bu Ay Yeni Kayıt", value: "156", delta: "+18.2%", tone: "up" as const },
];

export const kurucuQuickAccess = [
  { label: "Kullanıcılar", href: "/kurucu/kullanicilar", stat: "2.184 kullanıcı" },
  { label: "Lisanslar", href: "/kurucu/lisanslar", stat: "1.940 aktif lisans" },
  { label: "Abonelik & Faturalama", href: "/kurucu/abonelik-faturalama", stat: "₺486.200 MRR" },
  { label: "SMMM/YMM Ağı", href: "/kurucu/smmm-ymm-agi", stat: "2 onay bekliyor", tone: "warning" as const },
  { label: "Sektörler", href: "/kurucu/sektorler", stat: "4 sektörel panel" },
  { label: "Destek Talepleri", href: "/kurucu/destek", stat: "5 açık talep", tone: "destructive" as const },
  { label: "Raporlar", href: "/kurucu/raporlar", stat: "Aylık & yıllık raporlar" },
  { label: "Ayarlar", href: "/kurucu/ayarlar", stat: "Roller, izin ve loglar" },
];

export const userTypeDistribution = [
  { label: "SMMM", value: 1240, color: "#1E40AF" },
  { label: "YMM", value: 186, color: "#3B82F6" },
  { label: "Mükellef", value: 612, color: "#059669" },
  { label: "Sektörel", value: 146, color: "#B45309" },
];

export const licenseSales = [
  { label: "Ocak", value: 118 },
  { label: "Şubat", value: 132 },
  { label: "Mart", value: 145 },
  { label: "Nisan", value: 129 },
  { label: "Mayıs", value: 158 },
  { label: "Haziran", value: 171 },
];

export const recentSignups = [
  { name: "Elif Kaya", email: "elif.kaya@ornekofis.com", type: "SMMM", date: "2026-09-18", status: "Aktif" },
  { name: "Burak Şahin", email: "burak.sahin@ymmdanismanlik.com", type: "YMM", date: "2026-09-17", status: "Aktif" },
  { name: "Deniz Yıldırım", email: "deniz@yildirimtekstil.com", type: "Mükellef", date: "2026-09-17", status: "Onay Bekliyor" },
  { name: "Ayşe Demir", email: "ayse.demir@demirkuyumculuk.com", type: "Sektörel", date: "2026-09-16", status: "Aktif" },
  { name: "Mehmet Aydın", email: "mehmet@aydinsmmm.com", type: "SMMM", date: "2026-09-15", status: "Aktif" },
];

export const pendingApprovals = [
  { name: "Cem Yalçın", role: "SMMM", office: "Yalçın Mali Müşavirlik", submitted: "2026-09-19" },
  { name: "Seda Arslan", role: "YMM", office: "Arslan YMM Danışmanlık", submitted: "2026-09-18" },
];

export const planDistribution = [
  { label: "Başlangıç", value: 42, color: "#94A3B8" },
  { label: "Profesyonel", value: 38, color: "#3B82F6" },
  { label: "Kurumsal", value: 20, color: "#1E40AF" },
];

export const systemStatus = [
  { label: "API Çalışma Süresi", value: "%99.98" },
  { label: "Ortalama Yanıt Süresi", value: "142 ms" },
  { label: "Son Yedekleme", value: "Bugün 03:00" },
];

export const posProviders = ["iyzico", "PayTR", "Param POS", "Sipay", "Halkbank"] as const;

/** Halkbank Sanal POS'un gerçek 3D ödeme modeli seçenekleri — bkz. Halkbank
 * sanal pos panelindeki "Yönetim > 3D Ayarları" ekranı. */
export const HALKBANK_ODEME_MODELLERI = ["3D Full", "3D Pay", "3D Host"] as const;

export const billingSettingsInitial = {
  pos: {
    connected: true,
    provider: "iyzico" as (typeof posProviders)[number],
    merchantId: "GLR-994213",
    apiKey: "iyz_test_8f2a1c9d4b7e",
    // Halkbank Sanal POS seçildiğinde kullanılan alanlar (bkz.
    // sanalpos.halkbank.com.tr panelindeki "Yönetim" menüsü) — diğer
    // sağlayıcılarda boş kalır.
    odemeModeli: "" as (typeof HALKBANK_ODEME_MODELLERI)[number] | "",
    terminalNo: "",
    apiKullaniciAdi: "",
    apiSifresi: "",
    guvenlikAnahtari: "",
    taksitSayisi: 1,
  },
  apiAccessKey: "gn_test_sk_4d81b2f6a9c03e17",
  notifyEmail: true,
  notifySms: true,
};

export const eFaturaTopUpOptions = [1000, 2500, 5000];
export const smsTopUpOptions = [500, 1000, 2500];

// Firma (ofis) bazlı e-Fatura ve SMS kontör bakiyeleri — kurucu paneli, kontör
// yüklemesini her zaman önce bir firma seçilerek yapar.
export const firmaKontorleriInitial = [
  {
    office: "Aydın SMMM",
    eFaturaKalan: 2130,
    eFaturaToplam: 3000,
    eFaturaYenilemeTarihi: "2026-10-01",
    autoRenewEFatura: true,
    smsKalan: 640,
    smsToplam: 1000,
    smsYenilemeTarihi: "2026-10-01",
    autoRenewSms: false,
  },
  {
    office: "Kaya Mali Müşavirlik",
    eFaturaKalan: 4200,
    eFaturaToplam: 5000,
    eFaturaYenilemeTarihi: "2026-10-05",
    autoRenewEFatura: true,
    smsKalan: 1850,
    smsToplam: 2500,
    smsYenilemeTarihi: "2026-10-05",
    autoRenewSms: true,
  },
  {
    office: "YMM Danışmanlık",
    eFaturaKalan: 380,
    eFaturaToplam: 2000,
    eFaturaYenilemeTarihi: "2026-09-28",
    autoRenewEFatura: false,
    smsKalan: 90,
    smsToplam: 1000,
    smsYenilemeTarihi: "2026-09-28",
    autoRenewSms: false,
  },
  {
    office: "Yıldırım Tekstil A.Ş.",
    eFaturaKalan: 910,
    eFaturaToplam: 1500,
    eFaturaYenilemeTarihi: "2026-10-10",
    autoRenewEFatura: false,
    smsKalan: 420,
    smsToplam: 500,
    smsYenilemeTarihi: "2026-10-10",
    autoRenewSms: false,
  },
  {
    office: "Er & Ortakları",
    eFaturaKalan: 60,
    eFaturaToplam: 500,
    eFaturaYenilemeTarihi: "2026-09-25",
    autoRenewEFatura: false,
    smsKalan: 15,
    smsToplam: 200,
    smsYenilemeTarihi: "2026-09-25",
    autoRenewSms: false,
  },
];

export const kurucuUsers = {
  "smmm-hesaplari": [
    { name: "Mehmet Aydın", office: "Aydın SMMM", email: "mehmet@aydinsmmm.com", plan: "Profesyonel", status: "Aktif" },
    { name: "Elif Kaya", office: "Kaya Mali Müşavirlik", email: "elif.kaya@ornekofis.com", plan: "Kurumsal", status: "Aktif" },
    { name: "Hakan Er", office: "Er & Ortakları", email: "hakan@erortaklari.com", plan: "Başlangıç", status: "Pasif" },
    { name: "Cem Yalçın", office: "Yalçın Mali Müşavirlik", email: "cem@yalcinmm.com", plan: "Profesyonel", status: "Onay Bekliyor" },
  ],
  "ymm-hesaplari": [
    { name: "Burak Şahin", office: "YMM Danışmanlık", email: "burak.sahin@ymmdanismanlik.com", plan: "Kurumsal", status: "Aktif" },
    { name: "Seda Arslan", office: "Arslan YMM Danışmanlık", email: "seda@arslanymm.com", plan: "Profesyonel", status: "Onay Bekliyor" },
  ],
  "mukellef-hesaplari": [
    { name: "Deniz Yıldırım", office: "Yıldırım Tekstil A.Ş.", email: "deniz@yildirimtekstil.com", plan: "Profesyonel", status: "Onay Bekliyor" },
    { name: "Onur Kılıç", office: "Kılıç İnşaat Ltd. Şti.", email: "onur@kilicinsaat.com", plan: "Başlangıç", status: "Aktif" },
    { name: "Zeynep Polat", office: "Polat Gıda San. Tic.", email: "zeynep@polatgida.com", plan: "Kurumsal", status: "Aktif" },
  ],
  "sektorel-hesaplar": [
    { name: "Ayşe Demir", office: "Demir Kuyumculuk", email: "ayse.demir@demirkuyumculuk.com", plan: "Profesyonel", status: "Aktif" },
    { name: "Serkan Öz", office: "Öz Döviz", email: "serkan@ozdoviz.com", plan: "Başlangıç", status: "Aktif" },
  ],
};

export const activeLicenses = [
  { office: "Aydın SMMM", plan: "Profesyonel", seats: 6, renewal: "2027-01-14", status: "Aktif" },
  { office: "Kaya Mali Müşavirlik", plan: "Kurumsal", seats: 18, renewal: "2026-12-02", status: "Aktif" },
  { office: "YMM Danışmanlık", plan: "Kurumsal", seats: 9, renewal: "2026-11-27", status: "Aktif" },
  { office: "Yıldırım Tekstil A.Ş.", plan: "Profesyonel", seats: 3, renewal: "2026-10-05", status: "Yenileme Yaklaşıyor" },
  { office: "Er & Ortakları", plan: "Başlangıç", seats: 2, renewal: "2026-09-30", status: "Süresi Doldu" },
];

/** Plan başına kullanıcı aralığı/özellik açıklaması — yalnızca betimsel metin,
 * fiyat İÇERMEZ. Fiyat artık her zaman canlı plan_pricing verisinden (bkz.
 * src/lib/plan-pricing-store.ts) gelir; bkz. buildLicenseDefinitions. */
const PLAN_SEATS_FEATURES: Record<string, { seats: string; features: string }> = {
  Başlangıç: { seats: "1-3 kullanıcı", features: "Temel modüller, e-posta destek" },
  Profesyonel: { seats: "4-10 kullanıcı", features: "Tüm modüller, öncelikli destek" },
  Kurumsal: { seats: "10+ kullanıcı", features: "Tüm modüller, özel entegrasyon, SLA" },
};

export interface LicenseDefinition {
  plan: string;
  /** Görüntüleme için biçimlendirilmiş metin (ör. "₺750 / ay" veya "Özel fiyatlandırma"). */
  price: string;
  /** Ham aylık sayısal tutar — ödeme/tahsilat kaydı için (custom planlarda 0). */
  monthly: number;
  /** Yıllık ödemede uygulanan indirimli aylık eşdeğer tutar (custom planlarda 0) —
   * bkz. /lisans-satin-al sayfasındaki Aylık/Yıllık seçimi. */
  yearlyMonthly: number;
  seats: string;
  features: string;
}

/** /lisans-satin-al ve Kurucu > Lisanslar > Lisans Tanımları sekmelerinin
 * ikisi de bunu kullanır — böylece Kurucu panelinden güncellenen fiyat her
 * ikisinde de her zaman aynı anda ve doğru görünür (bkz. plan-pricing-store.ts). */
export function buildLicenseDefinitions(planPricing: PlanPricing[]): LicenseDefinition[] {
  return planPricing.map((p) => ({
    plan: p.plan,
    price: p.custom ? "Özel fiyatlandırma" : `₺${p.monthly.toLocaleString("tr-TR")} / ay`,
    monthly: p.custom ? 0 : p.monthly,
    yearlyMonthly: p.custom ? 0 : p.yearlyMonthly,
    seats: PLAN_SEATS_FEATURES[p.plan]?.seats ?? "—",
    features: PLAN_SEATS_FEATURES[p.plan]?.features ?? "—",
  }));
}

/** Halka açık /, /fiyatlandirma ve /odeme sayfaları ile Kurucu > Abonelik &
 * Faturalama > Planlar sekmesindeki fiyat yönetimi formu için paylaşılan
 * başlangıç (varsayılan/fallback) değerleri. "Kurumsal" planın custom:true
 * olması, sayısal bir fiyatı olmadığını ("Özel Fiyatlandırma" / "Bize Ulaşın")
 * ifade eder.
 * NOT: Gerçek (çalışma zamanındaki) fiyatlar artık src/lib/plan-pricing-store.ts
 * aracılığıyla src/data/plan-pricing.json dosyasında tutulur — Kurucu
 * panelinden yapılan bir güncelleme bu dosyaya yazılır ve halka açık
 * sayfalar her istekte buradan okuduğu için değişiklik anında (sayfa
 * yenilendiğinde) her yerde görünür. Buradaki planPricingInitial sadece o
 * dosya henüz yoksa veya okunamazsa kullanılan ilk/varsayılan değerlerdir.
 */
export interface PlanPricing {
  plan: string;
  monthly: number;
  yearlyMonthly: number;
  custom?: boolean;
}

export const planPricingInitial: PlanPricing[] = [
  { plan: "Başlangıç", monthly: 1490, yearlyMonthly: 1192 },
  { plan: "Profesyonel", monthly: 3290, yearlyMonthly: 2632 },
  { plan: "Kurumsal", monthly: 0, yearlyMonthly: 0, custom: true },
];

export const invoices = [
  { id: "FTR-2026-0912", office: "Kaya Mali Müşavirlik", amount: "₺3.290", date: "2026-09-01", status: "Ödendi" },
  { id: "FTR-2026-0913", office: "Aydın SMMM", amount: "₺3.290", date: "2026-09-01", status: "Ödendi" },
  { id: "FTR-2026-0914", office: "Er & Ortakları", amount: "₺1.490", date: "2026-09-01", status: "Gecikti" },
  { id: "FTR-2026-0915", office: "YMM Danışmanlık", amount: "₺11.400", date: "2026-09-03", status: "Ödendi" },
  // Henüz e-Fatura olarak kesilmemiş (Taslak) bir Ekim yenileme faturası —
  // Kurucu > Abonelik & Faturalama > Faturalar ekranındaki "Fatura Kes"
  // (İsNet e-Fatura) akışını göstermek için.
  { id: "FTR-2026-1012", office: "Kaya Mali Müşavirlik", amount: "₺3.290", date: "2026-10-01", status: "Taslak" },
];

export const payments = [
  { id: "ODM-88213", office: "Kaya Mali Müşavirlik", amount: "₺3.290", method: "Kredi Kartı", date: "2026-09-01" },
  { id: "ODM-88214", office: "Aydın SMMM", amount: "₺3.290", method: "Havale", date: "2026-09-01" },
  { id: "ODM-88215", office: "YMM Danışmanlık", amount: "₺11.400", method: "Kredi Kartı", date: "2026-09-03" },
];

export const plans = [
  { plan: "Başlangıç", subscribers: 42, mrr: "₺62.580" },
  { plan: "Profesyonel", subscribers: 38, mrr: "₺125.020" },
  { plan: "Kurumsal", subscribers: 20, mrr: "₺298.600" },
];

export const activeAdvisors = [
  { name: "Mehmet Aydın", office: "Aydın SMMM", clients: 34, since: "2023-03-11" },
  { name: "Elif Kaya", office: "Kaya Mali Müşavirlik", clients: 61, since: "2021-08-22" },
  { name: "Burak Şahin", office: "YMM Danışmanlık", clients: 19, since: "2024-01-09" },
];

/** Kurucu > Ayarlar > Sistem Logları — bkz. kurucu-store.tsx'teki systemLogs
 * state'i ve addSystemLog aksiyonu. Mesajlar bilinçli olarak teknik kod/stack
 * trace yerine düz, anlaşılır Türkçe cümleler olarak yazılmıştır (örn. "xyz
 * kullanıcısı hatalı oturum açtı" yerine tam da bu), çünkü bu sayfanın
 * amacı kurucunun (teknik olmayan bir yönetici dahi) sistemi anlık izleyip
 * en küçük sorunu bile anında fark edebilmesidir. severity, Badge
 * component'indeki tonlarla eşleşir: "success" | "info" | "warning" |
 * "destructive".
 */
export type SystemLogSeverity = "success" | "info" | "warning" | "destructive";

export interface SystemLogEntry {
  [key: string]: string;
  id: string;
  time: string;
  severity: SystemLogSeverity;
  category: string;
  message: string;
  kaynak: string;
}

export const systemLogsInitial: SystemLogEntry[] = [
  { id: "LOG-9001", time: "2026-12-05 09:14", severity: "info", category: "Kimlik Doğrulama", message: "arif@gelirler.net Kurucu Paneline başarıyla giriş yaptı.", kaynak: "88.230.14.2" },
  { id: "LOG-9000", time: "2026-12-05 08:52", severity: "warning", category: "Kimlik Doğrulama", message: "elif.kaya@ornekofis.com hatalı şifre ile 3 kez giriş denemesi yaptı, hesap 15 dakikalığına geçici olarak kilitlendi.", kaynak: "212.45.9.31" },
  { id: "LOG-8999", time: "2026-12-05 08:10", severity: "destructive", category: "Sunucu", message: "Rapor dışa aktarma sunucusunda beklenmeyen bir hata oluştu, istek otomatik olarak yeniden denendi ve başarılı oldu.", kaynak: "sistem" },
  { id: "LOG-8998", time: "2026-12-04 23:03", severity: "success", category: "Yedekleme", message: "Günlük otomatik yedekleme başarıyla tamamlandı (4.2 GB, 3 dk 12 sn).", kaynak: "sistem" },
  { id: "LOG-8997", time: "2026-12-04 19:47", severity: "warning", category: "Ağ / Cloudflare", message: "Cloudflare, şüpheli bot trafiği tespit ederek 212 isteği otomatik olarak engelledi.", kaynak: "Cloudflare" },
  { id: "LOG-8996", time: "2026-12-04 17:22", severity: "destructive", category: "Entegrasyon", message: "YMM Danışmanlık ofisi için e-Fatura entegratörüne (İsNet) bağlantı zaman aşımına uğradı, sistem otomatik olarak yeniden denedi ve bağlantı kuruldu.", kaynak: "sistem" },
  { id: "LOG-8995", time: "2026-12-04 15:05", severity: "info", category: "Lisans", message: "Er & Ortakları ofisinin lisans süresi doldu, hesap salt-okunur moda alındı.", kaynak: "sistem" },
  { id: "LOG-8994", time: "2026-12-04 11:30", severity: "info", category: "Kullanıcı", message: "Yıldırım Tekstil A.Ş. için yeni bir mükellef hesabı oluşturuldu (onay bekliyor).", kaynak: "arif@gelirler.net" },
  { id: "LOG-8993", time: "2026-12-04 10:12", severity: "warning", category: "Performans", message: "API ortalama yanıt süresi kısa süreliğine 820 ms'ye çıktı, sunucu kaynakları otomatik ölçeklendi ve normale döndü.", kaynak: "sistem" },
  { id: "LOG-8992", time: "2026-12-03 22:40", severity: "destructive", category: "Güvenlik", message: "Bilinmeyen bir IP adresinden Kurucu Paneline art arda 8 kez hatalı şifre ile giriş denendi, IP adresi otomatik engellendi.", kaynak: "185.220.101.44" },
  { id: "LOG-8991", time: "2026-12-03 16:18", severity: "success", category: "Ödeme", message: "Kaya Mali Müşavirlik ofisinden abonelik ödemesi başarıyla tahsil edildi.", kaynak: "sistem" },
  { id: "LOG-8990", time: "2026-12-03 09:05", severity: "destructive", category: "Destek", message: "Şifre sıfırlama sorunu: Polat Gıda San. Tic. için gönderilen e-posta teslim edilemedi, alternatif kanal (SMS) üzerinden tekrar gönderildi.", kaynak: "sistem" },
  { id: "LOG-8989", time: "2026-12-02 14:55", severity: "info", category: "Sistem", message: "Planlı bakım penceresi tamamlandı, tüm servisler kesintisiz çalışmaya devam etti.", kaynak: "sistem" },
];

/** Kurucu > Ayarlar > Yedekleme & Güvenlik — bkz. kurucu-store.tsx'teki
 * backupHistory / securityChecks state'leri. Bu proje şu an gerçek bir
 * production sunucusunda çalışmadığından (yerel/demo ortam), burası gerçek
 * bir yedekleme altyapısını DEĞİL, kurucunun günlük yedekleme durumunu takip
 * edebileceği yönetilebilir bir demo ekranını temsil eder. */
export interface BackupLogEntry {
  [key: string]: string;
  id: string;
  time: string;
  type: string;
  status: string;
  size: string;
  duration: string;
}

export const backupHistoryInitial: BackupLogEntry[] = [
  { id: "YDK-0231", time: "2026-12-05 03:00", type: "Otomatik (Günlük)", status: "Başarılı", size: "4.2 GB", duration: "3 dk 12 sn" },
  { id: "YDK-0230", time: "2026-12-04 03:00", type: "Otomatik (Günlük)", status: "Başarılı", size: "4.1 GB", duration: "3 dk 05 sn" },
  { id: "YDK-0229", time: "2026-12-03 03:00", type: "Otomatik (Günlük)", status: "Başarılı", size: "4.1 GB", duration: "3 dk 10 sn" },
  { id: "YDK-0228", time: "2026-12-02 03:00", type: "Otomatik (Günlük)", status: "Başarılı", size: "4.0 GB", duration: "2 dk 58 sn" },
  { id: "YDK-0227", time: "2026-12-01 14:22", type: "Manuel", status: "Başarılı", size: "4.0 GB", duration: "3 dk 01 sn" },
  { id: "YDK-0226", time: "2026-12-01 03:00", type: "Otomatik (Günlük)", status: "Başarısız", size: "—", duration: "—" },
];

export interface SecurityCheckItem {
  [key: string]: string;
  id: string;
  baslik: string;
  durum: string;
  aciklama: string;
  sonKontrol: string;
}

export const securityChecksInitial: SecurityCheckItem[] = [
  { id: "GVN-01", baslik: "Yönetici girişi parola koruması", durum: "Güvenli", aciklama: "Kurucu Paneli girişi artık gerçek bir parola doğrulaması ve başarısız deneme kilitlemesiyle korunuyor.", sonKontrol: "2026-12-05" },
  { id: "GVN-02", baslik: "Oturum çerezleri (cookie) güvenliği", durum: "Güvenli", aciklama: "Tüm oturum çerezleri HttpOnly olarak işaretli ve canlı ortamda yalnızca HTTPS üzerinden iletilecek şekilde ayarlandı.", sonKontrol: "2026-12-05" },
  { id: "GVN-03", baslik: "Mükellef Paneli erişim kontrolü", durum: "Güvenli", aciklama: "Mükellef Paneli rotaları, diğer tüm paneller gibi kimlik doğrulama ara katmanına (middleware) eklendi.", sonKontrol: "2026-12-05" },
  { id: "GVN-04", baslik: "Güvenlik başlıkları (HTTP headers)", durum: "Güvenli", aciklama: "Clickjacking ve MIME-sniffing saldırılarına karşı güvenlik başlıkları eklendi.", sonKontrol: "2026-12-05" },
  { id: "GVN-05", baslik: "İki aşamalı doğrulama (2FA)", durum: "Önerilir", aciklama: "Roller & İzinler sayfasından kurucu hesabınız için Authenticator uygulamasıyla 2 aşamalı doğrulamayı etkinleştirmenizi öneririz.", sonKontrol: "2026-12-05" },
];

export const sectorBusinesses = {
  dovizci: [
    { business: "Öz Döviz", contact: "Serkan Öz", email: "serkan@ozdoviz.com", plan: "Profesyonel", status: "Aktif" },
    { business: "Merkez Döviz Bürosu", contact: "Nihat Merkez", email: "nihat@merkezdoviz.com", plan: "Başlangıç", status: "Aktif" },
    { business: "Sahil Döviz", contact: "Pınar Sahil", email: "pinar@sahildoviz.com", plan: "Başlangıç", status: "Onay Bekliyor" },
    { business: "Kuzey Döviz Ticaret", contact: "Kaan Kuzey", email: "kaan@kuzeydoviz.com", plan: "Profesyonel", status: "Aktif" },
  ],
  kuyumcu: [
    { business: "Demir Kuyumculuk", contact: "Ayşe Demir", email: "ayse.demir@demirkuyumculuk.com", plan: "Profesyonel", status: "Aktif" },
    { business: "Altın Yıldız Kuyumculuk", contact: "Yıldız Aksoy", email: "yildiz@altinyildiz.com", plan: "Kurumsal", status: "Aktif" },
    { business: "Pırlanta Saray", contact: "Emre Saray", email: "emre@pirlantasaray.com", plan: "Başlangıç", status: "Pasif" },
    { business: "Gümüş Han Kuyumculuk", contact: "Derya Han", email: "derya@gumushan.com", plan: "Profesyonel", status: "Onay Bekliyor" },
  ],
  doktor: [
    { business: "Yaşam Tıp Merkezi", contact: "Dr. Cansu Yaşam", email: "cansu@yasamtip.com", plan: "Kurumsal", status: "Aktif" },
    { business: "Dr. Elif Şahin Muayenehanesi", contact: "Dr. Elif Şahin", email: "elif.sahin@drmuayene.com", plan: "Başlangıç", status: "Aktif" },
    { business: "Sağlık Vadisi Polikliniği", contact: "Dr. Murat Vadi", email: "murat@saglikvadisi.com", plan: "Profesyonel", status: "Aktif" },
    { business: "Anadolu Diş Kliniği", contact: "Dr. Burcu Anadolu", email: "burcu@anadoludis.com", plan: "Başlangıç", status: "Onay Bekliyor" },
  ],
  avukat: [
    { business: "Kaya Hukuk Bürosu", contact: "Av. Serhat Kaya", email: "serhat@kayahukuk.com", plan: "Profesyonel", status: "Aktif" },
    { business: "Adalet Avukatlık Ortaklığı", contact: "Av. Gül Adalet", email: "gul@adaletortakligi.com", plan: "Kurumsal", status: "Aktif" },
    { business: "Demirtaş Hukuk", contact: "Av. Kerem Demirtaş", email: "kerem@demirtashukuk.com", plan: "Başlangıç", status: "Pasif" },
    { business: "Öztürk & Partners", contact: "Av. Selin Öztürk", email: "selin@ozturkpartners.com", plan: "Profesyonel", status: "Aktif" },
  ],
} satisfies Record<string, { business: string; contact: string; email: string; plan: string; status: string }[]>;

export const supportTickets = [
  { id: "DST-4471", subject: "E-Fatura entegrasyonu bağlanmıyor", office: "Aydın SMMM", priority: "Yüksek", status: "Açık" },
  { id: "DST-4472", subject: "Lisans yükseltme talebi", office: "Er & Ortakları", priority: "Orta", status: "Açık" },
  { id: "DST-4473", subject: "Kullanıcı yetkilendirme hatası", office: "Kaya Mali Müşavirlik", priority: "Yüksek", status: "Açık" },
  { id: "DST-4474", subject: "Fatura mükerrer görünüyor", office: "YMM Danışmanlık", priority: "Düşük", status: "Açık" },
  { id: "DST-4475", subject: "Rapor dışa aktarımı zaman aşımı", office: "Yıldırım Tekstil A.Ş.", priority: "Orta", status: "Açık" },
  { id: "DST-4460", subject: "Şifre sıfırlama sorunu", office: "Polat Gıda San. Tic.", priority: "Düşük", status: "Kapalı" },
];

// --- SMMM Paneli ---

export const smmmKpis = [
  { label: "Aktif Mükellef", value: "128", delta: "+4.2%", tone: "up" as const },
  { label: "Açık Görev", value: "23", delta: "-6.1%", tone: "down" as const },
  { label: "Bu Ay Beyanname", value: "64", delta: "+11.0%", tone: "up" as const },
  { label: "Bekleyen Onay", value: "7", delta: "+2", tone: "flat" as const },
];

export const mukellefler = [
  { name: "Yıldırım Tekstil A.Ş.", vkn: "1234567890", type: "Kurumlar Vergisi", status: "Aktif", nextDue: "2026-10-24" },
  { name: "Kılıç İnşaat Ltd. Şti.", vkn: "2345678901", type: "Kurumlar Vergisi", status: "Aktif", nextDue: "2026-10-24" },
  { name: "Polat Gıda San. Tic.", vkn: "3456789012", type: "Kurumlar Vergisi", status: "Aktif", nextDue: "2026-10-24" },
  { name: "Ahmet Toprak (Şahıs)", vkn: "45678901234", type: "Gelir Vergisi", status: "Aktif", nextDue: "2026-10-03" },
  { name: "Nur Çelik (Şahıs)", vkn: "56789012345", type: "Gelir Vergisi", status: "Onay Bekliyor", nextDue: "2026-10-03" },
  { name: "Toprak Lojistik Ltd. Şti.", vkn: "6789012345", type: "Kurumlar Vergisi", status: "Aktif", nextDue: "2026-10-24" },
  { name: "Deniz Otomotiv A.Ş.", vkn: "7890123456", type: "Kurumlar Vergisi", status: "Pasif", nextDue: "—" },
];

export const smmmTasks = [
  { title: "KDV beyannamesi — Yıldırım Tekstil", due: "2026-09-24", status: "Devam Ediyor" },
  { title: "SGK aylık bildirge — Kılıç İnşaat", due: "2026-09-23", status: "Bekliyor" },
  { title: "E-fatura mutabakatı — Polat Gıda", due: "2026-09-22", status: "Devam Ediyor" },
  { title: "Geçici vergi hesaplama — Deniz Otomotiv", due: "2026-09-30", status: "Bekliyor" },
];

export const smmmTeam = [
  { name: "Arif Akgün", role: "Sorumlu Ortak", clients: 42 },
  { name: "Gizem Kurt", role: "Kıdemli Muhasebeci", clients: 31 },
  { name: "Tolga Er", role: "Muhasebeci", clients: 25 },
  { name: "Buse Yalman", role: "Stajyer", clients: 12 },
];

/** SMMM Ana Sayfa (Dashboard) — app.mukellefportal.com/mali-musavir-front/dashboard
 * referans alınarak yeniden tasarlanan özet kartları için mock veri. Gerçek
 * veriler Supabase + GİB/SGK entegrasyonları bağlandığında bu sabitlerin
 * yerini alacak; sayılar demo amaçlı sabit/deterministiktir. */
export const smmmFirmaDagilimi = {
  toplam: 128,
  sirket: 83,
  sahis: 45,
  basit: 0,
  aktif: 121,
  pasif: 7,
};

export const smmmETebligatStats = [
  { label: "Bugün", value: 3 },
  { label: "Bu Hafta", value: 11 },
  { label: "Bu Ay", value: 34 },
  { label: "Bu Yıl", value: 268 },
];

export const smmmEBeyannameOzet = {
  donem: "Ekim 2026",
  eksik: 64,
  kisi: 51,
  tur: 5,
  yeni: 9,
  onayda: 0,
};

export const smmmSgkIslemleriOzet = {
  eksik: 14,
  teyitBekleyen: 6,
  giris: 8,
  cikis: 3,
  calisan: 342,
};

/** "Beyanname Kontrol" sütun grafiği — dönem bazında beyanname türü başına
 * eksik (gönderilmemiş) / gönderilen sayıları. ColumnChart yerine, eksik ve
 * gönderilen değerlerini aynı sütunda üst üste gösteren StackedColumnChart
 * bileşeni kullanılır (bkz. src/components/ui/Charts.tsx). */
export const smmmBeyannameKontrolChart = [
  { label: "KDV1", eksik: 42, gonderilen: 18 },
  { label: "KDV2", eksik: 9, gonderilen: 4 },
  { label: "DAMGA", eksik: 1, gonderilen: 39 },
  { label: "MUHSGK", eksik: 11, gonderilen: 29 },
  { label: "KONAKLAMA", eksik: 1, gonderilen: 2 },
];

export const smmmSgkKontrolOzet = {
  eksik: 7,
  teyitBekleyen: 6,
  tamamlanan: 329,
};

export interface HaftalikTakvimGunu {
  gun: string;
  tarih: string;
  bugun?: boolean;
  etkinlikler: string[];
}

/** 12–18 Ekim 2026 haftası için örnek GİB/SGK vergi takvimi öğeleri. */
export const smmmHaftalikTakvim: HaftalikTakvimGunu[] = [
  { gun: "PZT", tarih: "12 Eki", etkinlikler: ["Form Ba/Bs bildirimi"] },
  { gun: "SAL", tarih: "13 Eki", etkinlikler: [] },
  { gun: "ÇAR", tarih: "14 Eki", etkinlikler: ["SGK Aylık Prim Belgesi"] },
  { gun: "PER", tarih: "15 Eki", etkinlikler: [] },
  { gun: "CUM", tarih: "16 Eki", etkinlikler: ["Damga Vergisi beyanı", "BA/BS kontrol"] },
  { gun: "CMT", tarih: "17 Eki", etkinlikler: [] },
  { gun: "PAZ", tarih: "18 Eki", bugun: true, etkinlikler: [] },
];

export interface YaklasanSonTarih {
  baslik: string;
  tarih: string;
  kalanGun: number;
  eksikSayisi?: number;
}

export const smmmYaklasanSonTarihler: YaklasanSonTarih[] = [
  { baslik: "KDV", tarih: "28 Eki Çrş", kalanGun: 10, eksikSayisi: 60 },
  { baslik: "Muhtasar", tarih: "26 Eki Pzt", kalanGun: 8, eksikSayisi: 15 },
  { baslik: "SGK Aylık Bildirge", tarih: "26 Eki Pzt", kalanGun: 8 },
  { baslik: "Damga Vergisi", tarih: "26 Eki Pzt", kalanGun: 8, eksikSayisi: 1 },
  { baslik: "e-Defter Beratı", tarih: "10 Kas Sal", kalanGun: 23 },
  { baslik: "Geçici Vergi", tarih: "17 Kas Sal", kalanGun: 30 },
];

export const smmmBaglantiDurumu = {
  onayliMukellef: 121,
  gib: { hatali: 2, ikiAdim: 7, eksik: 19 },
  sgk: { hatali: 0, eksik: 12 },
};

/** Generic, deterministic mock-row generator for the ~30 SMMM alt-modül
 * pages (SGK, Vergi, E-Tebligat, E-Fatura, ...). Seeded by the item slug so
 * the output is stable across renders/build. Swap for real SGK/GİB API
 * calls per module once credentials are wired up. */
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

const FIRST_NAMES = ["Ahmet", "Ayşe", "Mehmet", "Fatma", "Emre", "Zeynep", "Burak", "Elif", "Onur", "Selin"];
const LAST_NAMES = ["Yılmaz", "Demir", "Şahin", "Çelik", "Yıldız", "Aydın", "Kaya", "Arslan", "Doğan", "Kılıç"];
const STATUSES = ["Tamamlandı", "İşlemde", "Bekliyor", "Reddedildi"];
const CITIES = ["İstanbul", "Ankara", "İzmir", "Bursa", "Antalya", "Kocaeli", "Konya"];
const POSITIONS = [
  "Muhasebeci",
  "Kıdemli Muhasebeci",
  "Stajyer",
  "SMMM Asistanı",
  "Ofis Sorumlusu",
  "Bordro Uzmanı",
  "Müşteri İlişkileri",
];

const PRODUCT_NAMES = [
  "A4 Fotokopi Kağıdı",
  "Ofis Sandalyesi",
  "Dizüstü Bilgisayar",
  "Yazıcı Kartuşu",
  "Masaüstü Monitör",
  "USB Bellek 64GB",
  "Klasör Dosya Seti",
];

export interface GenericRow {
  [key: string]: string;
}

/** Demo kapalıyken (gerçek müşteri hesabı) boş liste döner. */
export function genericModuleRowsDemo(demo: boolean, seed: string, columns: string[], count = 6): GenericRow[] {
  return demo ? genericModuleRows(seed, columns, count) : [];
}

export function genericModuleRows(seed: string, columns: string[], count = 6): GenericRow[] {
  const rand = seededRandom(seed);
  const rows: GenericRow[] = [];
  for (let i = 0; i < count; i++) {
    const row: GenericRow = {};
    for (const col of columns) {
      const r = rand();
      if (/tarih|dönem/i.test(col)) {
        const day = 1 + Math.floor(r * 27);
        const month = 1 + Math.floor(rand() * 12);
        row[col] = `2026-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      } else if (/durum/i.test(col)) {
        row[col] = STATUSES[Math.floor(r * STATUSES.length)];
      } else if (/tutar|bakiye/i.test(col)) {
        row[col] = `₺${(1000 + Math.floor(r * 48000)).toLocaleString("tr-TR")}`;
      } else if (/no$|numara|sicil|vkn|kod|sku/i.test(col)) {
        row[col] = String(100000000 + Math.floor(r * 899999999));
      } else if (/mükellef|ünvan|firma|müşteri|tedarikçi|cari/i.test(col)) {
        const idx = Math.floor(r * mukellefler.length);
        row[col] = mukellefler[idx]?.name ?? "—";
      } else if (/defter türü/i.test(col)) {
        row[col] = r < 0.5 ? "Yevmiye Defteri" : "Defter-i Kebir";
      } else if (/dilekçe türü/i.test(col)) {
        row[col] = ["Mükellefiyet Tesis", "Borç Durum Yazısı", "Adres Değişikliği", "Teminat İadesi", "Vergi İndirimi"][
          Math.floor(r * 5)
        ];
      } else if (/ürün|hizmet|stok kalemi/i.test(col)) {
        row[col] = PRODUCT_NAMES[Math.floor(r * PRODUCT_NAMES.length)];
      } else if (/şehir|^il$/i.test(col)) {
        row[col] = CITIES[Math.floor(r * CITIES.length)];
      } else if (/telefon/i.test(col)) {
        row[col] = `05${30 + Math.floor(r * 60)} ${100 + Math.floor(rand() * 899)} ${10 + Math.floor(rand() * 89)} ${10 + Math.floor(rand() * 89)}`;
      } else if (/stok|adet|miktar/i.test(col)) {
        row[col] = String(1 + Math.floor(r * 500));
      } else if (/pozisyon|unvan|görev/i.test(col)) {
        row[col] = POSITIONS[Math.floor(r * POSITIONS.length)];
      } else if (/kişi|ad|personel/i.test(col)) {
        const f = FIRST_NAMES[Math.floor(r * FIRST_NAMES.length)];
        const l = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
        row[col] = `${f} ${l}`;
      } else {
        row[col] = `${seed}-${1000 + i}`;
      }
    }
    rows.push(row);
  }
  return rows;
}

// --- Mükellef Paneli ---

/** Belgelerim > Danışmanımdan Gelenler — bkz. BelgelerimSection.tsx (ikinci
 * sekme olan "Yüklediklerim", mukellef-store.tsx'teki belgelerYuklenen
 * state'inden gelir, bu dosyada değildir). */
export const mukellefBelgelerDanismandan = [
  { ad: "2026 Eylül Dönemi KDV Beyannamesi.pdf", tur: "Resmi Yazı", tarih: "03.10.2026", boyut: "428 KB" },
  { ad: "Ekim Ayı Muhasebe Ekstresi.pdf", tur: "Ekstre", tarih: "05.11.2026", boyut: "1,2 MB" },
  { ad: "Hizmet Sözleşmesi - 2026 Yenileme.pdf", tur: "Sözleşme", tarih: "12.09.2026", boyut: "310 KB" },
  { ad: "SGK Tebligat Yazısı.pdf", tur: "Resmi Yazı", tarih: "22.10.2026", boyut: "180 KB" },
  { ad: "Kasım Ayı Fatura Özeti.pdf", tur: "Fatura", tarih: "28.11.2026", boyut: "650 KB" },
];

/** Beyannamelerim — bkz. BeyannamelerimSection.tsx (4 sekme). */
export const mukellefBeyannamelerKdv = [
  { donem: "Kasım 2026", verilmeTarihi: "26.12.2026", tutar: "₺18.450,00", durum: "Verildi" },
  { donem: "Ekim 2026", verilmeTarihi: "26.11.2026", tutar: "₺22.100,00", durum: "Verildi" },
  { donem: "Eylül 2026", verilmeTarihi: "26.10.2026", tutar: "₺19.780,00", durum: "Verildi" },
  { donem: "Ağustos 2026", verilmeTarihi: "26.09.2026", tutar: "₺16.900,00", durum: "Verildi" },
];

export const mukellefBeyannamelerMuhtasar = [
  { donem: "Kasım 2026", verilmeTarihi: "26.12.2026", tutar: "₺9.320,00", durum: "Verildi" },
  { donem: "Ekim 2026", verilmeTarihi: "26.11.2026", tutar: "₺9.100,00", durum: "Verildi" },
  { donem: "Eylül 2026", verilmeTarihi: "26.10.2026", tutar: "₺8.950,00", durum: "Verildi" },
];

export const mukellefBeyannamelerGeciciVergi = [
  { donem: "2026 / 3. Geçici Vergi Dönemi", verilmeTarihi: "17.11.2026", tutar: "₺34.600,00", durum: "Verildi" },
  { donem: "2026 / 2. Geçici Vergi Dönemi", verilmeTarihi: "17.08.2026", tutar: "₺28.900,00", durum: "Verildi" },
  { donem: "2026 / 1. Geçici Vergi Dönemi", verilmeTarihi: "17.05.2026", tutar: "₺25.400,00", durum: "Verildi" },
];

export const mukellefBeyannamelerYillik = [
  { donem: "2025 Yıllık Gelir Vergisi", verilmeTarihi: "31.03.2026", tutar: "₺112.500,00", durum: "Verildi" },
  { donem: "2024 Yıllık Gelir Vergisi", verilmeTarihi: "31.03.2025", tutar: "₺96.200,00", durum: "Verildi" },
];

/** Danışmanım — bkz. DanismanimSection.tsx. "Aydın SMMM" ofisi, activeAdvisors
 * listesindeki Mehmet Aydın ile aynı kişidir (kurucu panelindeki aynı ofisle
 * tutarlılık için). */
export const mukellefDanisman = {
  name: "Mehmet Aydın",
  role: "Sorumlu SMMM",
  office: "Aydın SMMM",
  email: "mehmet.aydin@aydinsmmm.com",
  phone: "0532 445 21 09",
};

/** Faturalarım — bkz. FaturalarimSection.tsx (3 sekme). */
export const mukellefFaturalarGelen = [
  { no: "GEL2026000481", cari: "ABC Elektronik Ltd. Şti.", tarih: "02.12.2026", tutar: "₺14.750,00", durum: "Ödendi" },
  { no: "GEL2026000477", cari: "Mavi Tedarik A.Ş.", tarih: "28.11.2026", tutar: "₺6.320,00", durum: "Ödendi" },
  { no: "GEL2026000465", cari: "Hız Lojistik San. Tic.", tarih: "15.11.2026", tutar: "₺3.980,00", durum: "Bekliyor" },
];

export const mukellefFaturalarGiden = [
  { no: "GID2026001142", cari: "Deniz Yapı Market", tarih: "01.12.2026", tutar: "₺22.400,00", durum: "Ödendi" },
  { no: "GID2026001138", cari: "Akın İnşaat Ltd. Şti.", tarih: "24.11.2026", tutar: "₺9.650,00", durum: "Bekliyor" },
  { no: "GID2026001129", cari: "Nova Teknoloji A.Ş.", tarih: "10.11.2026", tutar: "₺17.200,00", durum: "Ödendi" },
];

export const mukellefEArsiv = [
  { no: "EAR2026000912", cari: "Perakende Müşteri", tarih: "03.12.2026", tutar: "₺1.250,00", durum: "Gönderildi" },
  { no: "EAR2026000905", cari: "Perakende Müşteri", tarih: "29.11.2026", tutar: "₺780,00", durum: "Gönderildi" },
];

/** SGK Bildirgelerim — bkz. SgkSection.tsx. */
export const mukellefSgkBildirgeleri = [
  { tur: "Aylık Prim ve Hizmet Belgesi", donem: "Kasım 2026", calisanSayisi: "12", durum: "Onaylandı", tarih: "26.12.2026" },
  { tur: "Aylık Prim ve Hizmet Belgesi", donem: "Ekim 2026", calisanSayisi: "12", durum: "Onaylandı", tarih: "26.11.2026" },
  { tur: "İşe Giriş Bildirgesi", donem: "Kasım 2026", calisanSayisi: "1", durum: "Onaylandı", tarih: "08.11.2026" },
  { tur: "İşten Çıkış Bildirgesi", donem: "Ekim 2026", calisanSayisi: "1", durum: "Onaylandı", tarih: "19.10.2026" },
];

export const mukellefDestekTicketleriInitial = [
  {
    id: "MDST-201",
    subject: "E-fatura entegrasyonunda gecikme",
    priority: "Yüksek",
    status: "Açık",
    Kategori: "E-Fatura / e-Arşiv",
    "Oluşturma Tarihi": "05.11.2026",
  },
  {
    id: "MDST-198",
    subject: "Fatura kesim limiti nasıl artırılır?",
    priority: "Orta",
    status: "İşlemde",
    Kategori: "Faturalama & Ödeme",
    "Oluşturma Tarihi": "28.10.2026",
  },
  {
    id: "MDST-190",
    subject: "Kullanıcı yetkisi ekleme talebi",
    priority: "Düşük",
    status: "Kapalı",
    Kategori: "Teknik Sorun",
    "Oluşturma Tarihi": "14.10.2026",
  },
];
