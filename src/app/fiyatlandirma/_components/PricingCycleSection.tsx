"use client";

import { useState } from "react";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils";
import type { PlanPricing } from "@/lib/mock-data";

type BillingCycle = "aylik" | "yillik";

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#059669"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  );
}

function FeatureItem({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5 text-sm text-[#334155]">
      <CheckIcon className="mt-px shrink-0" />
      <span>{children}</span>
    </li>
  );
}

const BASLANGIC_FEATURES = [
  "1-3 kullanıcı hesabı",
  "1 sektörel panel",
  "Temel mükellef/müşteri yönetimi modülleri",
  "E-posta destek (48 saat içinde yanıt)",
  "5GB depolama",
  "Aylık temel raporlama",
  "Mobil uygulama erişimi",
  "Haftalık otomatik yedekleme",
  "Yardım merkezi ve video kılavuzlar",
];

const PROFESYONEL_FEATURES = [
  "4-10 kullanıcı hesabı",
  "Sınırsız sektörel panel",
  "Tüm modüller açık",
  "Tüm resmi entegrasyonlar (SGK, e-Fatura, e-Beyanname)",
  "Öncelikli destek + canlı sohbet (4 saat yanıt)",
  "50GB depolama",
  "API erişimi",
  "Gelişmiş raporlama ve analitik",
  "Rol bazlı yetkilendirme",
  "Günlük otomatik yedekleme",
  "Kurucu Paneli (CRM) entegrasyonu",
  "Özel onboarding eğitimi (1 oturum)",
];

const KURUMSAL_FEATURES = [
  "10+ kullanıcı, sınırsız ekleme",
  "Sınırsız sektörel panel + özel panel geliştirme",
  "Tüm modüller + öncelikli özellik talepleri",
  "Özel entegrasyon (ERP, banka, muhasebe yazılımları)",
  "SLA garantisi (%99,9 çalışma süresi, 1 saat yanıt)",
  "Özel hesap yöneticisi",
  "Sınırsız depolama",
  "Yerinde özel eğitim ve kurulum",
  "Gelişmiş güvenlik ve denetim kaydı (audit log)",
  "Çoklu ofis / çoklu şube yönetimi",
  "Özel faturalama ve sözleşme koşulları",
  "7/24 telefon destek hattı",
];

/**
 * Sadece Aylık/Yıllık sekmesinin state'ini (ve ona bağlı fiyat kartlarını)
 * barındıran istemci bileşeni. Fiyatların kendisi artık sunucuda (bkz.
 * src/app/fiyatlandirma/page.tsx + src/lib/plan-pricing-store.ts) okunup
 * prop olarak buraya geçiliyor — Kurucu Paneli'nden yapılan bir fiyat
 * güncellemesi, sayfa yeniden yüklendiğinde burada gerçekten görünür.
 */
export function PricingCycleSection({
  baslangic,
  profesyonel,
}: {
  baslangic: PlanPricing;
  profesyonel: PlanPricing;
}) {
  const [cycle, setCycle] = useState<BillingCycle>("aylik");

  return (
    <>
      {/* HERO */}
      <section className="shrink-0 px-8 pt-[72px] pb-12 text-center lg:px-16">
        <div className="mb-[22px] inline-flex items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
          <span className="h-1.5 w-1.5 rounded-full bg-success" />
          Gizli ücret yok, sürpriz fatura yok
        </div>
        <h1 className="mx-auto mb-4 text-[44px] leading-[1.16] font-bold tracking-[-0.5px] text-foreground">
          Basit, şeffaf fiyatlandırma
        </h1>
        <p className="mx-auto mb-8 max-w-[600px] text-[17px] leading-relaxed text-muted-text">
          Ofis büyüklüğünüze ve sektörünüze göre ölçeklenen planlar.
          İstediğiniz zaman yükseltin, düşürün ya da iptal edin — taahhüt yok.
        </p>
        <div className="inline-flex items-center gap-1 rounded-full bg-[#EFF6FF] p-1">
          <button
            type="button"
            onClick={() => setCycle("aylik")}
            className={`rounded-full px-6 py-2.5 text-sm font-semibold transition-colors ${
              cycle === "aylik" ? "bg-primary text-white" : "text-primary hover:bg-white/60"
            }`}
          >
            Aylık
          </button>
          <button
            type="button"
            onClick={() => setCycle("yillik")}
            className={`flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-colors ${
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
      </section>

      {/* PLAN KARTLARI */}
      <section className="shrink-0 px-8 pb-[72px] lg:px-16">
        <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-6 md:grid-cols-3">
          {/* BAŞLANGIÇ */}
          <div className="flex flex-col gap-[18px] rounded-[18px] border border-border bg-card p-8">
            <div>
              <div className="mb-1.5 text-base font-bold text-foreground">
                Başlangıç
              </div>
              <div className="text-[13px] text-muted-text">
                Tek şubeli küçük ofisler için
              </div>
            </div>
            <div>
              <div className="text-[34px] font-bold text-foreground">
                {formatCurrency(cycle === "aylik" ? baslangic.monthly : baslangic.yearlyMonthly)}
                <span className="text-sm font-medium text-muted-text"> / ay</span>
              </div>
              <div className="mt-1 text-[12.5px] text-[#94A3B8]">
                {cycle === "aylik"
                  ? `Yıllık ödemede ${formatCurrency(baslangic.yearlyMonthly)} / ay`
                  : `Yıllık ${formatCurrency(baslangic.yearlyMonthly * 12)} olarak tek seferde faturalandırılır`}
              </div>
            </div>
            <Link
              href="/kayit-ol"
              className="rounded-[10px] border-[1.5px] border-border py-3 text-center text-[14.5px] font-semibold text-foreground transition-colors hover:border-primary"
            >
              Başla
            </Link>
            <div className="h-px bg-[#F1F5F9]" />
            <ul className="flex flex-col gap-[11px]">
              {BASLANGIC_FEATURES.map((f) => (
                <FeatureItem key={f}>{f}</FeatureItem>
              ))}
            </ul>
          </div>

          {/* PROFESYONEL */}
          <div className="flex flex-col gap-[18px] rounded-[18px] border-2 border-primary bg-card p-8 shadow-[0_20px_44px_-24px_rgba(30,64,175,0.4)]">
            <div className="flex items-center justify-between">
              <div className="text-base font-bold text-foreground">
                Profesyonel
              </div>
              <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white">
                En Popüler
              </span>
            </div>
            <div className="-mt-2.5 text-[13px] text-muted-text">
              Büyüyen ofisler ve işletmeler için
            </div>
            <div>
              <div className="text-[34px] font-bold text-foreground">
                {formatCurrency(cycle === "aylik" ? profesyonel.monthly : profesyonel.yearlyMonthly)}
                <span className="text-sm font-medium text-muted-text"> / ay</span>
              </div>
              <div className="mt-1 text-[12.5px] text-[#94A3B8]">
                {cycle === "aylik"
                  ? `Yıllık ödemede ${formatCurrency(profesyonel.yearlyMonthly)} / ay`
                  : `Yıllık ${formatCurrency(profesyonel.yearlyMonthly * 12)} olarak tek seferde faturalandırılır`}
              </div>
            </div>
            <Link
              href="/kayit-ol"
              className="rounded-[10px] bg-primary py-3 text-center text-[14.5px] font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              Başla
            </Link>
            <div className="h-px bg-[#DBEAFE]" />
            <ul className="flex flex-col gap-[11px]">
              {PROFESYONEL_FEATURES.map((f) => (
                <FeatureItem key={f}>{f}</FeatureItem>
              ))}
            </ul>
          </div>

          {/* KURUMSAL */}
          <div className="flex flex-col gap-[18px] rounded-[18px] border border-border bg-card p-8">
            <div>
              <div className="mb-1.5 text-base font-bold text-foreground">
                Kurumsal
              </div>
              <div className="text-[13px] text-muted-text">
                Çok şubeli ofisler ve gruplar için
              </div>
            </div>
            <div>
              <div className="text-[28px] font-bold text-foreground">
                Özel Fiyatlandırma
              </div>
              <div className="mt-1 text-[12.5px] text-[#94A3B8]">
                Kullanıcı ve panel sayısına göre teklif
              </div>
            </div>
            <Link
              href="/iletisim?konu=kurumsal"
              className="rounded-[10px] border-[1.5px] border-border py-3 text-center text-[14.5px] font-semibold text-foreground transition-colors hover:border-primary"
            >
              Bize Ulaşın
            </Link>
            <div className="h-px bg-[#F1F5F9]" />
            <ul className="flex flex-col gap-[11px]">
              {KURUMSAL_FEATURES.map((f) => (
                <FeatureItem key={f}>{f}</FeatureItem>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
