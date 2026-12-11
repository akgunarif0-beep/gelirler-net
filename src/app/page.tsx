import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { HeroPreview } from "@/components/public/HeroPreview";
import { readPlanPricing } from "@/lib/plan-pricing-store";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

const SECTORS: {
  name: string;
  iconBg: string;
  stroke: string;
  icon: React.ReactNode;
}[] = [
  {
    name: "Mükellef",
    iconBg: "bg-[#EFF6FF]",
    stroke: "#3B82F6",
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
  },
  {
    name: "SMMM",
    iconBg: "bg-[#F0FDFA]",
    stroke: "#0D9488",
    icon: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
        <polyline points="14 2 14 8 20 8"></polyline>
      </>
    ),
  },
  {
    name: "YMM",
    iconBg: "bg-[#F0FDFA]",
    stroke: "#0D9488",
    icon: (
      <>
        <path d="M9 11l3 3L22 4"></path>
        <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
      </>
    ),
  },
  {
    name: "Kuyumcu",
    iconBg: "bg-[#FFF7ED]",
    stroke: "#EA580C",
    icon: (
      <>
        <path d="M6 3h12l4 6-10 12L2 9z"></path>
        <path d="M11 3 8 9l4 12 4-12-3-6"></path>
        <path d="M2 9h20"></path>
      </>
    ),
  },
  {
    name: "Dövizci",
    iconBg: "bg-[#EEF2FF]",
    stroke: "#4F46E5",
    icon: (
      <>
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.5-2.5 2-2.5 4"></path>
        <line x1="12" y1="16" x2="12" y2="16.5"></line>
      </>
    ),
  },
  {
    name: "Doktor",
    iconBg: "bg-[#ECFDF5]",
    stroke: "#059669",
    icon: (
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.29 1.51 4.04 3 5.5l7 7z"></path>
    ),
  },
  {
    name: "Avukat",
    iconBg: "bg-[#F5F3FF]",
    stroke: "#7C3AED",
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
    name: "Hal",
    iconBg: "bg-[#FFFBEB]",
    stroke: "#D97706",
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
    name: "Oto Kiralama",
    iconBg: "bg-[#EFF6FF]",
    stroke: "#2563EB",
    icon: (
      <>
        <path d="M5 17h14M5 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm14 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"></path>
        <path d="M3 17V9l2-5h10l4 5h2v8"></path>
      </>
    ),
  },
  {
    name: "Turizm Acentesi",
    iconBg: "bg-[#F0FDF4]",
    stroke: "#16A34A",
    icon: (
      <>
        <circle cx="12" cy="12" r="10"></circle>
        <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"></polygon>
      </>
    ),
  },
  {
    name: "Oto Tamir",
    iconBg: "bg-[#FAF5FF]",
    stroke: "#9333EA",
    icon: (
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"></path>
    ),
  },
];

const FEATURES = [
  {
    iconBg: "bg-[#EFF6FF]",
    stroke: "#1E40AF",
    title: "Mükellef & Ekosistem Yönetimi",
    desc: "Mükellef portföyünüzü, ekibinizi ve tüm hesap türlerini tek merkezden yönetin; kim neyi ne zaman yapacak görün.",
    icon: (
      <>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
        <circle cx="9" cy="7" r="4"></circle>
        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
      </>
    ),
  },
  {
    iconBg: "bg-[#ECFDF5]",
    stroke: "#059669",
    title: "Resmi Entegrasyonlar",
    desc: "SGK, GİB e-Beyanname, e-Fatura/e-Arşiv, e-Tebligat ve e-Defter süreçlerinizi tek ekrandan takip edin.",
    icon: (
      <>
        <path d="M9 12l2 2 4-4"></path>
        <path d="M12 3a9 9 0 1 0 9 9c0-1.5-.4-3-1-4"></path>
      </>
    ),
  },
  {
    iconBg: "bg-[#FFF7ED]",
    stroke: "#EA580C",
    title: "10+ Sektörel Panel",
    desc: "Kuyumcudan oto tamire, doktordan turizm acentesine kadar her iş koluna özel hazır panel şablonları.",
    icon: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5"></rect>
        <rect x="14" y="3" width="7" height="7" rx="1.5"></rect>
        <rect x="3" y="14" width="7" height="7" rx="1.5"></rect>
        <rect x="14" y="14" width="7" height="7" rx="1.5"></rect>
      </>
    ),
  },
];

