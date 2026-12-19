"use client";

import { useState } from "react";
import { CalendarClock, Loader2, RefreshCw, Settings2 } from "lucide-react";
import { HesapYonetimModal, type HesapSekmesi } from "./hesap/HesapYonetimModal";
import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { Card, SectionLabel } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { buildLicenseDefinitions } from "@/lib/mock-data";
import { useKurucuStore, type ActiveLicenseRecord } from "@/lib/kurucu-store";
import { formatDate } from "@/lib/utils";

/** Lisans 365 gün üzerinden hesaplandığı için kalan gün, yenileme (bitiş)
 * tarihinden gerçek saate göre HER render'da canlı hesaplanır — ayrıca bir
 * "başlangıç tarihi" saklamaya gerek yoktur, zaman geçtikçe otomatik olarak
 * geriye doğru düşer. */
function kalanGunHesapla(renewalIso: string): number {
  const bitis = new Date(renewalIso).getTime();
  if (Number.isNaN(bitis)) return 0;
  return Math.ceil((bitis - Date.now()) / 86_400_000);
}

function kalanGunEtiketi(gun: number): string {
  if (gun > 0) return `${gun} gün`;
  if (gun === 0) return "Bugün doluyor";
  return `${Math.abs(gun)} gün önce doldu`;
}

const PLANLAR = ["Başlangıç", "Profesyonel", "Kurumsal"];

/** "YYYY-MM-DD" — bugünden ya da mevcut bitişten (hangisi ileriyse) itibaren */
function tarihEkle(baslangicIso: string, ay: number): string {
  const taban = Math.max(Date.now(), new Date(baslangicIso).getTime() || 0);
  const d = new Date(taban);
  d.setMonth(d.getMonth() + ay);
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Istanbul" });
}

function SummaryStat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: "success" | "warning" | "destructive" | "info";
}) {
  const toneClasses = {
    info: "border-[#BFDBFE] bg-[#EFF6FF] text-primary",
    success: "border-[#A7F3D0] bg-success-bg text-success-text",
    warning: "border-amber-300 bg-warning-bg-strong text-warning-text",
    destructive: "border-[#FECACA] bg-destructive-bg text-destructive-text",
  }[tone];
  return (
    <div className={`flex flex-col gap-0.5 rounded-xl border p-3.5 ${toneClasses}`}>
      <span className="text-xs font-semibold opacity-80">{label}</span>
      <span className="text-xl font-bold">{value}</span>
    </div>
  );
}

