import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { ROLES } from "@/lib/auth";
import { SECTORS, getSector, type SectorInfo } from "@/lib/sektorler";

export function generateStaticParams() {
  return SECTORS.map((s) => ({ slug: s.slug }));
}

function isImplemented(slug: SectorInfo["slug"]) {
  return ROLES.find((r) => r.slug === slug)?.implemented ?? false;
}

export default async function SektorDetayPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const sector = getSector(slug);
  if (!sector) notFound();

  const implemented = isImplemented(sector.slug);
  const otherSectors = SECTORS.filter((s) => s.slug !== sector.slug);

  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      {/* BREADCRUMB */}
      <div className="px-8 pt-6 text-[13px] text-muted-text lg:px-16">
        <Link href="/" className="hover:text-primary">
          Ana sayfa
        </Link>
        <span className="mx-1.5">/</span>
        <Link href="/kategoriler" className="hover:text-primary">
          Sektörler
        </Link>
        <span className="mx-1.5">/</span>
        <span className="font-medium text-foreground">{sector.name}</span>
      </div>

      {/* HERO */}
      <section className="px-8 pb-10 pt-8 lg:px-16">
        <div className="mx-auto flex max-w-[760px] flex-col items-center gap-5 text-center">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-2xl"
            style={{ background: sector.iconBg }}
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 24 24"
              fill="none"
              stroke={sector.iconStroke}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {sector.icon}
            </svg>
          </div>
          {!implemented ? (
            <span className="rounded-full bg-warning-bg-strong px-3 py-1 text-xs font-semibold text-warning-text">
              Yakında
            </span>
          ) : null}
          <h1 className="text-[36px] font-bold leading-[1.15] text-foreground">
            {sector.name} için gelirler.net
          </h1>
          <p className="max-w-[620px] text-[16px] leading-relaxed text-muted-text">
            {sector.longDescription}
          </p>
        </div>
      </section>

      {implemented && sector.caseStudy ? (
        <section className="border-y border-border bg-card px-8 py-16 lg:px-16">
          <div className="mx-auto max-w-[920px]">
            <div className="mb-8 text-center">
              <div className="text-base font-bold text-foreground">
                {sector.caseStudy.companyName}
              </div>
              <div className="text-[13px] text-muted-text">
                {sector.caseStudy.companyMeta}
              </div>
            </div>
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-border bg-background p-5">
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.5px] text-muted-text">
                  Önceden
                </div>
                <p className="text-[14.5px] leading-relaxed text-[#334155]">
                  {sector.caseStudy.before}
                </p>
              </div>
              <div className="rounded-2xl border border-[#A7F3D0] bg-success-bg p-5">
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.5px] text-success-text">
                  Şimdi
                </div>
                <p className="text-[14.5px] leading-relaxed text-success-text">
                  {sector.caseStudy.after}
                </p>
              </div>
            </div>
            <div className="mb-8 rounded-2xl border border-border bg-background p-6 text-center">
              <p className="mx-auto max-w-[600px] text-[16px] font-medium leading-relaxed text-foreground">
                &ldquo;{sector.caseStudy.quote}&rdquo;
              </p>
              <div className="mt-3 text-[13px] font-semibold text-foreground">
                {sector.caseStudy.quotePerson}
              </div>
              <div className="text-[12.5px] text-muted-text">
                {sector.caseStudy.quoteRole}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {sector.caseStudy.stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-border bg-background px-4 py-5 text-center"
                >
                  <div className="text-[22px] font-bold text-primary">
                    {stat.value}
                  </div>
                  <div className="text-[12.5px] text-muted-text">
                    {stat.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section className="border-y border-border bg-card px-8 py-16 lg:px-16">
          <div className="mx-auto max-w-[640px] rounded-2xl border border-[#FDE68A] bg-warning-bg-strong p-7 text-center">
            <h2 className="mb-2.5 text-lg font-bold text-foreground">
              {sector.name} Paneli geliştirme aşamasında
            </h2>
            <p className="text-[14.5px] leading-relaxed text-[#475569]">
              Bu sektör için panel henüz kullanıma açılmadı. Aşağıdaki modül
              listesi, panel yayınlandığında neler sunacağımızı gösterir —
              yayına alındığında haberdar olmak isterseniz bize ulaşabilirsiniz.
            </p>
          </div>
        </section>
      )}

      {/* MODÜLLER */}
      <section className="px-8 py-16 lg:px-16">
        <div className="mx-auto max-w-[760px]">
          <h2 className="mb-6 text-center text-2xl font-bold text-foreground">
            {implemented ? "Kullanılan Modüller" : "Planlanan Modüller"}
          </h2>
          <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2">
            {sector.modules.map((m) => (
              <li
                key={m}
                className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-sm text-foreground"
              >
                <span className="text-success">✓</span> {m}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* DİĞER SEKTÖRLER */}
      <section className="border-t border-border bg-card px-8 py-16 lg:px-16">
        <h2 className="mb-6 text-center text-xl font-bold text-foreground">
          Diğer Sektörler
        </h2>
        <div className="mx-auto flex max-w-[900px] flex-wrap justify-center gap-2.5">
          {otherSectors.map((s) => (
            <Link
              key={s.slug}
              href={`/kategoriler/${s.slug}`}
              className="rounded-full border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
            >
              {s.name}
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="px-8 py-16 text-center lg:px-16">
        {implemented ? (
          <>
            <h2 className="mb-4 text-[28px] font-bold text-foreground">
              {sector.name} paneliniz 2 dakikada hazır
            </h2>
            <p className="mx-auto mb-7 max-w-[480px] text-base text-muted-text">
              7 gün ücretsiz deneyin, kredi kartı bilgisi istemiyoruz.
            </p>
            <div className="flex flex-col items-center justify-center gap-3.5 sm:flex-row">
              <Link
                href="/kayit-ol"
                className="rounded-[10px] bg-primary px-7 py-[15px] text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
              >
                Ücretsiz Hesap Oluştur
              </Link>
              <Link
                href="/iletisim"
                className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-7 py-[15px] text-base font-semibold text-primary"
              >
                Bize Ulaşın
              </Link>
            </div>
          </>
        ) : (
          <>
            <h2 className="mb-4 text-[28px] font-bold text-foreground">
              {sector.name} Paneli yayınlandığında haberdar olun
            </h2>
            <p className="mx-auto mb-7 max-w-[480px] text-base text-muted-text">
              Formu doldurun, bu panel kullanıma açıldığında size haber
              verelim.
            </p>
            <Link
              href="/iletisim?konu=sektor"
              className="rounded-[10px] bg-primary px-7 py-[15px] text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              Bize Ulaşın
            </Link>
          </>
        )}
      </section>

      <PublicFooter />
    </div>
  );
}
