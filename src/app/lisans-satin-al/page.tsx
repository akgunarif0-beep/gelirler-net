import { redirect } from "next/navigation";
import { getSession, getLisansDurumu, ROLES } from "@/lib/auth";
import { buildLicenseDefinitions } from "@/lib/mock-data";
import { readPlanPricing } from "@/lib/plan-pricing-store";
import { LisansSatinAlForm } from "./_components/LisansSatinAlForm";
import { paytrHazirMi } from "@/lib/paytr-ayar";

// Fiyatlar her istekte Supabase'den (bkz. plan-pricing-store.ts) okunur —
// Kurucu Paneli'nden yapılan bir fiyat güncellemesi burada da anında görünür.
export const dynamic = "force-dynamic";

export default async function LisansSatinAlPage() {
  const session = await getSession();
  if (!session) redirect("/giris");

  const lisans = getLisansDurumu(session);
  const planPricing = await readPlanPricing();
  const licenseDefinitions = buildLicenseDefinitions(planPricing);
  const paytrHazir = await paytrHazirMi();

  return (
    <div className="flex flex-1 justify-center bg-background px-4 py-10">
      <div className="w-full max-w-3xl">
        <div className="mb-6 text-center">
          <h1 className="text-xl font-bold text-foreground">Lisansını Etkinleştir</h1>
          <p className="mt-1 text-sm text-muted-text">
            {lisans.durum === "suresi-doldu"
              ? "Deneme süren doldu — devam etmek için bir rol ve plan seçip ödemeni tamamla."
              : `Deneme sürenin bitmesine ${lisans.kalanGun} gün kaldı — istediğin zaman erken ödeme yapıp 365 günlük lisansını başlatabilirsin.`}
          </p>
        </div>
        <LisansSatinAlForm
          currentRole={session.role}
          roles={ROLES.filter((r) => r.slug !== "kurucu")}
          licenseDefinitions={licenseDefinitions}
          odemeModu={paytrHazir ? "paytr" : session.isKurucu || process.env.NODE_ENV !== "production" ? "demo" : "kapali"}
        />
      </div>
    </div>
  );
}
