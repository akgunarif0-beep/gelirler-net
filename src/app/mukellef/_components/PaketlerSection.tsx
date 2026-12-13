import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import type { PlanPricing } from "@/lib/mock-data";
import { PLAN_ACIKLAMALARI, PLAN_OZELLIKLERI } from "@/lib/plan-ozellikleri";
import { TRIAL_DAYS } from "@/lib/lisans";
import { cn } from "@/lib/utils";

const tl = (n: number) => `₺${n.toLocaleString("tr-TR", { maximumFractionDigits: 2 })}`;
const tarih = (iso: string | null) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" });
};

/**
 * Mükellef paneli > Paketler. Fiyatlar, Kurucu Paneli'nde yayımlanan
 * (plan_pricing tablosu) fiyatlardır; aktif plan ve süre kullanıcının
 * lisans kaydından gelir.
 */
export function PaketlerSection({
  fiyatlar,
  aktifPlan,
  lisansBitis,
  denemeBaslangic,
}: {
  fiyatlar: PlanPricing[];
  aktifPlan: string | null;
  lisansBitis: string | null;
  denemeBaslangic: string | null;
}) {
  const simdi = new Date();
  const lisansli = lisansBitis ? new Date(lisansBitis) > simdi : false;
  const denemeBitis = denemeBaslangic
    ? new Date(new Date(denemeBaslangic).getTime() + TRIAL_DAYS * 86_400_000).toISOString()
    : null;
  const mevcut = lisansli ? aktifPlan : null;

  return (
    <div className="@container flex flex-col gap-5">
      <PageHeading title="Paketler" subtitle="Aboneliğinizi görüntüleyin ve planınızı yönetin" />

      <Card className="flex flex-col gap-3 @lg:flex-row @lg:items-center @lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles size={20} />
          </div>
          <div>
            <span className="block text-sm font-bold text-foreground">
              {lisansli ? `Aktif Paket: ${aktifPlan ?? "Lisanslı"}` : "Deneme Sürümü"}
            </span>
            <span className="text-xs text-muted-text">
              {lisansli
                ? `Lisans bitiş tarihi: ${tarih(lisansBitis)}`
                : denemeBitis
                  ? `Deneme süresi ${tarih(denemeBitis)} tarihinde ${new Date(denemeBitis) > simdi ? "sona erecek" : "sona erdi"}`
                  : `${TRIAL_DAYS} günlük deneme`}
            </span>
          </div>
        </div>
        <Link
          href="/lisans-satin-al"
          className="w-fit rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          {lisansli ? "Lisansı Uzat" : "Lisans Satın Al"}
        </Link>
      </Card>

      <SectionLabel>PLANLAR</SectionLabel>
      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3 lg:gap-5">
        {(["Başlangıç", "Profesyonel", "Kurumsal"] as const).map((ad) => {
          const f = fiyatlar.find((p) => p.plan === ad);
          const ozel = !f || f.custom || !f.monthly;
          const secili = mevcut === ad;
          return (
            <div
              key={ad}
              className={cn(
                "flex flex-col gap-4 rounded-2xl border bg-card p-6",
                secili ? "border-2 border-primary shadow-[0_20px_44px_-24px_rgba(30,64,175,0.4)]" : "border-border",
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-base font-bold text-foreground">{ad}</span>
                {secili ? (
                  <span className="whitespace-nowrap rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white">Mevcut Plan</span>
                ) : null}
              </div>
              <span className="text-xs text-muted-text">{PLAN_ACIKLAMALARI[ad]}</span>
              <div>
                {ozel ? (
                  <span className="text-xl font-bold leading-tight text-foreground">Özel Fiyatlandırma</span>
                ) : (
                  <>
                    <span className="text-[28px] font-bold text-foreground">{tl(f.monthly)}</span>
                    <span className="text-sm font-medium text-muted-text"> / ay</span>
                    {f.yearlyMonthly ? (
                      <span className="block text-xs text-muted-text">
                        Yıllık ödemede aylık {tl(f.yearlyMonthly)} (yıllık {tl(f.yearlyMonthly * 12)})
                      </span>
                    ) : null}
                  </>
                )}
              </div>
              {secili ? (
                <span className="rounded-lg border border-border py-2.5 text-center text-sm font-semibold text-muted-text">
                  Kullanımda
                </span>
              ) : (
                <Link
                  href={ozel ? "/iletisim" : "/lisans-satin-al"}
                  className="rounded-lg bg-primary py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
                >
                  {ozel ? "Bize Ulaşın" : "Bu Plana Geç"}
                </Link>
              )}
              <div className="h-px bg-border" />
              <ul className="flex flex-col gap-2.5">
                {PLAN_OZELLIKLERI[ad].map((o) => (
                  <li key={o} className="flex items-start gap-2 text-sm text-foreground">
                    <Check size={14} className="mt-0.5 shrink-0 text-success" />
                    {o}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
