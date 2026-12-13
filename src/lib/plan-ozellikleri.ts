/** Fiyatlandırma sayfası ve panel Paketler sayfasında ortak plan özellikleri. */

const BASLANGIC = [
  "1-3 kullanıcı hesabı",
  "1 sektörel panel",
  "Temel mükellef/müşteri yönetimi modülleri",
  "E-posta destek (48 saat içinde yanıt)",
  "5GB depolama",
  "Aylık temel raporlama",
  "Mobil uygulama erişimi",
  "Haftalık otomatik yedekleme",
  "Yardım merkezi ve video kılavuzlar",
];

const PROFESYONEL = [
  "4-10 kullanıcı hesabı",
  "Sınırsız sektörel panel",
  "Tüm modüller açık",
  "Tüm resmi entegrasyonlar (SGK, e-Fatura, e-Beyanname)",
  "Öncelikli destek + canlı sohbet (4 saat yanıt)",
  "50GB depolama",
  "API erişimi",
  "Gelişmiş raporlama ve analitik",
  "Rol bazlı yetkilendirme",
  "Günlük otomatik yedekleme",
  "Kurucu Paneli (CRM) entegrasyonu",
  "Özel onboarding eğitimi (1 oturum)",
];

const KURUMSAL = [
  "10+ kullanıcı, sınırsız ekleme",
  "Sınırsız sektörel panel + özel panel geliştirme",
  "Tüm modüller + öncelikli özellik talepleri",
  "Özel entegrasyon (ERP, banka, muhasebe yazılımları)",
  "SLA garantisi (%99,9 çalışma süresi, 1 saat yanıt)",
  "Özel hesap yöneticisi",
  "Sınırsız depolama",
  "Yerinde özel eğitim ve kurulum",
  "Gelişmiş güvenlik ve denetim kaydı (audit log)",
  "Çoklu ofis / çoklu şube yönetimi",
  "Özel faturalama ve sözleşme koşulları",
  "7/24 telefon destek hattı",
];

export const PLAN_OZELLIKLERI: Record<"Başlangıç" | "Profesyonel" | "Kurumsal", string[]> = {
  Başlangıç: BASLANGIC,
  Profesyonel: PROFESYONEL,
  Kurumsal: KURUMSAL,
};

export const PLAN_ACIKLAMALARI: Record<string, string> = {
  Başlangıç: "Tek şubeli küçük işletmeler için",
  Profesyonel: "Büyüyen işletmeler için",
  Kurumsal: "Çok şubeli işletmeler ve gruplar için",
};
