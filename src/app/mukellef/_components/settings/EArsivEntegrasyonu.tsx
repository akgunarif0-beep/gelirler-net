"use client";

import { useState } from "react";
import { Archive, Check, Clock, Loader2, Mail, Send, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { isnetArsivRaporuGonder, type ArsivRaporDurumu } from "@/lib/isnet-earsiv-servisi";

const DURUM_TONE: Record<ArsivRaporDurumu | "Hiç Gönderilmedi", string> = {
  "Hiç Gönderilmedi": "text-muted-text",
  "Rapor Hazırlanıyor": "text-amber-700",
  "GİB'e Gönderiliyor": "text-amber-700",
  "GİB Kabul Etti": "text-success",
  "GİB Tarafında Hata Oluştu": "text-destructive-text",
};

/** Ayarlar > E-Arşiv Entegrasyonu — İsNet e-Arşiv Web Servisi'ndeki
 * (SendArchiveInvoiceMail, SendArchiveInvoiceReport, SearchArchiveInvoiceReport,
 * CancelArchiveInvoice) operasyonları model alan, E-Fatura Entegratör
 * Ayarları'ndan AYRI bir mock entegrasyon sekmesi. Aynı IP-VKN bağlantısını
 * kullanır (bkz. store.eFaturaEntegrator); burada yalnızca e-Arşiv'e özgü
 * davranışlar (müşteriye otomatik e-posta, gece 00:00 GİB raporu) yönetilir. */
export function EArsivEntegrasyonuTab() {
  const store = useMukellefStore();
  const baglantiAktif = store?.eFaturaEntegrator?.aktif ?? false;
  const ayarlar = store?.eArsivAyarlari;

  const [otomatikMail, setOtomatikMail] = useState(ayarlar?.otomatikMailGonder ?? false);
  const [raporGonderiliyor, setRaporGonderiliyor] = useState(false);
  const [adimAciklama, setAdimAciklama] = useState<string | null>(null);

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    store?.setEArsivAyarlari({ otomatikMailGonder: otomatikMail });
    store?.pushToast("E-Arşiv entegrasyon ayarları kaydedildi.", "success");
  };

  const raporuGonder = async () => {
    setRaporGonderiliyor(true);
    setAdimAciklama(null);
    const sonuc = await isnetArsivRaporuGonder((adim) => {
      setAdimAciklama(adim.aciklama);
      store?.setEArsivAyarlari({ sonRaporDurumu: adim.durum });
    });
    setRaporGonderiliyor(false);
    setAdimAciklama(null);
    if (!sonuc.ok) {
      store?.pushToast(sonuc.hata, "destructive");
      return;
    }
    store?.setEArsivAyarlari({ sonRaporDurumu: "GİB Kabul Etti", sonRaporTarihi: sonuc.tarih });
    store?.pushToast(
      `Arşiv raporu (demo) GİB'e gönderildi ve kabul edildi — Rapor No: ${sonuc.raporNo}. Gerçek hayatta bu rapor her gece 00:00'da otomatik oluşturulur; bu buton yalnızca gün içi manuel/ad-hoc tetikleme simülasyonudur.`,
      "success",
    );
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <Archive size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">E-Arşiv Entegrasyonu</h3>
            <p className="text-xs text-muted-text">
              e-Arşiv Fatura&apos;ya özgü İsNet SOAP operasyonlarının (müşteriye e-posta gönderimi, GİB&apos;e
              günlük rapor) demo ayarları. Bağlantı kimliği (IP/VKN) Ayarlar &gt; E-Fatura Entegratör
              Ayarları&apos;yla ortaktır.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>Demo/Simülasyon:</strong> Bu sekmedeki hiçbir işlem (e-posta gönderimi, GİB raporu) gerçekte
            iletilmez. İsNet&apos;in gerçek e-Arşiv servisinde e-Fatura&apos;dan farklı olarak belgeler GİB ile anlık
            değil, <strong>gece 00:00&apos;da otomatik oluşturulan toplu bir rapor</strong> ile bildirilir
            (SendArchiveInvoiceReport / SearchArchiveInvoiceReport); müşteriye teslim ise doğrudan e-posta ile
            yapılır (SendArchiveInvoiceMail).
          </span>
        </div>

        {!baglantiAktif ? (
          <p className="rounded-lg bg-warning-bg-strong px-3 py-2 text-xs font-medium text-warning-text">
            Henüz bir E-Fatura Entegratör bağlantınız (IP/VKN) yok — önce Ayarlar &gt; E-Fatura Entegratör
            Ayarları&apos;ndan bağlantıyı test edin, bu sekmedeki simülasyonlar öncesinde önerilir.
          </p>
        ) : null}

        <form onSubmit={kaydet} className="flex flex-col gap-3">
          <label className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-3">
            <span className="flex items-start gap-2.5">
              <Mail size={16} className="mt-0.5 shrink-0 text-primary" />
              <span>
                <span className="block text-sm font-semibold text-foreground">
                  Arşiv faturalarını müşteriye otomatik e-posta ile gönder
                </span>
                <span className="block text-xs text-muted-text">
                  Açıksa, her e-Arşiv Fatura gönderiminde SendArchiveInvoiceMail (demo) otomatik tetiklenir.
                </span>
              </span>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={otomatikMail}
              onClick={() => setOtomatikMail((v) => !v)}
              className={
                "relative flex h-5 w-9 shrink-0 items-center rounded-full transition-colors " +
                (otomatikMail ? "bg-primary" : "bg-[#CBD5E1]")
              }
            >
              <span
                className={
                  "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform " +
                  (otomatikMail ? "translate-x-[18px]" : "translate-x-0.5")
                }
              />
            </button>
          </label>

          <button
            type="submit"
            className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            <Check size={14} />
            Kaydet
          </button>
        </form>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <Send size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">GİB Arşiv Raporu</h3>
            <p className="text-xs text-muted-text">
              Bugüne kadar gönderilen e-Arşiv Faturaları&apos;nın GİB&apos;e toplu raporu (SendArchiveInvoiceReport).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background px-3.5 py-3">
          <div className="flex items-center gap-2 text-sm">
            <Clock size={15} className="text-muted-text" />
            <span className="text-muted-text">Son rapor durumu:</span>
            <span className={`font-semibold ${DURUM_TONE[ayarlar?.sonRaporDurumu ?? "Hiç Gönderilmedi"]}`}>
              {adimAciklama ?? ayarlar?.sonRaporDurumu ?? "Hiç Gönderilmedi"}
            </span>
            {ayarlar?.sonRaporTarihi ? (
              <span className="text-muted-text">
                ({new Date(ayarlar.sonRaporTarihi).toLocaleString("tr-TR")})
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={raporuGonder}
            disabled={raporGonderiliyor}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {raporGonderiliyor ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
            {raporGonderiliyor ? "Gönderiliyor..." : "Şimdi Gönder (Demo)"}
          </button>
        </div>
        <p className="text-[11px] text-muted-text">
          Gerçek serviste bu rapor her gece 00:00&apos;da otomatik oluşturulur; yukarıdaki buton yalnızca gün içi
          manuel/ad-hoc tetikleme senaryosunu (demo) simüle eder.
        </p>
      </Card>
    </div>
  );
}
