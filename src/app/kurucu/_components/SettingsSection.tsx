"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  DatabaseBackup,
  Info,
  KeyRound,
  Loader2,
  Mail,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { useKurucuStore, type TwoFactorMethod } from "@/lib/kurucu-store";
import type { SystemLogSeverity } from "@/lib/mock-data";
import { generateBase32Secret, formatSecretForDisplay, verifyTotp } from "@/lib/totp";
import { BillingIntegrationsSection } from "./BillingIntegrationsSection";

const ROLES_TABLE = [
  { role: "Sahip", users: "Kullanıcı, Lisans, Faturalama, Ayarlar", access: "Tam Yetki" },
  { role: "Yönetici", users: "Kullanıcı, Lisans, Destek", access: "Yüksek" },
  { role: "Destek Uzmanı", users: "Destek Talepleri", access: "Sınırlı" },
  { role: "Muhasebe", users: "Faturalama, Ödemeler", access: "Sınırlı" },
];

export function SettingsSection({ activeSlug = "genel" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Ayarlar" subtitle="Genel ayarlar, roller, sistem logları, yedekleme ve güvenlik" />
      <SubNavTabs
        basePath="/kurucu/ayarlar"
        items={[
          { slug: "genel", label: "Genel" },
          { slug: "roller-izinler", label: "Roller & İzinler" },
          { slug: "faturalama-entegrasyon", label: "Faturalama & Entegrasyon" },
          { slug: "sistem-loglari", label: "Sistem Logları" },
          { slug: "yedekleme-guvenlik", label: "Yedekleme & Güvenlik" },
        ]}
      />

      {activeSlug === "roller-izinler" ? (
        <RolesAndPermissionsTab />
      ) : activeSlug === "faturalama-entegrasyon" ? (
        <BillingIntegrationsSection />
      ) : activeSlug === "sistem-loglari" ? (
        <SystemLogsTab />
      ) : activeSlug === "yedekleme-guvenlik" ? (
        <BackupAndSecurityTab />
      ) : (
        <GeneralSettingsForm />
      )}
    </div>
  );
}