const STEPS = [
  {
    n: 1,
    title: "Rolünüzü seçin",
    desc: "SMMM/YMM ofisi, kurucu ekibi ya da sektörel bir işletme olarak hesabınızı oluşturun.",
  },
  {
    n: 2,
    title: "Ekibinizi ve mükelleflerinizi ekleyin",
    desc: "Mevcut mükellef/müşteri listenizi içe aktarın, ekip üyelerinize yetki tanımlayın.",
  },
  {
    n: 3,
    title: "Panelinizi kullanmaya başlayın",
    desc: "Beyanname, fatura ve raporlarınızı tek ekrandan yönetin; ekibiniz anlık olarak senkron kalsın.",
  },
];

const STATS = [
  { value: "2.184", label: "Toplam Kullanıcı", color: "text-white" },
  { value: "1.940", label: "Aktif Lisans", color: "text-[#34D399]" },
  { value: "₺486.200", label: "Aylık İşlem Hacmi", color: "text-white" },
  { value: "%98", label: "Kullanıcı Memnuniyeti", color: "text-white" },
];

const TESTIMONIALS = [
  {
    quote:
      "E-Fatura ve SGK süreçlerini tek yerden takip etmek ofisimizdeki iş yükünü ciddi şekilde azalttı.",
    initials: "EK",
    avatarBg: "bg-primary",
    name: "Elif Kaya",
    company: "Kaya Mali Müşavirlik",
  },
  {
    quote:
      "Kuyumcu paneli tam sektörümüze göre kurgulanmış — kur takibi ve stok yönetimi artık çok daha kolay.",
    initials: "AD",
    avatarBg: "bg-[#EA580C]",
    name: "Ayşe Demir",
    company: "Demir Kuyumculuk",
  },
  {
    quote:
      "Kurucu paneli sayesinde bağlı ofislerin lisans ve faturalama durumunu tek ekrandan görüyoruz.",
    initials: "MA",
    avatarBg: "bg-[#0D9488]",
    name: "Mehmet Aydın",
    company: "Aydın SMMM",
  },
];

const FAQS = [
  {
    q: "gelirler.net kimler için uygun?",
    a: "SMMM ve YMM ofisleri, bu ofislerin bağlı olduğu ekosistemi yöneten kurucu ekipler ve kuyumcu, dövizci, doktor, avukat gibi sektörel işletmeler için tasarlandı.",
  },
  {
    q: "SGK, e-Fatura gibi resmi sistemlerle entegre mi?",
    a: "Evet, SGK e-Bildirge, GİB e-Beyanname, e-Fatura/e-Arşiv, e-Tebligat ve e-Defter ile entegre çalışacak şekilde geliştiriliyor.",
  },
  {
    q: "Ücretsiz deneme süresi var mı?",
    a: "Evet, kredi kartı bilgisi istemeden hesabınızı 7 gün boyunca ücretsiz deneyebilirsiniz.",
  },
  {
    q: "Verilerim güvende mi?",
    a: "Tüm veriler şifrelenerek saklanır, KVKK'ya uygun şekilde işlenir ve düzenli olarak yedeklenir.",
  },
  {
    q: "Planımı sonradan değiştirebilir miyim?",
    a: "Evet, planınızı istediğiniz zaman yükseltebilir veya düşürebilirsiniz; fark bir sonraki fatura döneminde yansıtılır.",
  },
];

