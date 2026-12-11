import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { SECTORS } from "@/lib/sektorler";

/**
 * Yalnızca paneli canlıda olan (implemented) sektörlerin case study'lerini
 * gösteriyoruz — bkz. lib/sektorler.tsx üzerindeki açıklama ve lib/auth.ts
 * ROLES.implemented. Henüz geliştirme aşamasındaki sektörler için uydurma
 * bir "kullanan müşteri" yorumu eklemiyoruz.
 */
const CASE_STUDIES = SECTORS.filter((s) => s.caseStudy).map((s) => ({
  sektor: s.name,
  slug: s.slug,
  ...s.caseStudy!,
}));

const EK_YORUMLAR = [
  {
    quote:
      "E-Fatura ve SGK süreçlerini tek yerden takip etmek ofisimizdeki iş yükünü ciddi şekilde azalttı.",
    name: "Elif Kaya",
    company: "Kaya Mali Müşavirlik",
    initials: "EK",
    avatarBg: "bg-primary",
  },
  {
    quote:
      "Kurucu paneli sayesinde bağlı ofislerin lisans ve faturalama durumunu tek ekrandan görüyoruz.",
    name: "Mehmet Aydın",
    company: "Aydın SMMM",
    initials: "MA",
    avatarBg: "bg-[#0D9488]",
  },
];

export default function MusteriYorumlariPage() {
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      <section className="px-8 pb-14 pt-[72px] text-center lg:px-16">
        <div className="mx-auto flex max-w-[700px] flex-col items-center gap-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
            Müşteri Yorumları
          </div>
          <h1 className="m-0 text-[42px] leading-[1.18] font-bold tracking-[-0.4px] text-foreground">
            Bugün platformu kullananlar ne diyor?
          </h1>
          <p className="m-0 max-w-[620px] text-[17px] leading-[1.65] text-[#475569]">
            Aşağıdaki değerlendirmeler, panelleri bugün canlıda olan mükellef
            ve SMMM ofislerinden derlenmiştir.
          </p>
        </div>
      </section>

      {/* CASE STUDY KARTLARI */}
      <section className="border-y border-border bg-card px-8 py-16 lg:px-16">
        <div className="mx-auto flex max-w-[1000px] flex-col gap-6">
          {CASE_STUDIES.map((cs) => (
            <div
              key={cs.slug}
              className="flex flex-col gap-6 rounded-2xl border border-border bg-background p-7 lg:flex-row lg:items-center"
            >
              <div className="flex-1">
                <div className="mb-2 text-[13px] font-semibold uppercase tracking-wide text-muted-text">
                  {cs.sektor} · {cs.companyMeta}
                </div>
                <h3 className="m-0 mb-3 text-[19px] font-bold text-foreground">
                  {cs.companyName}
                </h3>
                <p className="m-0 mb-4 text-[15px] leading-[1.7] text-muted-text">
                  &quot;{cs.quote}&quot;
                </p>
                <div className="text-[14px] font-semibold text-foreground">
                  {cs.quotePerson}
                  <span className="ml-1.5 font-normal text-muted-text">
                    · {cs.quoteRole}
                  </span>
                </div>
              </div>
              <div className="flex shrink-0 flex-row gap-4 lg:w-[220px] lg:flex-col">
                {cs.stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="flex-1 rounded-xl border border-border bg-card px-4 py-3.5 text-center lg:text-left"
                  >
                    <div className="text-[20px] font-bold text-primary">
                      {stat.value}
                    </div>
                    <div className="text-[12.5px] text-muted-text">
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* KISA YORUMLAR */}
      <section className="px-8 py-16 lg:px-16">
        <div className="mx-auto mb-11 max-w-[640px] text-center">
          <h2 className="m-0 mb-3 text-[32px] font-bold text-foreground">
            Ofislerden kısa notlar
          </h2>
        </div>
        <div className="mx-auto grid max-w-[900px] grid-cols-1 gap-5 sm:grid-cols-2">
          {EK_YORUMLAR.map((t) => (
            <div
              key={t.name}
              className="rounded-2xl border border-border bg-card p-6"
            >
              <p className="m-0 mb-5 text-[15px] leading-[1.7] text-[#334155]">
                &quot;{t.quote}&quot;
              </p>
              <div className="flex items-center gap-3">
                <div
                  className={
                    "flex h-10 w-10 items-center justify-center rounded-full text-[13px] font-bold text-white " +
                    t.avatarBg
                  }
                >
                  {t.initials}
                </div>
                <div>
                  <div className="text-[14px] font-bold text-foreground">
                    {t.name}
                  </div>
                  <div className="text-[13px] text-muted-text">
                    {t.company}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-card px-8 py-[72px] text-center lg:px-16">
        <h2 className="m-0 mb-4 text-[30px] font-bold text-foreground">
          Siz de deneyimlerinizi görmek ister misiniz?
        </h2>
        <div className="flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <Link
            href="/kayit-ol"
            className="rounded-[10px] bg-primary px-7 py-[15px] text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Ücretsiz Hesap Oluştur
          </Link>
          <Link
            href="/kategoriler"
            className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-7 py-[15px] text-base font-semibold text-primary"
          >
            Tüm Sektörleri Gör
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
