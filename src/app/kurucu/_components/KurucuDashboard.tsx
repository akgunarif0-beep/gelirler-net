"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, TriangleAlert, UserPlus, X } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { BarList, ColumnChart, ProgressStat } from "@/components/ui/Charts";
import { KpiCard } from "@/components/panel/KpiCard";
import { QuickAccessGrid } from "@/components/panel/QuickAccessGrid";
import type { Session } from "@/lib/auth";
import { formatNumber } from "@/lib/utils";
import {
  kurucuKpis,
  kurucuQuickAccess,
  userTypeDistribution,
  licenseSales,
  planDistribution,
  systemStatus,
} from "@/lib/mock-data";
import { useKurucuStore, type KurucuUserBucket } from "@/lib/kurucu-store";

/** bkz. LicensesSection.tsx'teki kalanGunHesapla() — lisans süresi her
 * render'da gerçek saate göre canlı hesaplanır. Ayrı bir modül seviyesi
 * fonksiyon olarak tutulur (component gövdesinde doğrudan Date.now()
 * çağrısı yerine) — saf olmayan çağrının component render'ının dışında
 * kalması react-hooks/purity kuralıyla uyumludur. */
function kalanLisansGunu(renewalIso: string): number {
  const bitis = new Date(renewalIso).getTime();
  if (Number.isNaN(bitis)) return 0;
  return Math.ceil((bitis - Date.now()) / 86_400_000);
}

const BUCKET_OPTIONS: { value: KurucuUserBucket; label: string }[] = [
  { value: "smmm-hesaplari", label: "SMMM" },
  { value: "ymm-hesaplari", label: "YMM" },
  { value: "mukellef-hesaplari", label: "Mükellef" },
  { value: "sektorel-hesaplar", label: "Sektörel İşletme" },
];

const PLAN_OPTIONS = ["Başlangıç", "Profesyonel", "Kurumsal"];

/** KPI kartının hangi detay sayfasına gideceği — bkz. <KpiCard href=... />. */
const KPI_HREF: Record<string, string> = {
  "Toplam Kullanıcı": "/kurucu/kullanicilar",
  "Aktif Lisanslar": "/kurucu/lisanslar/aktif-lisanslar",
  "Aylık Yinelenen Gelir": "/kurucu/abonelik-faturalama/planlar",
  "Bu Ay Yeni Kayıt": "/kurucu/kullanicilar",
};

/** Bir bölüm başlığının (SectionLabel) yanına, ilgili sayfaya götüren bir
 * ok ikonu eklenerek tamamen tıklanabilir hale getirilmiş hali — kartın
 * kendisi de <Card href=.../> ile tıklanabilir olduğundan bu yalnızca görsel
 * bir ipucu (affordance) sağlar. */
function LinkSectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <SectionLabel>{children}</SectionLabel>
      <ArrowUpRight size={13} strokeWidth={2.4} className="text-[#CBD5E1]" />
    </div>
  );
}

/** Kartın tamamını bir bağlantıya çeviremediğimiz durumlarda (örn. içinde
 * Onayla/Reddet gibi kendi butonları olan kartlar) yalnızca başlığı
 * tıklanabilir yapmak için — bkz. "BEKLEYEN SMMM/YMM ONAYLARI" ve "SİSTEM
 * DURUMU" kartları. */
function SectionLabelLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="group flex items-center justify-between">
      <span className="text-[12.5px] font-bold tracking-wide text-muted-text group-hover:text-primary">
        {children}
      </span>
      <ArrowUpRight size={13} strokeWidth={2.4} className="text-[#CBD5E1] group-hover:text-primary" />
    </Link>
  );
}