function LisansUzatPaneli({
  offices,
  onSubmit,
}: {
  offices: string[];
  onSubmit: (office: string, renewal: string) => void;
}) {
  const [office, setOffice] = useState(offices[0] ?? "");
  const [customOffice, setCustomOffice] = useState("");
  const [useCustom, setUseCustom] = useState(offices.length === 0);
  const [date, setDate] = useState("");

  const effectiveOffice = (useCustom ? customOffice : office).trim();

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <CalendarClock size={16} className="text-primary" />
        <SectionLabel>LİSANS UZAT / TANIMLA</SectionLabel>
      </div>
      <p className="text-xs text-muted-text">
        Bir müşterinin süresi doldu ve belirli bir tarihte ödeme yapacağını mı bildirdi? Ofisi seçip yeni
        bitiş tarihini belirleyerek lisansı anında uzatabilir ya da yeni bir müşteri için lisans tanımlayabilirsiniz.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
        <div className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Ofis / Firma</span>
          {useCustom ? (
            <input
              value={customOffice}
              onChange={(e) => setCustomOffice(e.target.value)}
              placeholder="Yeni ofis / firma adı"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          ) : (
            <select
              value={office}
              onChange={(e) => setOffice(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {offices.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          )}
          {offices.length > 0 ? (
            <button
              type="button"
              onClick={() => setUseCustom((v) => !v)}
              className="w-fit text-[11.5px] font-semibold text-primary hover:underline"
            >
              {useCustom ? "Mevcut listeden seç" : "+ Yeni ofis / müşteri tanımla"}
            </button>
          ) : null}
        </div>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Yeni Bitiş Tarihi</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <button
          type="button"
          disabled={!effectiveOffice || !date}
          onClick={() => {
            onSubmit(effectiveOffice, date);
            setDate("");
            if (useCustom) setCustomOffice("");
          }}
          className="flex h-[38px] items-center justify-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw size={14} />
          Lisansı Uzat
        </button>
      </div>
    </Card>
  );
}

export function LicensesSection({ activeSlug }: { activeSlug?: string }) {
  const store = useKurucuStore();
  const [uzatHedefi, setUzatHedefi] = useState<ActiveLicenseRecord | null>(null);
  const [modalDate, setModalDate] = useState("");
  const [modalPlan, setModalPlan] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [yonetilen, setYonetilen] = useState<{ email: string; sekme: HesapSekmesi } | null>(null);

  const activeLicenses = store?.activeLicenses ?? [];
  const offices = activeLicenses.map((l) => l.office);
  const licenseDefinitions = buildLicenseDefinitions(store?.planPricing ?? []);

  const lisanslar = activeLicenses.filter((l) => l.tur !== "deneme");
  const aktifSayi = lisanslar.filter((l) => kalanGunHesapla(l.renewal) > 30).length;
  const yakindaSayi = lisanslar.filter((l) => {
    const gun = kalanGunHesapla(l.renewal);
    return gun > 0 && gun <= 30;
  }).length;
  const suresiDolmusSayi = lisanslar.filter((l) => kalanGunHesapla(l.renewal) <= 0).length;
  const denemeSayi = activeLicenses.length - lisanslar.length;

  const aktifRows = activeLicenses.map((l) => {
    const gun = kalanGunHesapla(l.renewal);
    return {
      key: l.email ?? l.office,
      office: l.office,
      email: l.email ?? "—",
      plan: l.plan,
      seats: String(l.seats),
      renewal: formatDate(l.renewal),
      kalanGun: l.tur === "deneme" && gun > 0 ? `Denemede ${gun} gün` : kalanGunEtiketi(gun),
      Durum: l.status,
    };
  });

  const uzatAc = (key: string) => {
    const kayit = activeLicenses.find((l) => (l.email ?? l.office) === key);
    if (!kayit) return;
    setUzatHedefi(kayit);
    setModalPlan(kayit.tur === "deneme" ? "Başlangıç" : kayit.plan);
    setModalDate(tarihEkle(kayit.tur === "deneme" ? new Date().toISOString() : kayit.renewal, 12));
  };

  return (
    <>
      <TabbedTablePage
        title="Lisanslar"
        subtitle="Aktif lisansları ve lisans planı tanımlarını yönet"
        basePath="/kurucu/lisanslar"
        activeSlug={activeSlug}
        tabs={[
          {
            slug: "aktif-lisanslar",
            label: "Aktif Lisanslar",
            extra: (
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <SummaryStat label="Aktif (30+ gün kaldı)" value={String(aktifSayi)} tone="success" />
                <SummaryStat label="Yakında Yenilenecek (≤30 gün)" value={String(yakindaSayi)} tone="warning" />
                <SummaryStat label="Süresi Dolmuş" value={String(suresiDolmusSayi)} tone="destructive" />
                <SummaryStat label="Deneme Sürümünde" value={String(denemeSayi)} tone="info" />
              </div>
            ),
            searchable: true,
            searchPlaceholder: "Ofis, e-posta veya plan ara...",
            columns: [
              { key: "office", label: "Ofis / Firma" },
              { key: "email", label: "E-posta" },
              { key: "plan", label: "Plan" },
              { key: "seats", label: "Kullanıcı" },
              { key: "renewal", label: "Yenileme Tarihi" },
              { key: "kalanGun", label: "Kalan Süre" },
              { key: "Durum", label: "Durum" },
            ],
            rows: aktifRows,
            rowKey: (row) => row.key,
            onRowClick: (row) => (row.email !== "—" ? setYonetilen({ email: row.email, sekme: "genel" }) : undefined),
            renderRowActions: (row) => (
              <div className="flex items-center justify-end gap-1.5">
              {row.email !== "—" ? (
                <button
                  type="button"
                  onClick={() => setYonetilen({ email: row.email, sekme: "duzenle" })}
                  title="Hesap bilgileri, şifre linki, kontör, erişim"
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
                >
                  <Settings2 size={12} />
                  Yönet
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => (row.email !== "—" ? setYonetilen({ email: row.email, sekme: "lisans" }) : uzatAc(row.key))}
                className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
              >
                <RefreshCw size={12} />
                {row.Durum === "Deneme" || row.Durum === "Deneme Bitti" ? "Lisans Tanımla" : "Uzat"}
              </button>
              </div>
            ),
          },
          {
            slug: "lisans-tanimlari",
            label: "Lisans Tanımları",
            extra: (
              <LisansUzatPaneli
                offices={offices}
                onSubmit={(office, date) => {
                  if (!office || !date) return;
                  const kayit = activeLicenses.find((l) => l.office === office);
                  void store?.extendLicense({ office, renewal: date, email: kayit?.email });
                }}
              />
            ),
            columns: [
              { key: "plan", label: "Plan" },
              { key: "price", label: "Fiyat" },
              { key: "seats", label: "Kullanıcı Aralığı" },
              { key: "features", label: "Özellikler" },
            ],
            rows: licenseDefinitions.map(({ plan, price, seats, features }) => ({
              plan,
              price,
              seats,
              features,
            })),
          },
        ]}
      />

      {yonetilen ? (
        <HesapYonetimModal key={yonetilen.email} email={yonetilen.email} sekme={yonetilen.sekme} onClose={() => setYonetilen(null)} />
      ) : null}

      {uzatHedefi ? (
        <Modal
          title={`${uzatHedefi.office} — ${uzatHedefi.tur === "deneme" ? "Lisans Tanımla" : "Lisansı Uzat"}`}
          onClose={() => (kaydediliyor ? undefined : setUzatHedefi(null))}
        >
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-text">
              {uzatHedefi.tur === "deneme"
                ? "Bu hesap deneme sürümünde. Plan ve bitiş tarihi seçerek hesabı lisanslı hale getirebilirsiniz."
                : "Yeni bitiş tarihini seçerek lisansı uzatabilirsiniz."}
              {uzatHedefi.email ? (
                <span className="mt-1 block text-xs">
                  {uzatHedefi.email} · Müşterinin panelinde en geç 1 dakika içinde (sayfa yenilenince) güncellenir.
                </span>
              ) : (
                <span className="mt-1 block text-xs">Bu satır demo verisidir; değişiklik kaydedilmez.</span>
              )}
            </p>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Plan</span>
              <select
                value={modalPlan}
                onChange={(e) => setModalPlan(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                {PLANLAR.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Yeni Bitiş Tarihi</span>
              <input
                type="date"
                value={modalDate}
                onChange={(e) => setModalDate(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { etiket: "+1 ay", ay: 1 },
                { etiket: "+3 ay", ay: 3 },
                { etiket: "+6 ay", ay: 6 },
                { etiket: "+1 yıl", ay: 12 },
              ].map((s) => (
                <button
                  key={s.ay}
                  type="button"
                  onClick={() =>
                    setModalDate(
                      tarihEkle(uzatHedefi.tur === "deneme" ? new Date().toISOString() : uzatHedefi.renewal, s.ay),
                    )
                  }
                  className="rounded-full border border-border px-2.5 py-1 text-xs font-semibold text-muted-text hover:border-primary hover:text-primary"
                >
                  {s.etiket}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={kaydediliyor}
                onClick={() => setUzatHedefi(null)}
                className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-muted-text hover:bg-muted-bg"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={!modalDate || kaydediliyor}
                onClick={async () => {
                  if (!store) return;
                  setKaydediliyor(true);
                  const ok = await store.extendLicense({
                    office: uzatHedefi.office,
                    renewal: modalDate,
                    plan: modalPlan || undefined,
                    email: uzatHedefi.email,
                  });
                  setKaydediliyor(false);
                  if (ok) setUzatHedefi(null);
                }}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {kaydediliyor ? <Loader2 size={14} className="animate-spin" /> : null}
                Kaydet
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
