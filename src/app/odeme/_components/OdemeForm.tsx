"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { PaytrOdemeModal } from "@/components/ui/PaytrOdemeModal";
import { ILETISIM } from "@/lib/iletisim-bilgileri";
import type { PlanPricing } from "@/lib/mock-data";

type BillingCycle = "aylik" | "yillik";

/**
 * Herkese açık /odeme sayfasının istemci tarafı: aylık/yıllık ödeme sıklığı seçimi ve PayTR güvenli ödeme formu
 * (iFrame API). Kart bilgileri yalnızca PayTR'nin sayfasında girilir. Ödeme bir hesaba bağlı lisans olarak
 * tanımlandığı için giriş yapmamış ziyaretçi önce giriş yapar / hesap oluşturur, sonra bu sayfaya döner.
 */
export function OdemeForm({ plan, planSlug, girisli, paytrHazir }: { plan: PlanPricing; planSlug: string; girisli: boolean; paytrHazir: boolean }) {
  const [cycle, setCycle] = useState<BillingCycle>("aylik");
  const [odemeAcik, setOdemeAcik] = useState(false);
  const donus = encodeURIComponent(`/odeme?plan=${planSlug}`);

  const toplam = cycle === "aylik" ? plan.monthly : plan.yearlyMonthly * 12;
  const toplamLabel = formatCurrency(toplam);
  const cycleLabel = cycle === "aylik" ? "Aylık" : "Yıllık (peşin)";

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-7">
      <div>
        <div className="mb-1.5 text-xs font-semibold text-muted-text">
          SEÇİLİ PLAN
        </div>
        <div className="flex items-center justify-between">
          <span className="text-base font-bold text-foreground">{plan.plan}</span>
          <Link
            href="/fiyatlandirma"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Değiştir
          </Link>
        </div>
      </div>

      <div>
        <div className="mb-2 text-xs font-semibold text-muted-text">
          ÖDEME SIKLIĞI
        </div>
        <div className="inline-flex w-full items-center gap-1 rounded-full bg-[#EFF6FF] p-1">
          <button
            type="button"
            onClick={() => setCycle("aylik")}
            className={`flex-1 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              cycle === "aylik" ? "bg-primary text-white" : "text-primary hover:bg-white/60"
            }`}
          >
            Aylık
          </button>
          <button
            type="button"
            onClick={() => setCycle("yillik")}
            className={`flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
              cycle === "yillik" ? "bg-primary text-white" : "text-primary hover:bg-white/60"
            }`}
          >
            Yıllık
            <span
              className={`rounded-full px-[9px] py-[3px] text-[11px] font-bold ${
                cycle === "yillik" ? "bg-white/20 text-white" : "bg-success-bg text-success-text"
              }`}
            >
              %20 indirim
            </span>
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-border bg-background px-4 py-3.5 text-sm">
        <div className="flex items-center justify-between text-muted-text">
          <span>Birim fiyat</span>
          <span className="font-medium text-foreground">
            {formatCurrency(cycle === "aylik" ? plan.monthly : plan.yearlyMonthly)} / ay
          </span>
        </div>
        <div className="flex items-center justify-between text-muted-text">
          <span>Ödeme sıklığı</span>
          <span className="font-medium text-foreground">
            {cycle === "aylik" ? "Her ay yenilenir" : "Yılda 1 kez (peşin)"}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between border-t border-border pt-2.5 text-base">
          <span className="font-bold text-foreground">Bugün ödenecek</span>
          <span className="font-bold text-foreground">{toplamLabel}</span>
        </div>
      </div>

      {!paytrHazir ? (
        <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-center text-xs font-medium text-amber-900">
          Çevrimiçi ödeme şu an kapalı. Abonelik için destek@gelirler.net adresine yazabilirsin.
        </p>
      ) : girisli ? (
        <button
          type="button"
          onClick={() => setOdemeAcik(true)}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Lock size={13} />
          Ödemeye Geç — {toplamLabel}
        </button>
      ) : (
        <div className="flex flex-col gap-2">
          <Link
            href={`/giris?sonra=${donus}`}
            className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            <Lock size={13} />
            Giriş yap ve öde — {toplamLabel}
          </Link>
          <Link href="/kayit-ol" className="text-center text-xs font-semibold text-primary hover:underline">
            Hesabın yok mu? Ücretsiz hesap oluştur
          </Link>
        </div>
      )}
      <p className="text-center text-[11.5px] text-muted-text">
        Ödeme PayTR güvencesiyle alınır; kart bilgilerin gelirler.net&apos;e iletilmez ve saklanmaz.
      </p>
      <p className="text-center text-[11.5px] text-muted-text">
        Sorularınız için:{" "}
        <a href={ILETISIM.telefonHref} className="font-semibold text-primary hover:underline">
          {ILETISIM.telefon}
        </a>{" "}
        · {ILETISIM.eposta}
      </p>

      {odemeAcik ? (
        <PaytrOdemeModal
          baslik={`${plan.plan} Planı — Abonelik Başlat`}
          ozet={`${plan.plan} · ${cycleLabel}`}
          tutarEtiketi={toplamLabel}
          plan={plan.plan}
          donem={cycle}
          onClose={() => setOdemeAcik(false)}
        />
      ) : null}
    </div>
  );
}
