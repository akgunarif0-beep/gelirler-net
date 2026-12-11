import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { ROLES } from "@/lib/auth";
import { SECTORS, type SectorInfo } from "@/lib/sektorler";

function isImplemented(slug: SectorInfo["slug"]) {
  return ROLES.find((r) => r.slug === slug)?.implemented ?? false;
}

export default function KategorilerPage() {
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      {/* HERO */}
      <section className="px-8 pb-14 pt-[72px] text-center lg:px-16">
        <div className="mx-auto flex max-w-[700px] flex-col items-center gap-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
            10+&apos;dan Fazla Sektörel Panel
          </div>
          <h1 className="m-0 text-[42px] leading-[1.18] font-bold tracking-[-0.4px] text-foreground">
            Her sektöre özel, hazır bir panel
          </h1>
          <p className="m-0 max-w-[620px] text-[17px] leading-[1.65] text-[#475569]">
            SMMM ve YMM ofislerinden kuyumcuya, dövizciden doktora kadar her
            meslek grubunun kendi mevzuatına ve iş akışına göre tasarlanmış,
            kutudan çıktığı gibi kullanılabilen paneller. Aşağıdan sektörünüzü
            seçin ve panelinizi inceleyin.
          </p>
        </div>
      </section>

      {/* SEKTÖRLER GRID */}
      <section className="px-8 pb-[88px] lg:px-16">
        <div className="mx-auto mb-11 max-w-[640px] text-center">
          <h2 className="m-0 mb-3 text-[32px] font-bold text-foreground">
            Tüm Sektörler
          </h2>
          <p className="m-0 text-[15.5px] leading-[1.6] text-muted-text">
            Her kart, o meslek grubunun günlük işleyişine göre kurgulanmış
            modülleri gösterir.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SECTORS.map((sector) => {
            const implemented = isImplemented(sector.slug);

            return (
              <Link
                key={sector.slug}
                href={`/kategoriler/${sector.slug}`}
                className="flex flex-col rounded-2xl border border-border bg-card p-[26px] no-underline transition-colors hover:border-primary hover:shadow-[0_18px_34px_-24px_rgba(30,64,175,0.35)]"
              >
                <div
                  className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-[11px]"
                  style={{ background: sector.iconBg }}
                >
                  <svg
                    width="21"
                    height="21"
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
                <div className="mb-2 text-[17px] font-bold text-foreground">
                  {sector.name}
                </div>
                <p className="mb-3.5 text-[13.5px] leading-[1.6] text-muted-text">
                  {sector.description}
                </p>
                <ul className="m-0 mb-4 flex list-none flex-col gap-2 p-0">
                  {sector.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-start gap-2.5 text-sm text-[#334155]"
                    >
                      ✓ {feature}
                    </li>
                  ))}
                </ul>
                {implemented ? (
                  <span className="mt-auto text-sm font-semibold text-primary">
                    Paneli İncele →
                  </span>
                ) : (
                  <span className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-full bg-muted-bg px-2.5 py-1 text-xs font-semibold text-muted-text">
                    Yakında — Detayları Gör →
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* CTA: SEKTÖRÜNÜZÜ BULAMADINIZ MI */}
      <section className="border-y border-border bg-card px-8 py-[72px] text-center lg:px-16">
        <h2 className="m-0 mb-4 text-[30px] font-bold text-foreground">
          Sektörünüzü bulamadınız mı?
        </h2>
        <p className="mx-auto m-0 mb-7 max-w-[520px] text-base text-muted-text">
          Listede olmayan bir iş kolundansınız diye endişelenmeyin — temel
          modüller her sektöre uyarlanabilir, size özel bir panel için bize
          ulaşın.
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
      </section>

      <PublicFooter />
    </div>
  );
}