export default async function HomePage() {
  const planPricing = await readPlanPricing();
  const baslangic = planPricing.find((p) => p.plan === "Başlangıç") ?? planPricing[0];
  const profesyonel = planPricing.find((p) => p.plan === "Profesyonel") ?? planPricing[1];

  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 left-1/2 h-[520px] w-[1100px] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
          style={{
            background:
              "radial-gradient(closest-side, rgba(59,130,246,0.16), rgba(236,253,245,0.12) 60%, transparent)",
          }}
        ></div>
        <div className="relative mx-auto flex w-full max-w-[1240px] flex-col items-center gap-12 px-6 py-16 lg:flex-row lg:gap-12 lg:px-16 lg:py-[84px] lg:pb-[68px]">
        <div className="flex flex-1 flex-col gap-6">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
            SMMM Ofisleri ve Sektörel İşletmeler İçin
          </div>
          <h1 className="text-[38px] font-bold leading-[1.14] tracking-[-0.5px] text-foreground sm:text-[50px]">
            Ofisinizi ve tüm
            <br />
            ekosisteminizi tek
            <br />
            panelden yönetin.
          </h1>
          <p className="max-w-[500px] text-[18px] leading-[1.6] text-[#475569]">
            SMMM ve YMM ofisleri için mükellef yönetimi, SGK/vergi/e-fatura
            işlemleri; kuyumcudan doktora, avukattan oto kiralamaya kadar
            10&apos;dan fazla sektör için özel paneller — hepsi tek bir
            ekosistemde.
          </p>
          <div className="mt-2 flex flex-wrap gap-3.5">
            <Link
              href="/kayit-ol"
              className="rounded-[10px] bg-primary px-7 py-[15px] text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              Ücretsiz Başla
            </Link>
            <Link
              href="/giris"
              className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-7 py-[15px] text-base font-semibold text-primary transition-colors hover:border-primary"
            >
              Paneli İncele
            </Link>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-[18px] text-[13px] text-muted-text">
            <span className="flex items-center gap-1.5">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#059669"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              Kredi kartı gerekmez
            </span>
            <span className="flex items-center gap-1.5">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#059669"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              2 dakikada kurulum
            </span>
          </div>
        </div>

        {/* Hero visual: rotating sector-panel preview */}
        <div className="flex flex-1 justify-center">
          <HeroPreview />
        </div>
        </div>
      </section>

      {/* TRUST ROW */}
      <section className="px-6 pb-16 text-center lg:px-16">
        <div className="mb-[22px] text-[13px] font-semibold tracking-[0.4px] text-[#94A3B8]">
          500&apos;DEN FAZLA SMMM OFİSİ VE SEKTÖREL İŞLETME TARAFINDAN
          GÜVENİLİYOR
        </div>
        <div className="flex flex-wrap justify-center gap-8 lg:gap-14">
          <div className="text-xl font-bold text-[#CBD5E1]">Aydın SMMM</div>
          <div className="text-xl font-bold text-[#CBD5E1]">
            Kaya Mali Müşavirlik
          </div>
          <div className="text-xl font-bold text-[#CBD5E1]">
            Demir Kuyumculuk
          </div>
          <div className="text-xl font-bold text-[#CBD5E1]">Öz Döviz</div>
          <div className="text-xl font-bold text-[#CBD5E1]">
            YMM Danışmanlık
          </div>
        </div>
      </section>

      {/* SEKTÖRLER */}
      <section id="sektorler" className="scroll-mt-[76px] px-6 pb-20 lg:px-16">
        <div className="mb-8 flex flex-col items-start justify-between gap-4 lg:flex-row lg:items-end">
          <div className="max-w-[560px]">
            <h2 className="mb-3 text-[28px] font-bold text-foreground sm:text-[34px]">
              Her sektöre özel panel
            </h2>
            <p className="text-base leading-[1.6] text-muted-text">
              Mesleki mevzuata ve iş akışına göre tasarlanmış, hazır sektörel
              paneller.
            </p>
          </div>
          <Link
            href="/kategoriler"
            className="whitespace-nowrap text-[15px] font-semibold text-primary"
          >
            Tüm Sektörleri Gör →
          </Link>
        </div>
        {/* Sabit sütun sayılı grid yerine ortalanmış, içeriğe göre genişleyen
            "chip" satırı: kart genişliği isim uzunluğuna göre belirlendiği
            için metin asla alt satıra kaymaz, ve son satırda eksik kart
            sayısı ne olursa olsun (11 sektör asal sayı olduğundan hiçbir
            sabit sütun sayısı satırları tam dolduramaz) o satır ortalanır —
            böylece sağda boşlukta kalan "yarım satır" görüntüsü oluşmaz. */}
        <div className="flex flex-wrap justify-center gap-3">
          {SECTORS.map((sector) => (
            <Link
              key={sector.name}
              href="/giris"
              className="group flex items-center gap-2.5 rounded-full border border-border bg-card py-2 pl-2 pr-5 no-underline transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_14px_28px_-20px_rgba(30,64,175,0.35)]"
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${sector.iconBg}`}
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={sector.stroke}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {sector.icon}
                </svg>
              </div>
              <span className="whitespace-nowrap text-[14px] font-bold text-foreground">
                {sector.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section id="ozellikler" className="scroll-mt-[76px] px-6 pb-20 lg:px-16">
        <div className="mx-auto mb-12 max-w-[640px] text-center">
          <h2 className="mb-3.5 text-[28px] font-bold text-foreground sm:text-[34px]">
            Neden gelirler.net?
          </h2>
          <p className="text-base leading-[1.6] text-muted-text">
            Dağınık tablolar ve WhatsApp mesajları yerine, mükelleflerinizi ve
            resmi süreçlerinizi tek panelde birleştirin.
          </p>
        </div>
        <div className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-border bg-card p-8"
            >
              <div
                className={`mb-5 flex h-[46px] w-[46px] items-center justify-center rounded-xl ${feature.iconBg}`}
              >
                <svg
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke={feature.stroke}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {feature.icon}
                </svg>
              </div>
              <h3 className="mb-2.5 text-lg font-bold text-foreground">
                {feature.title}
              </h3>
              <p className="text-[15px] leading-[1.6] text-muted-text">
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
        <div className="text-center">
          <Link
            href="/ozellikler"
            className="text-[15px] font-semibold text-primary"
          >
            Tüm Özellikleri İncele →
          </Link>
        </div>
      </section>

      {/* NASIL ÇALIŞIR */}
      <section
        id="nasil-calisir"
        className="scroll-mt-[76px] bg-card px-6 pb-20 lg:px-16"
      >
        <div className="py-16">
          <div className="mx-auto mb-12 max-w-[600px] text-center">
            <h2 className="mb-3.5 text-[28px] font-bold text-foreground sm:text-[34px]">
              Nasıl çalışır?
            </h2>
            <p className="text-base leading-[1.6] text-muted-text">
              3 adımda ofisinizi veya işletmenizi gelirler.net&apos;e taşıyın.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.n} className="flex flex-col gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-base font-bold text-white">
                  {step.n}
                </div>
                <h3 className="text-[17px] font-bold text-foreground">
                  {step.title}
                </h3>
                <p className="text-[14.5px] leading-[1.6] text-muted-text">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STATS BAND */}
      <section className="bg-sidebar px-6 py-14 lg:px-16">
        <div className="grid grid-cols-2 gap-6 text-center sm:grid-cols-4">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <div className={`text-[28px] font-bold sm:text-[34px] ${stat.color}`}>
                {stat.value}
              </div>
              <div className="mt-1.5 text-sm text-[#94A3B8]">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="px-6 py-20 lg:px-16">
        <div className="mx-auto mb-12 max-w-[600px] text-center">
          <h2 className="text-[28px] font-bold text-foreground sm:text-[34px]">
            Kullanıcılarımız ne diyor?
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.name}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-7"
            >
              <div className="flex gap-0.5 text-[#F59E0B]">★★★★★</div>
              <p className="text-[14.5px] leading-[1.6] text-[#334155]">
                &quot;{t.quote}&quot;
              </p>
              <div className="mt-auto flex items-center gap-2.5">
                <div
                  className={`flex h-[34px] w-[34px] items-center justify-center rounded-full text-xs font-bold text-white ${t.avatarBg}`}
                >
                  {t.initials}
                </div>
                <div>
                  <div className="text-[13.5px] font-bold text-foreground">
                    {t.name}
                  </div>
                  <div className="text-[12.5px] text-muted-text">
                    {t.company}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FİYATLANDIRMA */}
      <section id="fiyatlandirma" className="scroll-mt-[76px] px-6 pb-20 lg:px-16">
        <div className="mx-auto mb-12 max-w-[600px] text-center">
          <h2 className="mb-3.5 text-[28px] font-bold text-foreground sm:text-[34px]">
            Basit, şeffaf fiyatlandırma
          </h2>
          <p className="text-base leading-[1.6] text-muted-text">
            Ofis büyüklüğünüze göre ölçeklenen planlar; istediğiniz zaman
            yükseltin.
          </p>
        </div>
        <div className="mx-auto grid max-w-[1040px] grid-cols-1 gap-6 sm:grid-cols-3">
          {/* Başlangıç */}
          <div className="flex flex-col gap-[18px] rounded-[18px] border border-border bg-card p-8">
            <div>
              <div className="mb-1.5 text-[15px] font-bold text-foreground">
                Başlangıç
              </div>
              <div className="text-[13px] text-muted-text">
                1-3 kullanıcı için
              </div>
            </div>
            <div className="text-[32px] font-bold text-foreground">
              {formatCurrency(baslangic.monthly)}
              <span className="text-sm font-medium text-muted-text"> / ay</span>
            </div>
            <ul className="flex flex-col gap-2.5">
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ Temel modüller
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ E-posta destek
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ 1 sektörel panel
              </li>
            </ul>
            <Link
              href="/kayit-ol"
              className="rounded-[10px] border-[1.5px] border-border py-3 text-center text-[14.5px] font-semibold text-foreground"
            >
              Başla
            </Link>
          </div>

          {/* Profesyonel (popular) */}
          <div className="flex flex-col gap-[18px] rounded-[18px] border-2 border-primary bg-card p-8 shadow-[0_20px_44px_-24px_rgba(30,64,175,0.4)]">
            <div className="flex items-center justify-between">
              <div className="text-[15px] font-bold text-foreground">
                Profesyonel
              </div>
              <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white">
                En Popüler
              </span>
            </div>
            <div className="text-[13px] text-muted-text">
              4-10 kullanıcı için
            </div>
            <div className="text-[32px] font-bold text-foreground">
              {formatCurrency(profesyonel.monthly)}
              <span className="text-sm font-medium text-muted-text"> / ay</span>
            </div>
            <ul className="flex flex-col gap-2.5">
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ Tüm modüller
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ Öncelikli destek
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ Sınırsız sektörel panel
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ Resmi entegrasyonlar
              </li>
            </ul>
            <Link
              href="/kayit-ol"
              className="rounded-[10px] bg-primary py-3 text-center text-[14.5px] font-semibold text-white"
            >
              Başla
            </Link>
          </div>

          {/* Kurumsal */}
          <div className="flex flex-col gap-[18px] rounded-[18px] border border-border bg-card p-8">
            <div>
              <div className="mb-1.5 text-[15px] font-bold text-foreground">
                Kurumsal
              </div>
              <div className="text-[13px] text-muted-text">
                10+ kullanıcı için
              </div>
            </div>
            <div className="text-[26px] font-bold text-foreground">
              Özel Fiyatlandırma
            </div>
            <ul className="flex flex-col gap-2.5">
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ Tüm modüller
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ Özel entegrasyon
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ SLA garantisi
              </li>
              <li className="flex items-start gap-2.5 text-sm text-[#334155]">
                ✓ Özel hesap yöneticisi
              </li>
            </ul>
            <Link
              href="/iletisim?konu=kurumsal"
              className="rounded-[10px] border-[1.5px] border-border py-3 text-center text-[14.5px] font-semibold text-foreground"
            >
              Bize Ulaşın
            </Link>
          </div>
        </div>
        <div className="mt-8 text-center">
          <Link
            href="/fiyatlandirma"
            className="text-[15px] font-semibold text-primary"
          >
            Tüm Planları Karşılaştır →
          </Link>
        </div>
      </section>

      {/* SSS */}
      <section id="sss" className="scroll-mt-[76px] bg-card px-6 pb-20 lg:px-16">
        <div className="mx-auto max-w-[760px] py-16">
          <h2 className="mb-8 text-center text-[28px] font-bold text-foreground sm:text-[34px]">
            Sıkça Sorulan Sorular
          </h2>
          {FAQS.map((faq, idx) => (
            <div
              key={faq.q}
              className={`py-[22px] ${
                idx !== FAQS.length - 1 ? "border-b border-border" : ""
              }`}
            >
              <h3 className="mb-2 text-base font-bold text-foreground">
                {faq.q}
              </h3>
              <p className="text-[14.5px] leading-[1.6] text-muted-text">
                {faq.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-6 py-[72px] text-center lg:px-16">
        <h2 className="mb-4 text-2xl font-bold text-foreground sm:text-[30px]">
          Ofisinizi bugün gelirler.net&apos;e taşıyın
        </h2>
        <p className="mb-7 text-base text-muted-text">
          Kurulum 2 dakika sürer, kredi kartı bilgisi istemiyoruz.
        </p>
        <Link
          href="/kayit-ol"
          className="inline-block rounded-[10px] bg-primary px-8 py-4 text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          Ücretsiz Hesap Oluştur
        </Link>
      </section>

      <PublicFooter />
    </div>
  );
}