function GeneralSettingsForm() {
  const store = useKurucuStore();
  const kayitli = store?.genelAyarlar;
  const [orgName, setOrgName] = useState(kayitli?.orgName ?? "gelirler.net");
  const [contactEmail, setContactEmail] = useState(kayitli?.contactEmail ?? "destek@gelirler.net");
  const [timezone, setTimezone] = useState(kayitli?.timezone ?? "(GMT+03:00) İstanbul");
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  return (
    <Card className="max-w-xl">
      <form
        className="flex flex-col gap-4"
        onSubmit={(e: React.FormEvent) => {
          e.preventDefault();
          setSaving(true);
          setTimeout(() => {
            store?.setGenelAyarlar({ orgName, contactEmail, timezone });
            setSaving(false);
            setDirty(false);
            store?.pushToast("Ayarlar kaydedildi.", "success");
          }, 450);
        }}
      >
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Organizasyon Adı</span>
          <input
            value={orgName}
            onChange={(e) => {
              setOrgName(e.target.value);
              setDirty(true);
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">İletişim E-postası</span>
          <input
            value={contactEmail}
            onChange={(e) => {
              setContactEmail(e.target.value);
              setDirty(true);
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Saat Dilimi</span>
          <select
            value={timezone}
            onChange={(e) => {
              setTimezone(e.target.value);
              setDirty(true);
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            <option>(GMT+03:00) İstanbul</option>
            <option>(GMT+00:00) Londra</option>
            <option>(GMT+01:00) Berlin</option>
          </select>
        </label>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={saving || !dirty}
            className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              "Kaydediliyor..."
            ) : (
              <>
                <Check size={14} />
                Kaydet
              </>
            )}
          </button>
          {!dirty && !saving ? (
            <span className="text-xs text-muted-text">Tüm değişiklikler kaydedildi.</span>
          ) : null}
        </div>
      </form>
    </Card>
  );
}

/* ---------------------------------------------------------------------- */
/* Roller & İzinler — rol tablosu + 2 aşamalı doğrulama (2FA)               */
/* ---------------------------------------------------------------------- */

const METHOD_LABEL: Record<TwoFactorMethod, string> = {
  authenticator: "Authenticator Uygulaması",
  sms: "SMS",
  email: "E-posta",
};

function RolesAndPermissionsTab() {
  return (
    <div className="flex flex-col gap-5">
      <TwoFactorPanel />
      <div className="flex flex-col gap-2">
        <SectionLabel>ROLLER VE ERİŞİM YETKİLERİ</SectionLabel>
        <DataTable
          columns={[
            { key: "role", label: "Rol" },
            { key: "users", label: "Erişim Alanları" },
            { key: "access", label: "Yetki Seviyesi" },
          ]}
          rows={ROLES_TABLE}
        />
      </div>
    </div>
  );
}

function TwoFactorPanel() {
  const store = useKurucuStore();
  const twoFactor = store?.twoFactor;
  const [pendingMethod, setPendingMethod] = useState<TwoFactorMethod | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const beginAuthenticatorSetup = () => {
    setSecret(generateBase32Secret());
    setPendingMethod("authenticator");
    setCode("");
    setError(null);
  };

  const cancelSetup = () => {
    setPendingMethod(null);
    setSecret(null);
    setCode("");
    setError(null);
  };

  const handleVerify = async () => {
    if (!secret) return;
    setVerifying(true);
    setError(null);
    const ok = await verifyTotp(secret, code);
    setVerifying(false);
    if (!ok) {
      setError("Kod hatalı ya da süresi doldu. Authenticator uygulamanızda o an görünen 6 haneli kodu girin.");
      return;
    }
    store?.enableTwoFactor("authenticator", secret);
    setPendingMethod(null);
    setSecret(null);
    setCode("");
  };

  const copySecret = async () => {
    if (!secret) return;
    try {
      await navigator.clipboard.writeText(secret);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      store?.pushToast("Kopyalanamadı, anahtarı elle seçip kopyalayabilirsiniz.", "destructive");
    }
  };

  if (twoFactor?.enabled) {
    return (
      <Card className="flex flex-col gap-3 border-[#A7F3D0] bg-success-bg">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={20} className="shrink-0 text-success-text" />
            <div className="flex flex-col">
              <span className="text-sm font-bold text-success-text">İki Aşamalı Doğrulama Aktif</span>
              <span className="text-xs text-success-text/80">
                Yöntem: {METHOD_LABEL[twoFactor.method ?? "authenticator"]}
                {twoFactor.verifiedAt ? ` · Etkinleştirme: ${twoFactor.verifiedAt}` : ""}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => store?.disableTwoFactor()}
            className="shrink-0 rounded-lg border border-destructive/30 bg-card px-3 py-1.5 text-xs font-semibold text-destructive-text transition-colors hover:bg-destructive hover:text-white"
          >
            Devre Dışı Bırak
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <KeyRound size={16} className="text-primary" />
        <SectionLabel>İKİ AŞAMALI DOĞRULAMA (2FA)</SectionLabel>
      </div>
      <p className="text-xs text-muted-text">
        Kurucu hesabınızı ele geçirmeye yönelik girişimlere karşı ek bir koruma katmanı ekleyin. Aşağıdaki
        yöntemlerden birini seçin.
      </p>

      {pendingMethod === "authenticator" && secret ? (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
          <div className="flex items-start gap-2 rounded-lg bg-[#EFF6FF] px-3 py-2 text-xs text-primary">
            <Info size={14} className="mt-0.5 shrink-0" />
            <span>
              Google Authenticator, Microsoft Authenticator ya da Authy gibi bir uygulamada <strong>“Manuel giriş
              ekle”</strong> seçeneğini kullanın. Hesap adı: <strong>gelirler.net (Kurucu)</strong>
            </span>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-muted-text">GİZLİ ANAHTAR</span>
            <div className="flex items-center gap-2">
              <code className="flex-1 rounded-lg border border-border bg-card px-3 py-2 text-sm font-mono tracking-wider text-foreground">
                {formatSecretForDisplay(secret)}
              </code>
              <button
                type="button"
                onClick={copySecret}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-text transition-colors hover:border-primary hover:text-primary"
                aria-label="Anahtarı kopyala"
                title="Kopyala"
              >
                {copied ? <Check size={15} className="text-success-text" /> : <Copy size={15} />}
              </button>
            </div>
          </div>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Uygulamanın gösterdiği 6 haneli kod</span>
            <input
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^\d]/g, ""))}
              placeholder="000000"
              className="w-40 rounded-lg border border-border bg-card px-3 py-2 text-center text-lg font-bold tracking-[0.3em] outline-none focus:border-primary"
            />
          </label>
          {error ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-destructive-text">
              <TriangleAlert size={13} />
              {error}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={code.length !== 6 || verifying}
              onClick={handleVerify}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {verifying ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
              {verifying ? "Doğrulanıyor..." : "Doğrula ve Etkinleştir"}
            </button>
            <button
              type="button"
              onClick={cancelSetup}
              className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-muted-text hover:bg-muted-bg"
            >
              Vazgeç
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={beginAuthenticatorSetup}
            className="flex flex-col items-start gap-2 rounded-xl border-2 border-primary bg-[#F8FBFF] p-4 text-left transition-colors hover:bg-[#EFF6FF]"
          >
            <ScanLine size={18} className="text-primary" />
            <span className="text-sm font-bold text-foreground">Authenticator Uygulaması</span>
            <span className="text-xs text-muted-text">Hemen etkinleştirilebilir, dış servis gerekmez.</span>
            <span className="mt-1 rounded-full bg-primary px-2 py-0.5 text-[10.5px] font-bold text-white">
              Önerilen
            </span>
          </button>

          <div className="flex flex-col items-start gap-2 rounded-xl border border-border p-4 opacity-70">
            <Smartphone size={18} className="text-muted-text" />
            <span className="text-sm font-bold text-foreground">SMS ile Doğrulama</span>
            <span className="text-xs text-muted-text">
              Bir SMS sağlayıcısı (örn. Twilio) bağlandığında etkinleştirilebilir.
            </span>
            <span className="mt-1 rounded-full bg-muted-bg px-2 py-0.5 text-[10.5px] font-bold text-muted-text">
              Yakında
            </span>
          </div>

          <div className="flex flex-col items-start gap-2 rounded-xl border border-border p-4 opacity-70">
            <Mail size={18} className="text-muted-text" />
            <span className="text-sm font-bold text-foreground">E-posta ile Doğrulama</span>
            <span className="text-xs text-muted-text">
              Bir e-posta (SMTP) sağlayıcısı bağlandığında etkinleştirilebilir.
            </span>
            <span className="mt-1 rounded-full bg-muted-bg px-2 py-0.5 text-[10.5px] font-bold text-muted-text">
              Yakında
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}

/* ---------------------------------------------------------------------- */
/* Sistem Logları — kapsamlı, sade dilli, filtrelenebilir log akışı        */
/* ---------------------------------------------------------------------- */

const SEVERITY_LABEL: Record<SystemLogSeverity, string> = {
  success: "Başarılı",
  info: "Bilgi",
  warning: "Uyarı",
  destructive: "Hata",
};

const SEVERITY_ICON: Record<SystemLogSeverity, React.ElementType> = {
  success: CheckCircle2,
  info: Info,
  warning: TriangleAlert,
  destructive: XCircle,
};

const SEVERITY_FILTERS: (SystemLogSeverity | "tumu")[] = ["tumu", "destructive", "warning", "info", "success"];

function SystemLogsTab() {
  const store = useKurucuStore();
  const logs = store?.systemLogs ?? [];
  const [filter, setFilter] = useState<SystemLogSeverity | "tumu">("tumu");
  const [query, setQuery] = useState("");

  const hataSayisi = logs.filter((l) => l.severity === "destructive").length;
  const uyariSayisi = logs.filter((l) => l.severity === "warning").length;
  const sonKayit = logs[0];

  const filtered = logs.filter((l) => {
    if (filter !== "tumu" && l.severity !== filter) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLocaleLowerCase("tr-TR");
    return (
      l.message.toLocaleLowerCase("tr-TR").includes(q) ||
      l.category.toLocaleLowerCase("tr-TR").includes(q) ||
      l.kaynak.toLocaleLowerCase("tr-TR").includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-card p-3.5">
          <span className="text-xs font-semibold text-muted-text">Sistem Durumu</span>
          <span className={`flex items-center gap-1.5 text-base font-bold ${hataSayisi > 0 ? "text-destructive-text" : "text-success-text"}`}>
            {hataSayisi > 0 ? <TriangleAlert size={16} /> : <CheckCircle2 size={16} />}
            {hataSayisi > 0 ? "İncelenmesi Gerekiyor" : "Sağlıklı Çalışıyor"}
          </span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl border border-amber-300 bg-warning-bg-strong p-3.5">
          <span className="text-xs font-semibold text-warning-text/80">Açık Uyarı</span>
          <span className="text-base font-bold text-warning-text">{uyariSayisi}</span>
        </div>
        <div className="flex flex-col gap-0.5 rounded-xl border border-[#FECACA] bg-destructive-bg p-3.5">
          <span className="text-xs font-semibold text-destructive-text/80">Hata Kaydı</span>
          <span className="text-base font-bold text-destructive-text">{hataSayisi}</span>
        </div>
      </div>

      {sonKayit ? (
        <p className="text-xs text-muted-text">
          Son kayıt: <span className="font-medium text-foreground">{sonKayit.time}</span> —{" "}
          {sonKayit.message}
        </p>
      ) : null}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {SEVERITY_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                filter === f
                  ? "border-primary bg-primary text-white"
                  : "border-border bg-card text-muted-text hover:border-primary hover:text-primary"
              }`}
            >
              {f === "tumu" ? "Tümü" : SEVERITY_LABEL[f]}
            </button>
          ))}
        </div>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Kullanıcı, kategori veya mesajda ara..."
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary sm:w-[280px]"
        />
      </div>

      <div className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card">
        {filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted-text">Kayıt bulunamadı.</p>
        ) : (
          filtered.map((log) => {
            const Icon = SEVERITY_ICON[log.severity];
            return (
              <div key={log.id} className="flex items-start gap-3 px-4 py-3">
                <Icon
                  size={16}
                  className={`mt-0.5 shrink-0 ${
                    log.severity === "destructive"
                      ? "text-destructive-text"
                      : log.severity === "warning"
                        ? "text-warning-text"
                        : log.severity === "success"
                          ? "text-success-text"
                          : "text-primary"
                  }`}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={log.severity}>{log.category}</Badge>
                    <span className="text-[11px] text-muted-text">{log.time}</span>
                    <span className="text-[11px] text-muted-text">· {log.kaynak}</span>
                  </div>
                  <p className="text-sm text-foreground">{log.message}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/* Yedekleme & Güvenlik — demo özelliği (bkz. mock-data.ts üstteki not)     */
/* ---------------------------------------------------------------------- */

function BackupAndSecurityTab() {
  const store = useKurucuStore();
  const backupHistory = store?.backupHistory ?? [];
  const securityChecks = store?.securityChecks ?? [];
  const [backingUp, setBackingUp] = useState(false);
  const [scanning, setScanning] = useState(false);

  const sonYedekleme = backupHistory[0];
  const kritikAcikSayisi = securityChecks.filter((c) => c.durum !== "Güvenli").length;

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900">
        <strong>Demo/Simülasyon:</strong> Bu proje şu an gerçek bir production sunucusunda çalışmadığından,
        bu sayfa gerçek bir yedekleme altyapısını değil, günlük yedekleme takibini ve güvenlik kontrol
        listesini temsil eder.
      </div>

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <DatabaseBackup size={16} className="text-primary" />
            <SectionLabel>GÜNLÜK YEDEKLEME</SectionLabel>
          </div>
          <button
            type="button"
            disabled={backingUp}
            onClick={() => {
              setBackingUp(true);
              store?.runManualBackup();
              setTimeout(() => setBackingUp(false), 1500);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {backingUp ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
            {backingUp ? "Yedekleniyor..." : "Şimdi Yedekle"}
          </button>
        </div>
        <p className="text-xs text-muted-text">
          Otomatik yedekleme her gün 03:00&apos;te çalışır ve şifreli olarak saklanır.
          {sonYedekleme ? ` Son yedekleme: ${sonYedekleme.time} (${sonYedekleme.status}).` : ""}
        </p>
        <DataTable
          columns={[
            { key: "id", label: "Yedek No" },
            { key: "time", label: "Zaman" },
            { key: "type", label: "Tür" },
            { key: "size", label: "Boyut" },
            { key: "duration", label: "Süre" },
            { key: "Durum", label: "Durum" },
          ]}
          rows={backupHistory.map((b) => ({ ...b, Durum: b.status }))}
          rowKey={(row) => row.id}
        />
      </Card>

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-primary" />
            <SectionLabel>
              GÜVENLİK TARAMASI {kritikAcikSayisi > 0 ? `(${kritikAcikSayisi} öneri)` : "(Her Şey Güvenli)"}
            </SectionLabel>
          </div>
          <button
            type="button"
            disabled={scanning}
            onClick={() => {
              setScanning(true);
              store?.rerunSecurityScan();
              setTimeout(() => setScanning(false), 1300);
            }}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {scanning ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
            {scanning ? "Taranıyor..." : "Yeniden Tara"}
          </button>
        </div>
        <div className="flex flex-col divide-y divide-border">
          {securityChecks.map((c) => (
            <div key={c.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
              <div className="flex flex-col gap-0.5">
                <span className="font-medium text-foreground">{c.baslik}</span>
                <span className="text-xs text-muted-text">{c.aciklama}</span>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <StatusBadge status={c.durum} />
                <span className="text-[11px] text-muted-text">{c.sonKontrol}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
