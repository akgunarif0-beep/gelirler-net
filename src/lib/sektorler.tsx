import type { ReactNode } from "react";
import type { RoleSlug } from "@/lib/auth";

export interface SectorCaseStudy {
  companyName: string;
  companyMeta: string;
  before: string;
  after: string;
  quote: string;
  quotePerson: string;
  quoteRole: string;
  stats: { value: string; label: string }[];
}

export interface SectorInfo {
  slug: RoleSlug;
  name: string;
  description: string;
  longDescription: string;
  features: string[];
  modules: string[];
  iconBg: string;
  iconStroke: string;
  icon: ReactNode;
  /** Yalnızca paneli canlıda olan (implemented) sektörler için dolu — bkz. lib/auth.ts ROLES. */
  caseStudy?: SectorCaseStudy;
}

/**
 * Hem /kategoriler (sektör ızgarası) hem de /kategoriler/[slug] (sektör detay
 * sayfası) tarafından kullanılan tek, paylaşılan sektör verisi. Paneli henüz
 * canlıda olmayan (implemented:false, bkz. lib/auth.ts) sektörler için
 * uydurma bir "kullanan müşteri" alıntısı eklemiyoruz — bunun yerine
 * "yakında" çerçevesinde planlanan modülleri gösteriyoruz.
 */
