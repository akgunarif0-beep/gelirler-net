"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { activateLicense } from "@/app/actions/auth";
import { KrediKartiOdemeModal } from "@/components/ui/KrediKartiOdemeModal";
import { PaytrOdemeModal } from "@/components/ui/PaytrOdemeModal";
import { cn, formatCurrency } from "@/lib/utils";
import type { RoleDefinition, RoleSlug } from "@/lib/auth";
import type { LicenseDefinition } from "@/lib/mock-data";

type BillingCycle = "aylik" | "yillik";

/**
 * Kayıt sırasında zaten bir rol (panel) seçilmiş ve hesaba işlenmiştir (bkz.
 * src/app/actions/kayit.ts > registerStart). Bu yüzden burada rolü TEKRAR
 * sormuyoruz — currentRole sabit kabul edilir, yalnızca bilgi amaçlı
 * gösterilir. Akış: plan seç → aylık/yıllık ödeme dönemi seç → kart bilgisi
 * gir → öde. (Önceki sürümde burada bir "1. Rolünü Seç" adımı vardı; bu,
 * kullanıcının zaten kayıt olurken verdiği kararı tekrar sorması anlamına
 * geliyordu ve kafa karıştırıyordu.)
 */
export function LisansSatinAlForm({
  currentRole,
  roles,
  licenseDefinitions,
  odemeModu,
}: {
  currentRole: RoleSlug;
  roles: RoleDefinition[];
  licenseDefinitions: LicenseDefinition[];
  /** paytr: gerçek ödeme · demo: yalnızca geliştirme/önizleme · kapali: çevrimiçi ödeme yok */
  odemeModu: "paytr" | "demo" | "kapali";
}) {
  const roleLabel = roles.find((r) => r.slug === currentRole)?.label ?? "";
  const [seciliPlan, setSeciliPlan] = useState(licenseDefinitions[0]?.plan ?? "");
  const [cycle, setCycle] = useState<BillingCycle>("aylik");
  const [odemeAcik, setOdemeAcik] = useState(false);
  const [pending, startTransition] = useTransition();

  const plan = licenseDefinitions.find((p) => p.plan === seciliPlan) ?? licenseDefinitions[0];
  const ozelFiyat = !plan || plan.monthly === 0;

  // Aylık seçilirse tek seferlik tutar = aylık fiyat; yıllık seçilirse
  // (plan-pricing-store.ts'teki indirimli yearlyMonthly üzerinden) 12 aylık
  // toplam tek seferde tahsil edilir — bkz. /fiyatlandirma sayfasındaki aynı
  // Aylık/Yıllık mantığı (PricingCycleSection.tsx).
  const tutar = ozelFiyat ? 0 : cycle === "aylik" ? plan.monthly : plan.yearlyMonthly * 12;
  const fiyatEtiketi = ozelFiyat
    ? "Özel fiyatlandırma"
    : cycle === "aylik"
      ? `${formatCurrency(plan.monthly)} / ay`
      : `${formatCurrency(plan.yearlyMonthly * 12)} / yıl`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3">
        <div
          className="h-6 w-6 rounded-lg"
          style={{ background: roles.find((r) => r.slug === currentRole)?.color }}
        />
        <div className="text-sm">
          <span className="text-muted-text">Lisans etkinleştiriliyor: </span>
          <span className="font-bold text-foreground">{roleLabel}</span>
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-bold text-foreground">Planını Seç</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {licenseDefinitions.map((p) => (
            <button
              key={p.plan}
              type="button"
              onClick={() => setSeciliPlan(p.plan)}
              className={cn(
                "flex flex-col gap-1.5 rounded-xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md",
                seciliPlan === p.plan ? "border-primary bg-[#EFF6FF]" : "border-border bg-card",
              )}
            >
              <span className="text-sm font-bold text-foreground">{p.plan}</span>
              <span className="text-base font-bold text-primary">{p.price}</span>
              <span className="text-xs text-muted-text">{p.seats}</span>
              <span className="text-[11px] text-muted-text">{p.features}</span>
            </button>
          ))}
        </div>
      </div>

      {!ozelFiyat ? (
        <div>
          <h2 className="mb-3 text-sm font-bold text-foreground">Ödeme Dönemi</h2>
          <div className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] p-1">
            <button
              type="button"
              onClick={() => setCycle("aylik")}
              className={cn(
                "rounded-full px-5 py-2 text-sm font-semibold transition-colors",
                cycle === "aylik" ? "bg-primary text-white" : "text-primary hover:bg-white/60",
              )}
            >
              Aylık
            </button>
            <button
              type="button"
              onClick={() => setCycle("yillik")}
              className={cn(
                "flex items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-colors",
                cycle === "yillik" ? "bg-primary text-white" : "text-primary hover:bg-white/60",
              )}
            >
              Yıllık
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-bold",
                  cycle === "yillik" ? "bg-white/20 text-white" : "bg-success-bg text-success-text",
                )}
              >
                %20 indirim
              </span>
            </button>
          </div>
        </div>
      ) : null}

      <div className="rounded-xl border border-[#A7F3D0] bg-success-bg px-4 py-3 text-xs text-success-text">
        Ödeme onaylandığında hesabına otomatik olarak{" "}
        <strong>{cycle === "yillik" ? "1 yıllık" : "1 aylık"} lisans</strong> tanımlanır (mevcut lisansın varsa sonuna eklenir) ve {roleLabel} hemen
        kullanıma açılır.
      </div>

      {odemeModu === "kapali" ? (
        <p className="rounded-xl border border-amber-300 bg-warning-bg px-4 py-3 text-xs text-warning-text">
          Çevrimiçi ödeme şu an kullanılamıyor. Lisans için destek@gelirler.net adresine yazabilirsin; lisansın yönetici tarafından tanımlanır.
        </p>
      ) : null}

      <button
        type="button"
        disabled={!plan || ozelFiyat || pending || odemeModu === "kapali"}
        onClick={() => setOdemeAcik(true)}
        className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
        Ödemeye Geç — {fiyatEtiketi}
      </button>

      {odemeAcik && plan && odemeModu === "paytr" ? (
        <PaytrOdemeModal
          baslik={`${plan.plan} Planı — Lisans`}
          ozet={`${roleLabel} · ${plan.plan} · ${cycle === "aylik" ? "Aylık" : "Yıllık"}`}
          tutarEtiketi={fiyatEtiketi}
          plan={plan.plan}
          donem={cycle}
          onClose={() => setOdemeAcik(false)}
        />
      ) : null}

      {odemeAcik && plan && odemeModu === "demo" ? (
        <KrediKartiOdemeModal
          title={`${plan.plan} Planı — Lisans Aktivasyonu`}
          summaryLabel={`${roleLabel} · ${plan.plan} · ${cycle === "aylik" ? "Aylık" : "Yıllık"} (365 gün)`}
          amountLabel={fiyatEtiketi}
          onClose={() => setOdemeAcik(false)}
          onSuccess={() => {
            startTransition(async () => {
              await activateLicense(currentRole, plan.plan, tutar, cycle);
            });
          }}
        />
      ) : null}
    </div>
  );
}