export function KurucuDashboard({ session }: { session: Session }) {
  const store = useKurucuStore();
  const [modalOpen, setModalOpen] = useState(false);

  const pendingApprovals = store?.pendingApprovals ?? [];
  const recentSignups = store?.recentSignups ?? [];
  const newSignupsDelta = store?.newSignupsDelta ?? 0;
  const openTickets = (store?.supportTickets ?? []).filter(
    (t) => t.status === "Açık",
  ).length;
  const expiringOrExpiredLicenses = (store?.activeLicenses ?? []).filter(
    (l) => kalanLisansGunu(l.renewal) <= 30,
  ).length;

  const aktifUyarilar = [
    openTickets > 0
      ? { label: `${openTickets} açık destek talebi`, href: "/kurucu/destek" }
      : null,
    pendingApprovals.length > 0
      ? { label: `${pendingApprovals.length} onay bekleyen SMMM/YMM başvurusu`, href: "/kurucu/smmm-ymm-agi/onay-bekleyenler" }
      : null,
    expiringOrExpiredLicenses > 0
      ? { label: `${expiringOrExpiredLicenses} lisans yakında doluyor / doldu`, href: "/kurucu/lisanslar/aktif-lisanslar" }
      : null,
  ].filter((x): x is { label: string; href: string } => x !== null);

  const kpis = kurucuKpis.map((kpi) => {
    if (kpi.label === "Toplam Kullanıcı") {
      return { ...kpi, value: formatNumber(2184 + newSignupsDelta), href: KPI_HREF[kpi.label] };
    }
    if (kpi.label === "Bu Ay Yeni Kayıt") {
      return { ...kpi, value: formatNumber(156 + newSignupsDelta), href: KPI_HREF[kpi.label] };
    }
    return { ...kpi, href: KPI_HREF[kpi.label] };
  });

  const quickAccess = kurucuQuickAccess.map((item) => {
    if (item.label === "SMMM/YMM Ağı") {
      return { ...item, stat: `${pendingApprovals.length} onay bekliyor` };
    }
    if (item.label === "Destek Talepleri") {
      return { ...item, stat: `${openTickets} açık talep` };
    }
    return item;
  });

  return (
    <div className="flex items-start gap-5">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <h1 className="text-xl font-bold text-foreground">
          Merhaba, {session.name} 👋
        </h1>
        <p className="-mt-2.5 text-sm text-muted-text">
          gelirler.net ekosisteminin genel görünümü
        </p>

        {aktifUyarilar.length > 0 ? (
          <div className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
              <TriangleAlert size={14} />
              ŞİMDİ İLGİLENİLMESİ GEREKENLER
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {aktifUyarilar.map((a) => (
                <Link
                  key={a.label}
                  href={a.href}
                  className="flex items-center gap-1.5 rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-amber-900 transition-colors hover:border-primary hover:text-primary"
                >
                  {a.label}
                  <ArrowUpRight size={11} />
                </Link>
              ))}
            </div>
          </div>
        ) : null}

        <QuickAccessGrid items={quickAccess} />

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {kpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Card href="/kurucu/kullanicilar" className="flex flex-col gap-3">
            <LinkSectionLabel>KULLANICI TİPİ DAĞILIMI</LinkSectionLabel>
            <BarList data={userTypeDistribution} />
          </Card>
          <Card href="/kurucu/lisanslar/aktif-lisanslar" className="flex flex-col gap-3">
            <LinkSectionLabel>LİSANS SATIŞLARI</LinkSectionLabel>
            <ColumnChart data={licenseSales} />
          </Card>
        </div>

        <Card href="/kurucu/kullanicilar" className="flex flex-col gap-3">
          <LinkSectionLabel>SON KAYIT OLAN KULLANICILAR</LinkSectionLabel>
          <DataTable
            columns={[
              { key: "name", label: "Ad Soyad" },
              { key: "email", label: "E-posta" },
              { key: "type", label: "Tip" },
              { key: "date", label: "Tarih" },
              { key: "status", label: "Durum" },
            ]}
            rows={recentSignups}
            rowKey={(row) => row.email}
            emptyMessage="Henüz kayıt yok."
          />
        </Card>

        <Card className="flex flex-col gap-3">
          <SectionLabelLink href="/kurucu/smmm-ymm-agi/onay-bekleyenler">BEKLEYEN SMMM/YMM ONAYLARI</SectionLabelLink>
          {pendingApprovals.length === 0 ? (
            <p className="py-2 text-sm text-muted-text">Onay bekleyen başvuru yok.</p>
          ) : (
            <div className="flex flex-col divide-y divide-border">
              {pendingApprovals.map((p) => (
                <div
                  key={p.name}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="flex flex-col">
                    <span className="font-medium text-foreground">{p.name}</span>
                    <span className="text-xs text-muted-text">
                      {p.office} · {p.role}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-xs text-muted-text">{p.submitted}</span>
                    <button
                      type="button"
                      onClick={() => store?.approveAdvisor(p.name)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#A7F3D0] bg-success-bg text-success-text transition-colors hover:bg-success hover:text-white"
                      aria-label={`${p.name} onayla`}
                      title="Onayla"
                    >
                      <Check size={14} strokeWidth={2.6} />
                    </button>
                    <button
                      type="button"
                      onClick={() => store?.rejectAdvisor(p.name)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#FECACA] bg-destructive-bg text-destructive-text transition-colors hover:bg-destructive hover:text-white"
                      aria-label={`${p.name} reddet`}
                      title="Reddet"
                    >
                      <X size={14} strokeWidth={2.6} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="flex w-[300px] shrink-0 flex-col gap-4">
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <UserPlus size={16} />
          Yeni Kullanıcı Tanımla
        </button>

        <Card href="/kurucu/abonelik-faturalama/planlar" className="flex flex-col gap-3">
          <LinkSectionLabel>PLAN DAĞILIMI</LinkSectionLabel>
          <div className="flex flex-col gap-3">
            {planDistribution.map((p) => (
              <ProgressStat key={p.label} label={p.label} value={p.value} color={p.color} />
            ))}
          </div>
        </Card>

        <Card href="/kurucu/ayarlar/sistem-loglari" className="flex flex-col gap-3">
          <LinkSectionLabel>SİSTEM DURUMU</LinkSectionLabel>
          <div className="flex flex-col divide-y divide-border">
            {systemStatus.map((s) => (
              <div key={s.label} className="flex items-center justify-between py-2 text-sm">
                <span className="text-muted-text">{s.label}</span>
                <span className="font-semibold text-foreground">{s.value}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {modalOpen ? (
        <NewUserModal onClose={() => setModalOpen(false)} />
      ) : null}
    </div>
  );
}

function NewUserModal({ onClose }: { onClose: () => void }) {
  const store = useKurucuStore();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [office, setOffice] = useState("");
  const [bucket, setBucket] = useState<KurucuUserBucket>("smmm-hesaplari");
  const [plan, setPlan] = useState(PLAN_OPTIONS[0]);

  const canSubmit = name.trim() && email.trim() && office.trim();

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0F172A]/50 px-4"
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!canSubmit) return;
          store?.createUser({ bucket, name: name.trim(), email: email.trim(), office: office.trim(), plan });
          onClose();
        }}
        className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-[0_30px_70px_-24px_rgba(15,23,42,0.45)]"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-foreground">Yeni Kullanıcı Tanımla</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-foreground"
            aria-label="Kapat"
          >
            <X size={15} />
          </button>
        </div>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Ad Soyad</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Örn. Ahmet Yılmaz"
            required
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">E-posta</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ornek@ofisiniz.com"
            required
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Ofis / Firma</span>
          <input
            value={office}
            onChange={(e) => setOffice(e.target.value)}
            placeholder="Örn. Yılmaz Mali Müşavirlik"
            required
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Hesap Türü</span>
            <select
              value={bucket}
              onChange={(e) => setBucket(e.target.value as KurucuUserBucket)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {BUCKET_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Plan</span>
            <select
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {PLAN_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-1 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-muted-text hover:bg-muted-bg"
          >
            Vazgeç
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Kullanıcı Oluştur
          </button>
        </div>
      </form>
    </div>
  );
}
