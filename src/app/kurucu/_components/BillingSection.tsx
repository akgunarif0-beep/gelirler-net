"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CreditCard, FileSignature, Info, Loader2, Pencil, TriangleAlert } from "lucide-react";
import { TabbedTablePage } from "@/components/panel/TabbedTablePage";
import { Modal } from "@/components/ui/Modal";
import { KrediKartiOdemeModal } from "@/components/ui/KrediKartiOdemeModal";
import { plans } from "@/lib/mock-data";
import { useKurucuStore, type KurucuFaturaRow } from "@/lib/kurucu-store";
import { isnetBelgeGonder } from "@/lib/isnet-efatura-servisi";
import { formatCurrency, formatDate } from "@/lib/utils";
import { HalkbankSanalPosModal } from "./HalkbankSanalPosModal";

function PlanPricingEditor() {
  const store = useKurucuStore();
  const planPricing = store?.planPricing ?? [];
  const [editing, setEditing] = useState<string | null>(null);
  const [monthlyDraft, setMonthlyDraft] = useState("");
  const [yearlyDraft, setYearlyDraft] = useState("");

  const startEdit = (plan: string, monthly: number, yearlyMonthly: number) => {
    setEditing(plan);
    setMonthlyDraft(String(monthly));
    setYearlyDraft(String(yearlyMonthly));
  };

  const save = (plan: string) => {
    const monthly = Number(monthlyDraft.replace(/[^\d]/g, ""));
    const yearlyMonthly = Number(yearlyDraft.replace(/[^\d]/g, ""));
    if (!monthly || !yearlyMonthly) {
      store?.pushToast("Lütfen geçerli bir fiyat girin.", "destructive");
      return;
    }
    store?.updatePlanPricing(plan, { monthly, yearlyMonthly });
    setEditing(null);
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-bold text-foreground">Abonelik Fiyatlandırması</span>
        <span className="text-xs text-muted-text">
          /fiyatlandirma sayfasında gösterilen aylık ve yıllık (aylık eşdeğeri) fiyatları buradan güncelleyin. Kurumsal plan özel teklifle fiyatlandırıldığı için buradan düzenlenmez.
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {planPricing
          .filter((p) => !p.custom)
          .map((p) => {
            const isEditing = editing === p.plan;
            return (
              <div
                key={p.plan}
                className="flex flex-col gap-2.5 rounded-lg border border-border bg-background p-3.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-foreground">{p.plan}</span>
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() => startEdit(p.plan, p.monthly, p.yearlyMonthly)}
                      className="flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
                    >
                      <Pencil size={11} />
                      Düzenle
                    </button>
                  ) : null}
                </div>
                {isEditing ? (
                  <div className="flex flex-col gap-2.5">
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="font-medium text-muted-text">Aylık Fiyat (₺)</span>
                      <input
                        inputMode="numeric"
                        value={monthlyDraft}
                        onChange={(e) => setMonthlyDraft(e.target.value)}
                        className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="font-medium text-muted-text">Yıllık Ödemede Aylık Eşdeğer (₺)</span>
                      <input
                        inputMode="numeric"
                        value={yearlyDraft}
                        onChange={(e) => setYearlyDraft(e.target.value)}
                        className="rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                      />
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => save(p.plan)}
                        className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
                      >
                        <Check size={12} />
                        Kaydet
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditing(null)}
                        className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-muted-text hover:bg-muted-bg"
                      >
                        Vazgeç
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-4 text-sm">
                    <div className="flex flex-col">
                      <span className="text-[11px] text-muted-text">Aylık</span>
                      <span className="font-bold text-foreground">{formatCurrency(p.monthly)}</span>
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[11px] text-muted-text">Yıllık (aylık eşdeğer)</span>
                      <span className="font-bold text-foreground">{formatCurrency(p.yearlyMonthly)}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
      </div>
      <p className="rounded-lg bg-[#EFF6FF] px-3 py-2 text-[12.5px] text-primary">
        Burada yaptığınız bir değişiklik sunucuya kaydedilir ve halka açık
        /fiyatlandirma sayfasında sayfa yeniden yüklendiğinde gerçekten
        görünür (gerçek bir veritabanı yerine basit bir dosyada tutulur).
      </p>
    </div>
  );
}

function parseTutar(amount: string): number {
  return Number(amount.replace(/[^\d]/g, "")) || 0;
}

export function BillingSection({ activeSlug }: { activeSlug?: string }) {
  const store = useKurucuStore();
  const [kesiliyorId, setKesiliyorId] = useState<string | null>(null);
  const [odemeFaturasi, setOdemeFaturasi] = useState<KurucuFaturaRow | null>(null);
  const [detayFaturasi, setDetayFaturasi] = useState<KurucuFaturaRow | null>(null);

  if (!store) return null;

  const { faturalar, odemeler, billing } = store;
  const eFaturaAktif = billing.eFaturaEntegratoru.aktif;
  const posAktif = billing.pos.connected;

  const faturaKes = async (fatura: KurucuFaturaRow) => {
    if (!eFaturaAktif) {
      store.pushToast(
        "e-Fatura kesmeden önce Ayarlar > Faturalama & Entegrasyon'dan İsNet e-Fatura entegratörünü bağlayın.",
        "destructive",
      );
      return;
    }
    setKesiliyorId(fatura.id);
    const sonuc = await isnetBelgeGonder({
      faturaNo: fatura.id,
      entegrator: "İsnet",
      aliciUnvan: fatura.office,
      // gelirler.net'in SMMM/YMM müşterileri, demo basitleştirmesiyle her
      // zaman e-Fatura mükellefi kabul edilir (gerçek akışta GİB kimlik
      // sorgusu/cari kaydı sonucuna göre e-Fatura/e-Arşiv ayrımı yapılır).
      aliciEFaturaMukellefi: true,
      toplamTutar: parseTutar(fatura.amount),
      paraBirimi: "TRY",
    });
    setKesiliyorId(null);
    if (!sonuc.ok) {
      store.pushToast(sonuc.hata, "destructive");
      return;
    }
    store.faturaKesSonucuKaydet(fatura.id, {
      ettn: sonuc.ettn,
      belgeTipi: sonuc.belgeTipi,
      gonderimZamani: sonuc.gonderimZamani,
    });
  };

  const renderFaturaActions = (row: Record<string, string>) => {
    const fatura = faturalar.find((f) => f.id === row.id);
    if (!fatura) return null;
    const kesiliyor = kesiliyorId === fatura.id;
    return (
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setDetayFaturasi(fatura)}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
        >
          <Info size={12} />
          Detaylar
        </button>
        {fatura.status === "Taslak" ? (
          <button
            type="button"
            onClick={() => faturaKes(fatura)}
            disabled={kesiliyor || !eFaturaAktif}
            title={eFaturaAktif ? undefined : "Önce Ayarlar > Faturalama & Entegrasyon'dan e-Fatura entegratörünü bağlayın"}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {kesiliyor ? <Loader2 size={12} className="animate-spin" /> : <FileSignature size={12} />}
            {kesiliyor ? "Kesiliyor..." : "Fatura Kes"}
          </button>
        ) : fatura.status !== "Ödendi" ? (
          <button
            type="button"
            onClick={() => setOdemeFaturasi(fatura)}
            disabled={!posAktif}
            title={posAktif ? undefined : "Önce Ayarlar > Faturalama & Entegrasyon'dan Sanal POS bağlantısı kurun"}
            className="flex items-center gap-1.5 rounded-lg bg-success px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <CreditCard size={12} />
            Ödeme Al
          </button>
        ) : null}
      </div>
    );
  };

  const odemeTamamlandi = (yontem: string) => {
    if (!odemeFaturasi) return;
    store.faturaOdemeKaydet(odemeFaturasi.id, yontem);
    setOdemeFaturasi(null);
  };

  return (
    <>
      <TabbedTablePage
        title="Abonelik & Faturalama"
        subtitle="Faturalar, ödemeler ve plan bazlı gelir dağılımı"
        basePath="/kurucu/abonelik-faturalama"
        activeSlug={activeSlug}
        tabs={[
          {
            slug: "faturalar",
            label: "Faturalar",
            extra: (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
                <TriangleAlert size={15} className="mt-0.5 shrink-0" />
                <span>
                  <strong>Demo/Simülasyon:</strong> &quot;Fatura Kes&quot; İsNet e-Fatura entegratörünü, &quot;Ödeme
                  Al&quot; bağlı Sanal POS&apos;u (Halkbank seçiliyse 3D Secure akışıyla) simüle eder — hiçbir gerçek
                  belge GİB&apos;e iletilmez, hiçbir gerçek ödeme işlenmez. Bağlantıları{" "}
                  <Link href="/kurucu/ayarlar/faturalama-entegrasyon" className="font-semibold text-primary hover:underline">
                    Ayarlar &gt; Faturalama &amp; Entegrasyon
                  </Link>{" "}
                  ekranından kurabilirsiniz.
                </span>
              </div>
            ),
            columns: [
              { key: "id", label: "Fatura No" },
              { key: "office", label: "Ofis / Firma" },
              { key: "amount", label: "Tutar" },
              { key: "date", label: "Tarih" },
              { key: "status", label: "Durum" },
            ],
            rows: faturalar,
            renderRowActions: renderFaturaActions,
            rowKey: (r) => r.id,
          },
          {
            slug: "odemeler",
            label: "Ödemeler",
            columns: [
              { key: "id", label: "Ödeme No" },
              { key: "office", label: "Ofis / Firma" },
              { key: "amount", label: "Tutar" },
              { key: "method", label: "Yöntem" },
              { key: "date", label: "Tarih" },
            ],
            rows: odemeler,
            rowKey: (r) => r.id,
          },
          {
            slug: "planlar",
            label: "Planlar",
            extra: <PlanPricingEditor />,
            columns: [
              { key: "plan", label: "Plan" },
              { key: "subscribers", label: "Abone Sayısı" },
              { key: "mrr", label: "Aylık Gelir (MRR)" },
            ],
            rows: plans.map((p) => ({ ...p, subscribers: String(p.subscribers) })),
          },
        ]}
      />

      {detayFaturasi ? (
        <Modal title={`Fatura Detayı — ${detayFaturasi.id}`} onClose={() => setDetayFaturasi(null)}>
          <div className="flex flex-col gap-2 text-sm">
            {[
              ["Ofis / Firma", detayFaturasi.office],
              ["Tutar", detayFaturasi.amount],
              ["Tarih", detayFaturasi.date],
              ["Durum", detayFaturasi.status],
              ["Belge Tipi", detayFaturasi.belgeTipi || "—"],
              ["ETTN", detayFaturasi.ettn || "—"],
              ["Gönderim Zamanı", detayFaturasi.gonderimZamani ? formatDate(detayFaturasi.gonderimZamani) : "—"],
            ].map(([label, value]) => (
              <div
                key={label}
                className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2"
              >
                <span className="text-muted-text">{label}</span>
                <span className="font-medium text-foreground">{value}</span>
              </div>
            ))}
          </div>
        </Modal>
      ) : null}

      {odemeFaturasi && billing.pos.provider === "Halkbank" ? (
        <HalkbankSanalPosModal
          title={`${odemeFaturasi.id} için Ödeme Al`}
          summaryLabel={`${odemeFaturasi.office} — ${odemeFaturasi.id}`}
          amountLabel={odemeFaturasi.amount}
          onClose={() => setOdemeFaturasi(null)}
          onSuccess={() => odemeTamamlandi("Halkbank Sanal POS")}
        />
      ) : odemeFaturasi ? (
        <KrediKartiOdemeModal
          title={`${odemeFaturasi.id} için Ödeme Al`}
          summaryLabel={`${odemeFaturasi.office} — ${odemeFaturasi.id}`}
          amountLabel={odemeFaturasi.amount}
          onClose={() => setOdemeFaturasi(null)}
          onSuccess={() => odemeTamamlandi(`${billing.pos.provider} ile Kredi Kartı`)}
        />
      ) : null}
    </>
  );
}
