import Link from "next/link";
import {
  UserPlus,
  ArrowUpRight,
  Building2,
  Mail,
  FileWarning,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Link2,
} from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { KpiCard } from "@/components/panel/KpiCard";
import { StackedColumnChart } from "@/components/ui/Charts";
import { trUpper } from "@/lib/utils";
import type { Session } from "@/lib/auth";
import {
  smmmKpis,
  mukellefler,
  smmmFirmaDagilimi,
  smmmETebligatStats,
  smmmEBeyannameOzet,
  smmmSgkIslemleriOzet,
  smmmBeyannameKontrolChart,
  smmmSgkKontrolOzet,
  smmmHaftalikTakvim,
  smmmYaklasanSonTarihler,
  smmmBaglantiDurumu,
} from "@/lib/mock-data";

const QUICK_ACCESS = [
  { label: "Mükelleflerim", href: "/smmm/mukelleflerim", stat: "128 aktif mükellef" },
  { label: "SGK İşlemleri", href: "/smmm/sgk", stat: "8 alt modül" },
  { label: "Vergi & Beyanname", href: "/smmm/vergi-beyanname", stat: "64 beyanname / ay" },
  { label: "E-Fatura & E-Arşiv", href: "/smmm/e-fatura", stat: "7 alt modül" },
];

function MiniStat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-base font-bold text-foreground">{value}</span>
      <span className="text-[11px] text-muted-text">{label}</span>
    </div>
  );
}

function MultiStatCard({
  icon: Icon,
  title,
  totalValue,
  totalLabel,
  href,
  stats,
}: {
  icon: React.ElementType;
  title: string;
  totalValue: string | number;
  totalLabel: string;
  href: string;
  stats: { value: string | number; label: string }[];
}) {
  return (
    <Card className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-xs font-bold tracking-wide text-muted-text">
          <Icon size={14} className="text-[#0D9488]" />
          {trUpper(title)}
        </span>
        <Link href={href} className="text-muted-text hover:text-[#0D9488]">
          <ArrowUpRight size={14} strokeWidth={2.4} />
        </Link>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold text-foreground">{totalValue}</span>
        <span className="text-xs text-muted-text">{totalLabel}</span>
      </div>
      <div className="grid grid-cols-2 gap-2.5 border-t border-border pt-3">
        {stats.map((s) => (
          <MiniStat key={s.label} value={s.value} label={s.label} />
        ))}
      </div>
    </Card>
  );
}

