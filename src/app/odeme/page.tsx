import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { readPlanPricing } from "@/lib/plan-pricing-store";
import { OdemeForm } from "./_components/OdemeForm";
import { getSession } from "@/lib/auth";
import { isKayitRolu } from "@/lib/roles";
import { paytrHazirMi } from "@/lib/paytr-ayar";

// Fiyatlar her istekte src/data/plan-pricing.json'dan (bkz. plan-pricing-store.ts)
// okunur; Kurucu Paneli'nden yapılan bir fiyat güncellemesi burada da sayfa
// yenilendiğinde anında görünür.
export const dynamic = "force-dynamic";

const PLAN_SLUG_TO_NAME = {
  baslangic: "Başlangıç",
  profesyonel: "Profesyonel",
} as const;

type PlanSlug = keyof typeof PLAN_SLUG_TO_NAME;

function resolvePlanSlug(value: string | undefined): PlanSlug {
  return value === "profesyonel" ? "profesyonel" : "baslangic";
}

export default async function OdemePage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan: planParam } = await searchParams;
  const planSlug = resolvePlanSlug(planParam);
  const planName = PLAN_SLUG_TO_NAME[planSlug];

  const [planPricing, session, paytrHazir] = await Promise.all([readPlanPricing(), getSession(), paytrHazirMi()]);
  const girisli = Boolean(session && !session.isKurucu && isKayitRolu(session.role));
  const plan =
    planPricing.find((p) => p.plan === planName && !p.custom) ??
    planPricing.find((p) => !p.custom) ??
    planPricing[0];

  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />
      <div className="flex flex-1 justify-center bg-background px-4 py-14">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <Link
              href="/fiyatlandirma"
              className="text-xs font-semibold text-primary hover:underline"
            >
              ← Planlara geri dön
            </Link>
            <h1 className="mt-3 text-xl font-bold text-foreground">
              Aboneliğini Başlat
            </h1>
            <p className="mt-1 text-sm text-muted-text">
              Ödeme sıklığını seç, toplam tutarı gör ve devam et.
            </p>
          </div>
          <OdemeForm plan={plan} planSlug={planSlug} girisli={girisli} paytrHazir={paytrHazir} />
        </div>
      </div>
      <PublicFooter />
    </div>
  );
}