export const SECTORS: SectorInfo[] = [
  {
    slug: "mukellef",
    name: "Mükellef",
    description:
      "Faturalarınızı, beyannamelerinizi, borçlarınızı ve mali danışmanınızla yazışmalarınızı tek panelden takip edin.",
    longDescription:
      "SMMM'nizle yazışmak için WhatsApp, faturalarınızı görmek için e-posta, borcunuzu öğrenmek için telefon — mükellef olmanın en can sıkıcı kısmı dağınıklıktır. Mükellef Paneli, danışmanınızın sizin için işlediği her kaydı aynı gün sizin ekranınıza da düşürür.",
    features: [
      "e-Fatura / e-Arşiv görüntüleme",
      "Beyanname ve ödeme takibi",
      "Danışmanınızla doğrudan mesajlaşma",
    ],
    modules: [
      "e-Fatura / e-Arşiv / e-İrsaliye görüntüleme",
      "Beyanname takvimi ve ödeme durumu",
      "Danışmanla doğrudan mesajlaşma",
      "Belge yükleme ve talep oluşturma",
      "Cari hesap ekstresi",
    ],
    iconBg: "#EFF6FF",
    iconStroke: "#3B82F6",
    icon: (
      <>
        <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"></path>
        <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2"></path>
        <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2"></path>
        <path d="M10 6h4"></path>
        <path d="M10 10h4"></path>
        <path d="M10 14h4"></path>
        <path d="M10 18h4"></path>
      </>
    ),
    caseStudy: {
      companyName: "Deniz Yapı Malzemeleri",
      companyMeta: "3 ortak · aylık ~40 fatura · SMMM ofisi dışarıdan",
      before:
        "Fatura durumunu öğrenmek için SMMM ofisini aramak, beyanname tarihini hatırlamak için takvime not almak gerekiyordu.",
      after:
        "Kesilen her fatura ve yaklaşan her beyanname aynı gün panelde görünüyor; soru varsa doğrudan panelden yazılıyor.",
      quote:
        "Artık ayın kaçı olduğunu değil, panelde ne bekliyor olduğunu takip ediyorum. SMMM'yi arama ihtiyacım neredeyse kalmadı.",
      quotePerson: "Deniz Aksoy",
      quoteRole: "Ortak, Deniz Yapı Malzemeleri",
      stats: [
        { value: "0", label: "telefonla fatura sorma" },
        { value: "Aynı gün", label: "beyanname hatırlatması" },
        { value: "7/24", label: "belge erişimi" },
      ],
    },
  },
  {
    slug: "smmm",
    name: "SMMM",
    description:
      "Mükellef portföyünüzü, beyanname takvimini ve e-fatura/e-defter süreçlerinizi tek panelden yürütün.",
    longDescription:
      "Portföyünüz büyüdükçe takip dağılır: bir mükellefin beyannamesi Excel'de, diğerinin evrakı e-postada, üçüncüsünün borcu ayrı bir deftede. SMMM Paneli tüm mükellef portföyünüzü, ekibinizin görev dağılımını ve mevzuat takvimini tek ekranda toplar.",
    features: [
      "Mükellef ve evrak takibi",
      "SGK / e-Beyanname entegrasyonu",
      "Ekip görev dağılımı",
    ],
    modules: [
      "Mükellef portföyü ve evrak takibi",
      "SGK e-Bildirge / GİB e-Beyanname entegrasyonu",
      "e-Fatura / e-Arşiv / e-Defter işlemleri",
      "Ekip içi görev ve rol dağılımı",
      "Beyanname takvimi ve otomatik hatırlatma",
      "Mükellef bazlı raporlama",
    ],
    iconBg: "#F0FDFA",
    iconStroke: "#0D9488",
    icon: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
      </>
    ),
    caseStudy: {
      companyName: "Kaya Mali Müşavirlik",
      companyMeta: "210 mükellef portföyü · 6 kişilik ekip",
      before:
        "Beyanname tarihleri ekip içinde sözlü takip ediliyordu; hangi mükellefin evrakının eksik olduğunu bulmak zaman alıyordu.",
      after:
        "Her mükellef kendi panelinden evrak yüklüyor, beyanname takvimi ekibe otomatik dağılıyor, kimin neyi beklediği tek ekranda görünüyor.",
      quote:
        "210 mükelleflik portföyü artık 6 kişilik ekip, kimin ne beklediğini birbirine sormadan yönetebiliyor.",
      quotePerson: "Ayşe Demir",
      quoteRole: "Sorumlu Ortak, Kaya Mali Müşavirlik",
      stats: [
        { value: "210", label: "mükellef tek panelde" },
        { value: "%100", label: "dijital evrak akışı" },
        { value: "Otomatik", label: "beyanname hatırlatması" },
      ],
    },
  },
  {
    slug: "ymm",
    name: "YMM",
    description:
      "Tam tasdik, denetim ve raporlama süreçlerinizi dosya bazlı takip edin, ekip iş yükünü dengeleyin.",
    longDescription:
      "Tam tasdik dönemlerinde onlarca dosya aynı anda açık olur; hangi dosyanın hangi aşamada olduğunu, kimde beklediğini takip etmek genelde Excel'e kalır. YMM Paneli her dosyayı aşamasıyla birlikte görünür kılar.",
    features: [
      "Tam tasdik dosya takibi",
      "Denetim planlama takvimi",
      "Hazır raporlama şablonları",
    ],
    modules: [
      "Tam tasdik dosya takibi (aşama bazlı)",
      "Denetim planlama takvimi",
      "Ekip iş yükü dağılımı",
      "Hazır raporlama şablonları",
      "Mükellef bazlı belge arşivi",
    ],
    iconBg: "#F0FDFA",
    iconStroke: "#0D9488",
    icon: (
      <>
        <path d="M9 11l3 3L22 4"></path>
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
      </>
    ),
  },
  {
    slug: "kuyumcu",
    name: "Kuyumcu",
    description:
      "Anlık kur takibiyle ayar ve gram bazlı stoğunuzu, vitrin ve kasa mutabakatınızı eksiksiz yönetin.",
    longDescription:
      "Altın fiyatı dakikada değişirken stok değeriniz de değişir; elle güncellenen bir liste her zaman bir adım geriden gelir. Kuyumcu Paneli stoğunuzu anlık kurla birlikte, ayar ve gram kırılımında takip edecek şekilde tasarlanıyor.",
    features: [
      "Anlık altın/döviz kuru",
      "Ayar ve gram bazlı stok yönetimi",
      "Vitrin / kasa mutabakatı",
    ],
    modules: [
      "Anlık altın / döviz kuru entegrasyonu",
      "Ayar ve gram bazlı stok takibi",
      "Vitrin / kasa mutabakatı",
      "İşçilik ve has altın hesaplama",
      "Cari ve taksitli satış takibi",
    ],
    iconBg: "#FFF7ED",
    iconStroke: "#EA580C",
    icon: (
      <>
        <path d="M6 3h12l4 6-10 12L2 9z"></path>
        <path d="M11 3 8 9l4 12 4-12-3-6"></path>
        <path d="M2 9h20"></path>
      </>
    ),
  },
  {
    slug: "dovizci",
    name: "Dövizci",
    description:
      "Kur işlemlerinizi, kasa/pozisyon mutabakatınızı ve MASAK bildirimlerinizi tek ekrandan yönetin.",
    longDescription:
      "Gün içinde onlarca kur işlemi, her birinin kasa ve pozisyon etkisi, üstüne bir de MASAK bildirim yükümlülüğü — Dövizci Paneli bu üçünü tek ekranda birleştirmeyi hedefliyor.",
    features: [
      "Anlık kur ekranı",
      "Kasa / pozisyon takibi",
      "MASAK uyum raporları",
    ],
    modules: [
      "Anlık kur ekranı ve işlem girişi",
      "Kasa / pozisyon mutabakatı",
      "MASAK bildirim raporları",
      "Müşteri bazlı işlem geçmişi",
    ],
    iconBg: "#EEF2FF",
    iconStroke: "#4F46E5",
    icon: (
      <>
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 4"></path>
        <line x1="12" y1="16" x2="12" y2="16.5"></line>
      </>
    ),
  },
  {
    slug: "doktor",
    name: "Doktor",
    description:
      "Randevu takviminizi, hasta dosyalarınızı ve reçete süreçlerinizi tek yerden yürütün.",
    longDescription:
      "Randevu telefonla alınır, hasta dosyası dolapta, reçete ayrı bir sistemde yazılır. Doktor Paneli bu üç işi tek bir günlük akışta birleştirmeyi hedefliyor.",
    features: [
      "Online randevu takvimi",
      "Elektronik hasta dosyası",
      "e-Reçete entegrasyonu",
    ],
    modules: [
      "Online randevu takvimi",
      "Elektronik hasta dosyası",
      "e-Reçete entegrasyonu",
      "Muayene geçmişi ve hatırlatmalar",
    ],
    iconBg: "#ECFDF5",
    iconStroke: "#059669",
    icon: (
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7z"></path>
    ),
  },
  {
    slug: "avukat",
    name: "Avukat",
    description:
      "Dava dosyalarınızı, duruşma takviminizi ve evrak/vekalet süreçlerinizi tek panelde toplayın.",
    longDescription:
      "Hangi dosyanın duruşması ne zaman, hangi evrak kimde bekliyor — dosya sayısı arttıkça bunu hafızada tutmak imkansızlaşıyor. Avukat Paneli her dosyayı duruşma ve evrak durumuyla birlikte gösterecek şekilde tasarlanıyor.",
    features: [
      "Dava / dosya takibi",
      "Duruşma ve icra takvimi",
      "UYAP entegrasyonu",
    ],
    modules: [
      "Dava / dosya takibi",
      "Duruşma ve icra takvimi",
      "UYAP entegrasyonu",
      "Vekalet ve evrak arşivi",
      "Müvekkil bazlı masraf takibi",
    ],
    iconBg: "#F5F3FF",
    iconStroke: "#7C3AED",
    icon: (
      <>
        <path d="M12 3v18"></path>
        <path d="M5 7l-3 6a3 3 0 0 0 6 0z"></path>
        <path d="M19 7l-3 6a3 3 0 0 0 6 0z"></path>
        <path d="M5 7h14"></path>
      </>
    ),
  },
  {
    slug: "hal",
    name: "Hal",
    description:
      "Ürün giriş-çıkışını, günlük rayiç fiyatları ve stopaj/komisyon hesaplarını üretici bazında izleyin.",
    longDescription:
      "Hal içinde fiyat gün içinde birkaç kez değişir, komisyon ve stopaj hesabı üretici bazında ayrı tutulur. Hal Paneli ürün giriş-çıkışını günlük rayiçle birlikte takip edecek şekilde planlanıyor.",
    features: [
      "Günlük rayiç fiyat takibi",
      "Stopaj / komisyon hesaplama",
      "Üretici–alıcı cari takibi",
    ],
    modules: [
      "Günlük rayiç fiyat takibi",
      "Stopaj / komisyon hesaplama",
      "Üretici – alıcı cari takibi",
      "Parti bazlı ürün giriş-çıkışı",
    ],
    iconBg: "#FFFBEB",
    iconStroke: "#D97706",
    icon: (
      <>
        <path d="M3 9l1-5h16l1 5"></path>
        <path d="M4 9h16v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"></path>
        <path d="M9 9v11"></path>
        <path d="M15 9v11"></path>
      </>
    ),
  },
  {
    slug: "oto-kiralama",
    name: "Oto Kiralama",
    description:
      "Filo müsaitliğini, rezervasyon takvimini ve hasar/bakım kayıtlarını araç bazında yönetin.",
    longDescription:
      "Hangi aracın müsait olduğunu bulmak, hasar geçmişini hatırlamak, bakım tarihini takip etmek — filo büyüdükçe bu bilgiler dağılır. Oto Kiralama Paneli her aracı tek bir kart üzerinden takip edecek şekilde planlanıyor.",
    features: [
      "Filo ve müsaitlik takvimi",
      "Hasar / bakım kayıtları",
      "Sözleşme ve kilometre takibi",
    ],
    modules: [
      "Filo ve müsaitlik takvimi",
      "Hasar / bakım kayıtları",
      "Sözleşme ve kilometre takibi",
      "Araç bazlı kârlılık raporu",
    ],
    iconBg: "#EFF6FF",
    iconStroke: "#2563EB",
    icon: (
      <>
        <path d="M5 17h14M5 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm14 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"></path>
        <path d="M3 17V9l2-5h10l4 5h2v8"></path>
      </>
    ),
  },
  {
    slug: "turizm-acentesi",
    name: "Turizm Acentesi",
    description:
      "Tur ve rezervasyon takvimini, bayi/komisyon hesaplarını ve TURSAB bildirimlerini tek panelden yürütün.",
    longDescription:
      "Rezervasyon bir yerde, bayi komisyonu başka bir deftede, TURSAB bildirimi ayrı bir süreçte — Turizm Acentesi Paneli bu üçünü tur bazında tek ekranda birleştirmeyi hedefliyor.",
    features: [
      "Rezervasyon ve tur takvimi",
      "Bayi / komisyon yönetimi",
      "TURSAB uyum raporları",
    ],
    modules: [
      "Rezervasyon ve tur takvimi",
      "Bayi / komisyon yönetimi",
      "TURSAB uyum raporları",
      "Müşteri bazlı tahsilat takibi",
    ],
    iconBg: "#F0FDF4",
    iconStroke: "#16A34A",
    icon: (
      <>
        <circle cx="12" cy="12" r="10"></circle>
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
      </>
    ),
  },
  {
    slug: "oto-tamir",
    name: "Oto Tamir",
    description:
      "İş emirlerini, randevu takvimini ve yedek parça stoğunuzu servis geçmişiyle birlikte takip edin.",
    longDescription:
      "Hangi aracın hangi iş emrinde olduğu, hangi parçanın stokta kaldığı, aracın daha önce ne zaman geldiği — Oto Tamir Paneli bunları tek bir servis dosyası üzerinden takip edecek şekilde planlanıyor.",
    features: [
      "İş emri ve randevu takibi",
      "Yedek parça stok yönetimi",
      "Servis geçmişi ve garanti takibi",
    ],
    modules: [
      "İş emri ve randevu takibi",
      "Yedek parça stok yönetimi",
      "Servis geçmişi ve garanti takibi",
      "Plaka bazlı araç kartı",
    ],
    iconBg: "#FAF5FF",
    iconStroke: "#9333EA",
    icon: (
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"></path>
    ),
  },
];

export function getSector(slug: string): SectorInfo | undefined {
  return SECTORS.find((s) => s.slug === slug);
}
