"use client";

import { useState } from "react";
import {
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Info,
  Link2,
  Link2Off,
  Loader2,
  MessageSquare,
  Send,
  Star,
  TriangleAlert,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { useMukellefStore, type BasitBaglanti, type SmsBildirimAyarlari } from "@/lib/mukellef-store";
import { SMS_SAGLAYICILARI, type SmsSaglayiciTanimi } from "@/lib/sms-entegrasyonlari";

/**
 * Ayarlar > SMS Ayarları — Netgsm, İleti Merkezi, Verimor, Infobip,
 * Mutlucell, Bulutfon, Dakik SMS, JetSMS, Posta Güvercini, EdeSMS, Vatan
 * SMS ve Gold Mesaj için bağlantı kartları (bkz. sms-entegrasyonlari.ts —
 * Türkiye'de yaygın kullanılan SMS API sağlayıcılarından temsili bir küme)
 * + hangi otomatik olaylarda (fatura kesildiğinde, sipariş durumu
 * değiştiğinde, ödeme hatırlatıcısında) SMS gönderileceğini belirleyen bir
 * bildirim ayarları bölümü ve bir "Test SMS Gönder" alanı.
 *
 * Her kartın alan adları ilgili sağlayıcının genel API dökümantasyonu baz
 * alınarak belirlendi (bkz. `kaynak` alanları), ancak burada GERÇEK bir SMS
 * gönderilmez — tüm işlemler simülasyondur.
 */
export function SmsAyarlariTab() {
  const store = useMukellefStore();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const defaultSaglayici = store?.defaultSmsSaglayici
    ? SMS_SAGLAYICILARI.find((s) => s.key === store.defaultSmsSaglayici)
    : null;

  return (
    <div className="flex flex-col gap-4 pb-4">
      <Card className="flex items-start gap-2.5 border-amber-300 bg-amber-50 text-amber-900">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" />
        <div className="text-xs leading-relaxed">
          <strong>Demo/Simülasyon:</strong> Aşağıdaki her kart, ilgili SMS sağlayıcısının kendi genel API
          dökümantasyonuna göre gerçekçi alanlar içerir; ancak <strong>hiçbir kart gerçek bir SMS API&apos;sine
          bağlanmaz.</strong> &quot;Bağlantıyı Test Et&quot; ve &quot;Test SMS Gönder&quot; her zaman başarılı
          görünür, girdiğiniz kullanıcı adı/şifre/anahtarlar hiçbir yere gönderilmez ve gerçekte hiçbir SMS iletilmez.
        </div>
      </Card>

      {defaultSaglayici ? (
        <p className="flex items-center gap-2 rounded-lg bg-success-bg px-3 py-2 text-xs font-medium text-success-text">
          <Star size={14} className="shrink-0" fill="currentColor" />
          Varsayılan SMS sağlayıcınız: <strong>{defaultSaglayici.ad}</strong> — aşağıdaki bildirim ayarları bu
          sağlayıcı üzerinden (demo) gönderilir.
        </p>
      ) : (
        <p className="rounded-lg bg-muted-bg px-3 py-2 text-xs font-medium text-muted-text">
          Henüz bir varsayılan SMS sağlayıcısı seçmediniz. Bağlandığınız bir sağlayıcıda &quot;Varsayılan Yap&quot;a
          tıklayarak seçebilirsiniz.
        </p>
      )}

      {defaultSaglayici ? <BildirimAyarlari saglayiciAdi={defaultSaglayici.ad} /> : null}

      {SMS_SAGLAYICILARI.map((tanim) => (
        <SmsCard
          key={tanim.key}
          tanim={tanim}
          acik={openKey === tanim.key}
          onToggle={() => setOpenKey((prev) => (prev === tanim.key ? null : tanim.key))}
        />
      ))}
    </div>
  );
}

function BildirimAyarlari({ saglayiciAdi }: { saglayiciAdi: string }) {
  const store = useMukellefStore();
  const ayarlar: SmsBildirimAyarlari = store?.smsBildirimAyarlari ?? {
    faturaKesildiginde: false,
    siparisDurumDegistiginde: false,
    odemeHatirlatici: false,
  };
  const [testNo, setTestNo] = useState("");
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const toggle = (alan: keyof SmsBildirimAyarlari) => {
    store?.setSmsBildirimAyarlari({ [alan]: !ayarlar[alan] });
  };

  const testSmsGonder = async () => {
    if (!testNo.trim()) {
      store?.pushToast("Lütfen bir telefon numarası girin.", "destructive");
      return;
    }
    setGonderiliyor(true);
    await new Promise((resolve) => setTimeout(resolve, 600 + Math.random() * 500));
    setGonderiliyor(false);
    store?.pushToast(`Test SMS'i ${testNo} numarasına (demo) gönderildi — ${saglayiciAdi} üzerinden.`, "success");
    setTestNo("");
  };

  return (
    <Card className="flex flex-col gap-3.5">
      <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Otomatik SMS Bildirimleri</h3>
      <BildirimSatiri
        label="Fatura Kesildiğinde"
        aciklama="Bir fatura oluşturulduğunda müşteriye (demo) bilgilendirme SMS'i gönderir."
        acik={ayarlar.faturaKesildiginde}
        onToggle={() => toggle("faturaKesildiginde")}
      />
      <BildirimSatiri
        label="Sipariş Durumu Değiştiğinde"
        aciklama="E-Ticaret siparişi faturalandığında/iptal olduğunda müşteriye (demo) SMS gönderir."
        acik={ayarlar.siparisDurumDegistiginde}
        onToggle={() => toggle("siparisDurumDegistiginde")}
      />
      <BildirimSatiri
        label="Ödeme Hatırlatıcısı"
        aciklama="Vadesi yaklaşan/geçen faturalar için müşteriye (demo) hatırlatma SMS'i gönderir."
        acik={ayarlar.odemeHatirlatici}
        onToggle={() => toggle("odemeHatirlatici")}
      />

      <div className="flex flex-wrap items-end gap-2 border-t border-border pt-3.5">
        <label className="flex flex-1 min-w-[180px] flex-col gap-1 text-xs font-semibold text-muted-text">
          Test SMS Gönder
          <input
            value={testNo}
            onChange={(e) => setTestNo(e.target.value)}
            placeholder="05XX XXX XX XX"
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          />
        </label>
        <button
          type="button"
          onClick={testSmsGonder}
          disabled={gonderiliyor}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:opacity-60"
        >
          {gonderiliyor ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
          {gonderiliyor ? "Gönderiliyor..." : "Test SMS Gönder"}
        </button>
      </div>
    </Card>
  );
}

function BildirimSatiri({
  label,
  aciklama,
  acik,
  onToggle,
}: {
  label: string;
  aciklama: string;
  acik: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs font-semibold text-foreground">{label}</p>
        <p className="text-[11px] text-muted-text">{aciklama}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={acik}
        aria-label={label}
        onClick={onToggle}
        className={cn(
          "relative flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
          acik ? "bg-primary" : "bg-[#CBD5E1]",
        )}
      >
        <span
          className={cn(
            "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
            acik ? "translate-x-[18px]" : "translate-x-0.5",
          )}
        />
      </button>
    </div>
  );
}

function SmsCard({
  tanim,
  acik,
  onToggle,
}: {
  tanim: SmsSaglayiciTanimi;
  acik: boolean;
  onToggle: () => void;
}) {
  const store = useMukellefStore();
  const baglanti: BasitBaglanti = store?.smsBaglantilari[tanim.key] ?? { bagli: false, alanlar: {} };
  const varsayilan = store?.defaultSmsSaglayici === tanim.key;

  const [alanlar, setAlanlar] = useState<Record<string, string>>(baglanti.alanlar);
  const [test, setTest] = useState(false);

  const setAlan = (key: string, value: string) => setAlanlar((prev) => ({ ...prev, [key]: value }));
  const eksikAlanVar = tanim.alanlar.some((a) => !(alanlar[a.key] ?? "").trim());

  const baglantiTestEt = async () => {
    if (eksikAlanVar) {
      store?.pushToast("Lütfen tüm bağlantı alanlarını doldurun.", "destructive");
      return;
    }
    setTest(true);
    await new Promise((resolve) => setTimeout(resolve, 700 + Math.random() * 500));
    setTest(false);
    store?.setSmsBaglanti(tanim.key, { bagli: true, alanlar });
    store?.pushToast(`"${tanim.ad}" bağlantısı (demo) başarılı sayıldı — gerçek bir API çağrısı yapılmadı.`, "success");
  };

  const baglantiyiKaldir = () => {
    store?.setSmsBaglanti(tanim.key, { bagli: false });
    if (varsayilan) store?.setDefaultSmsSaglayici(null);
    store?.pushToast(`"${tanim.ad}" bağlantısı kaldırıldı.`, "info");
  };

  const varsayilanYap = () => {
    store?.setDefaultSmsSaglayici(tanim.key);
    store?.pushToast(`"${tanim.ad}" varsayılan SMS sağlayıcısı yapıldı.`, "success");
  };

  return (
    <Card className="flex flex-col gap-0 p-0">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <MessageSquare size={16} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-sm font-bold text-foreground">{tanim.ad}</h3>
              {varsayilan ? (
                <span className="flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                  <Star size={9} fill="currentColor" />
                  Varsayılan
                </span>
              ) : null}
            </div>
            <p className="mt-0.5 max-w-xl text-xs text-muted-text">{tanim.aciklama}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {baglanti.bagli ? (
            <span className="flex items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-success">
              <CircleCheck size={13} />
              Bağlı (demo)
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full bg-muted-bg px-2.5 py-1 text-xs font-medium text-muted-text">
              <CircleAlert size={13} />
              Bağlı değil
            </span>
          )}
          <ChevronDown size={16} className={cn("text-muted-text transition-transform", acik && "rotate-180")} />
        </div>
      </button>

      {acik ? (
        <div className="flex flex-col gap-3.5 border-t border-border px-4 pb-4 pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {tanim.yetenekler.map((y) => (
              <span
                key={y}
                className="rounded-full border border-border bg-muted-bg px-2 py-0.5 text-[10.5px] font-medium text-foreground/70"
              >
                {y}
              </span>
            ))}
          </div>

          <p className="text-[11px] font-medium text-muted-text">{tanim.authAciklama}</p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {tanim.alanlar.map((alan) => (
              <label key={alan.key} className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
                {alan.label}
                <input
                  type={alan.type === "password" ? "password" : "text"}
                  value={alanlar[alan.key] ?? ""}
                  onChange={(e) => setAlan(alan.key, e.target.value)}
                  placeholder={alan.placeholder}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                />
              </label>
            ))}
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-muted-bg px-3 py-2 text-[11px] text-muted-text">
            <Info size={13} className="mt-0.5 shrink-0" />
            <span>{tanim.not}</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3.5">
            <button
              type="button"
              onClick={baglantiTestEt}
              disabled={test}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:opacity-60"
            >
              {test ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />}
              {test ? "Test ediliyor..." : baglanti.bagli ? "Yeniden Bağla (Demo)" : "Bağlantıyı Test Et (Demo)"}
            </button>
            {baglanti.bagli ? (
              <>
                {!varsayilan ? (
                  <button
                    type="button"
                    onClick={varsayilanYap}
                    className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
                  >
                    <Star size={13} />
                    Varsayılan Yap
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={baglantiyiKaldir}
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-destructive-text hover:text-destructive-text"
                >
                  <Link2Off size={13} />
                  Bağlantıyı Kaldır
                </button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </Card>
  );
}
