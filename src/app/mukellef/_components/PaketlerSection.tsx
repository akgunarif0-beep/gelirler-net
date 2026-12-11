"use client";

import { Check, Sparkles } from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { cn } from "@/lib/utils";

const PLANS = [
  {
    name: "Başlangıç",
    price: "₺1.490",
    desc: "Tek şubeli küçük işletmeler için",
    features: ["3 kullanıcı", "500 e-Fatura/ay", "Temel raporlar", "E-posta destek"],
    current: false,
  },
  {
    name: "Profesyonel",
    price: "₺3.290",
    desc: "Büyüyen işletmeler için",
    features: [
      "10 kullanıcı",
      "2.500 e-Fatura/ay",
      "Gelişmiş raporlar & analiz",
      "Öncelikli destek",
      "Çoklu depo yönetimi",
    ],
    current: true,
  },
  {
    name: "Kurumsal",
    price: "Özel Fiyatlandırma",
    desc: "Çok şubeli işletmeler ve gruplar için",
    features: [
      "Sınırsız kullanıcı",
      "Sınırsız e-Fatura",
      "Özel entegrasyonlar",
      "Atanmış hesap yöneticisi",
    ],
    current: false,
  },
];

export function PaketlerSection() {
  const store = useMukellefStore();

  return (
    <div className="flex flex-col gap-5">
      <PageHeading title="Paketler" subtitle="Aboneliğinizi görüntüleyin ve planınızı yönetin" />

      <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Sparkles size={20} />
          </div>
          <div>
            <span className="block text-sm font-bold text-foreground">
              Aktif Paket: Profesyonel
            </span>
            <span className="text-xs text-muted-text">Yenileme tarihi: 15 Ekim 2026</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => store?.pushToast("Fatura geçmişiniz e-posta adresinize gönderildi.", "info")}
          className="w-fit rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
        >
          Fatura Geçmişi
        </button>
      </Card>

      <SectionLabel>PLANLAR</SectionLabel>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {PLANS.map((plan) => (
          <div
            key={plan.name}
            className={cn(
              "flex flex-col gap-4 rounded-2xl border bg-card p-6",
              plan.current ? "border-2 border-primary shadow-[0_20px_44px_-24px_rgba(30,64,175,0.4)]" : "border-border",
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-foreground">{plan.name}</span>
              {plan.current ? (
                <span className="rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-white">
                  Mevcut Plan
                </span>
              ) : null}
            </div>
            <span className="text-xs text-muted-text">{plan.desc}</span>
            <div>
              <span className="text-[28px] font-bold text-foreground">{plan.price}</span>
              {plan.price !== "Özel Fiyatlandırma" ? (
                <span className="text-sm font-medium text-muted-text"> / ay</span>
              ) : null}
            </div>
            <button
              type="button"
              disabled={plan.current}
              onClick={() =>
                store?.pushToast(
                  `${plan.name} planına geçiş talebiniz alındı, ekibimiz sizinle iletişime geçecek.`,
                  "success",
                )
              }
              className={cn(
                "rounded-lg py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                plan.current
                  ? "border border-border text-muted-text"
                  : "bg-primary text-white hover:bg-[#1B3696]",
              )}
            >
              {plan.current ? "Kullanımda" : "Bu Plana Geç"}
            </button>
            <div className="h-px bg-border" />
            <ul className="flex flex-col gap-2.5">
              {plan.features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-sm text-foreground">
                  <Check size={14} className="shrink-0 text-success" />
                  {f}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