export function SmmmDashboard({ session }: { session: Session }) {
  return (
    <div className="flex items-start gap-5">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <h1 className="text-xl font-bold text-foreground">
          Merhaba, {session.name} 👋
        </h1>
        <p className="-mt-2.5 text-sm text-muted-text">
          Mükellef portföyünün genel görünümü
        </p>

        <div className="flex flex-col gap-2.5">
          <SectionLabel>HIZLI ERİŞİM</SectionLabel>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {QUICK_ACCESS.map((q) => (
              <Link
                key={q.href}
                href={q.href}
                className="group flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_10px_22px_-16px_rgba(13,148,136,0.35)]"
              >
                <div className="flex items-start justify-between">
                  <div className="h-2 w-2 rounded-full bg-[#0D9488]/40 group-hover:bg-[#0D9488]" />
                  <ArrowUpRight size={13} strokeWidth={2.4} className="text-[#CBD5E1] group-hover:text-[#0D9488]" />
                </div>
                <span className="text-sm font-bold text-foreground">{q.label}</span>
                <span className="text-xs text-muted-text">{q.stat}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {smmmKpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <MultiStatCard
            icon={Building2}
            title="Firmalarım"
            href="/smmm/mukelleflerim"
            totalValue={smmmFirmaDagilimi.toplam}
            totalLabel="toplam mükellef"
            stats={[
              { value: smmmFirmaDagilimi.sirket, label: "Şirket" },
              { value: smmmFirmaDagilimi.sahis, label: "Şahıs" },
              { value: smmmFirmaDagilimi.aktif, label: "Aktif" },
              { value: smmmFirmaDagilimi.pasif, label: "Pasif" },
            ]}
          />
          <MultiStatCard
            icon={Mail}
            title="E-Tebligat"
            href="/smmm/e-tebligat"
            totalValue={smmmETebligatStats[2].value}
            totalLabel="bu ay okunmamış"
            stats={smmmETebligatStats.map((s) => ({ value: s.value, label: s.label }))}
          />
          <MultiStatCard
            icon={FileWarning}
            title="E-Beyanname"
            href="/smmm/vergi-beyanname"
            totalValue={smmmEBeyannameOzet.eksik}
            totalLabel={`eksik · ${smmmEBeyannameOzet.donem}`}
            stats={[
              { value: smmmEBeyannameOzet.kisi, label: "Kişi" },
              { value: smmmEBeyannameOzet.tur, label: "Tür" },
              { value: smmmEBeyannameOzet.yeni, label: "Yeni" },
              { value: smmmEBeyannameOzet.onayda, label: "Onayda" },
            ]}
          />
          <MultiStatCard
            icon={ShieldCheck}
            title="SGK İşlemleri"
            href="/smmm/sgk"
            totalValue={smmmSgkIslemleriOzet.eksik}
            totalLabel="eksik işlem"
            stats={[
              { value: smmmSgkIslemleriOzet.teyitBekleyen, label: "Teyit Bekleyen" },
              { value: smmmSgkIslemleriOzet.giris, label: "Giriş" },
              { value: smmmSgkIslemleriOzet.cikis, label: "Çıkış" },
              { value: smmmSgkIslemleriOzet.calisan, label: "Çalışan" },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <Card className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <SectionLabel>BEYANNAME KONTROL</SectionLabel>
              <span className="text-[11px] text-muted-text">
                {smmmEBeyannameOzet.donem} dönemi
              </span>
            </div>
            <StackedColumnChart data={smmmBeyannameKontrolChart.map((d) => ({ label: d.label, a: d.eksik, b: d.gonderilen }))} segmentLabels={["Eksik", "Gönderilen"]} />
          </Card>

          <Card className="flex flex-col gap-3.5">
            <SectionLabel>SGK KONTROL</SectionLabel>
            <div className="grid grid-cols-3 gap-2.5">
              <div className="flex flex-col items-center gap-1 rounded-xl bg-destructive-bg py-3">
                <AlertTriangle size={16} className="text-destructive-text" />
                <span className="text-lg font-bold text-destructive-text">{smmmSgkKontrolOzet.eksik}</span>
                <span className="text-[11px] text-muted-text">Eksik</span>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-xl bg-warning-bg-strong py-3">
                <Clock3 size={16} className="text-warning-text" />
                <span className="text-lg font-bold text-warning-text">{smmmSgkKontrolOzet.teyitBekleyen}</span>
                <span className="text-[11px] text-muted-text">Teyit Bekleyen</span>
              </div>
              <div className="flex flex-col items-center gap-1 rounded-xl bg-success-bg py-3">
                <CheckCircle2 size={16} className="text-success-text" />
                <span className="text-lg font-bold text-success-text">{smmmSgkKontrolOzet.tamamlanan}</span>
                <span className="text-[11px] text-muted-text">Tamamlanan</span>
              </div>
            </div>
            <p className="text-[11px] text-muted-text">
              SGK aylık prim ve hizmet belgeleri ile işe giriş/çıkış bildirgelerinin durum özeti.
            </p>
          </Card>
        </div>

        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <SectionLabel>HAFTALIK TAKVİM</SectionLabel>
            <span className="text-[11px] text-muted-text">12 – 18 Ekim 2026</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {smmmHaftalikTakvim.map((g) => (
              <div
                key={g.gun}
                className={`flex min-h-[86px] flex-col gap-1.5 rounded-xl border p-2 ${
                  g.bugun ? "border-[#0D9488] bg-[#0D9488]/5" : "border-border bg-background"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold text-muted-text">{g.gun}</span>
                  <span className={`text-[11px] font-bold ${g.bugun ? "text-[#0D9488]" : "text-foreground"}`}>
                    {g.tarih}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  {g.etkinlikler.map((e, i) => (
                    <span
                      key={i}
                      className="truncate rounded-md bg-muted-bg px-1.5 py-1 text-[10px] text-foreground"
                      title={e}
                    >
                      {e}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <SectionLabel>MÜKELLEF PORTFÖYÜ (ÖZET)</SectionLabel>
          <DataTable
            columns={[
              { key: "name", label: "Mükellef" },
              { key: "vkn", label: "VKN / TCKN" },
              { key: "type", label: "Mükellefiyet Türü" },
              { key: "nextDue", label: "Sıradaki Son Tarih" },
              { key: "status", label: "Durum" },
            ]}
            rows={mukellefler.slice(0, 5)}
          />
        </Card>
      </div>

      <div className="flex w-[300px] shrink-0 flex-col gap-4">
        <button
          type="button"
          className="flex items-center justify-center gap-2 rounded-lg bg-[#0D9488] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B7A70]"
        >
          <UserPlus size={16} />
          Yeni Mükellef Ekle
        </button>

        <Card className="flex flex-col gap-3">
          <SectionLabel>YAKLAŞAN SON TARİHLER</SectionLabel>
          <div className="flex flex-col divide-y divide-border">
            {smmmYaklasanSonTarihler.map((t) => (
              <div key={t.baslik} className="flex items-center justify-between gap-2 py-2.5">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">{t.baslik}</span>
                  <span className="text-xs text-muted-text">
                    {t.tarih}
                    {t.eksikSayisi ? ` · ${t.eksikSayisi} eksik` : ""}
                  </span>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    t.kalanGun <= 8 ? "bg-destructive-bg text-destructive-text" : "bg-muted-bg text-muted-text"
                  }`}
                >
                  {t.kalanGun} gün
                </span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <SectionLabel>BAĞLANTI DURUMU</SectionLabel>
            <Link2 size={13} className="text-muted-text" />
          </div>
          <p className="text-xs text-muted-text">
            <strong className="font-semibold text-foreground">{smmmBaglantiDurumu.onayliMukellef}</strong> onaylı
            mükellef
          </p>
          <div className="flex flex-col gap-2 rounded-lg bg-background p-3">
            <span className="text-[11px] font-bold text-muted-text">GİB</span>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-destructive-text">Hatalı: {smmmBaglantiDurumu.gib.hatali}</span>
              <span className="text-warning-text">2 Adım: {smmmBaglantiDurumu.gib.ikiAdim}</span>
              <span className="text-muted-text">Eksik: {smmmBaglantiDurumu.gib.eksik}</span>
            </div>
          </div>
          <div className="flex flex-col gap-2 rounded-lg bg-background p-3">
            <span className="text-[11px] font-bold text-muted-text">SGK</span>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-destructive-text">Hatalı: {smmmBaglantiDurumu.sgk.hatali}</span>
              <span className="text-muted-text">Eksik: {smmmBaglantiDurumu.sgk.eksik}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
