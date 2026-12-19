"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Copy, Loader2, PlugZap, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { paytrBaglantiTesti, paytrDurumu } from "@/app/actions/paytr";
import { tarihGoster } from "./hesap-ortak";

type Durum = NonNullable<Awaited<ReturnType<typeof paytrDurumu>>>;

/**
 * PayTR Sanal POS (canlı entegrasyon) durumu. Mağaza bilgileri güvenlik
 * gereği tarayıcıdan girilmez; sunucudaki ortam değişkenlerinden okunur.
 * Burada hangi değerlerin tanımlı olduğu, bildirim URL'si, bağlantı testi ve
 * son ödemeler görünür.
 */
export function PaytrAyarlari() {
  const [d, setD] = useState<Durum | null>(null);
  const [test, setTest] = useState<{ ok: boolean; mesaj: string } | null>(null);
  const [testEdiliyor, setTestEdiliyor] = useState(false);
  const [kopya, setKopya] = useState(false);

  useEffect(() => {
    paytrDurumu().then(setD).catch(() => setD(null));
  }, []);

  if (!d) {
    return (
      <div className="flex items-center gap-2 py-4 text-xs text-muted-text">
        <Loader2 size={14} className="animate-spin" /> PayTR durumu okunuyor…
      </div>
    );
  }

  const satir = (ad: string, ortam: string, var_: boolean, not?: string) => (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs">
      <span className="flex flex-col">
        <span className="font-semibold text-foreground">{ad}</span>
        <span className="font-mono text-[10.5px] text-muted-text">{ortam}</span>
      </span>
      <span className={cn("flex items-center gap-1 font-semibold", var_ ? "text-success-text" : "text-destructive-text")}>
        {var_ ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
        {var_ ? not || "Tanımlı" : "Eksik"}
      </span>
    </div>
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {satir("Mağaza No", "PAYTR_MERCHANT_ID", d.merchantId, d.merchantIdMaske)}
        {satir("Mağaza Parola", "PAYTR_MERCHANT_KEY", d.merchantKey)}
        {satir("Mağaza Gizli Anahtar", "PAYTR_MERCHANT_SALT", d.merchantSalt)}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={cn("rounded-full px-2.5 py-1 font-semibold", d.testMode ? "bg-warning-bg-strong text-warning-text" : "bg-success-bg text-success-text")}>
          {d.testMode ? "Test modu (gerçek çekim yok)" : "Canlı mod"}
        </span>
        <span className="text-muted-text">PAYTR_TEST_MODE={d.testMode ? "1" : "0"}</span>
      </div>

      {!d.yapilandirildi ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-900">
          PayTR’nin <b>Mağaza No</b>, <b>Mağaza Parola</b> (merchant_key) ve <b>Mağaza Gizli Anahtar</b> (merchant_salt) değerleri PayTR Mağaza Paneli &gt;{" "}
          <b>BİLGİ</b> sayfasındadır. “API key var ama secret key yok” görünüyorsa eksik olan genellikle <b>Mağaza Gizli Anahtar</b>’dır; o sayfada “Mağaza
          Parola” ile birlikte listelenir. Bu değerler güvenlik gereği bu ekrandan girilmez, sunucudaki ayar dosyasına yazılır (adımlar kurulum notunda).
        </div>
      ) : null}

      <div className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-foreground">Bildirim URL (PayTR paneline yazılacak)</span>
        <div className="flex items-center gap-1.5">
          <input readOnly value={d.bildirimUrl} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-lg border border-border bg-muted-bg px-2.5 py-1.5 font-mono text-[11px]" />
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(d.bildirimUrl);
              setKopya(true);
              setTimeout(() => setKopya(false), 1800);
            }}
            className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold hover:border-primary hover:text-primary"
          >
            {kopya ? <CheckCircle2 size={13} className="text-success-text" /> : <Copy size={13} />} {kopya ? "Kopyalandı" : "Kopyala"}
          </button>
        </div>
        <span className="text-[11px] text-muted-text">PayTR Mağaza Paneli &gt; Destek &amp; Kurulum &gt; Ayarlar &gt; Bildirim URL alanına yapıştırıp kaydedin.</span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={testEdiliyor || !d.yapilandirildi}
          onClick={async () => {
            setTestEdiliyor(true);
            setTest(await paytrBaglantiTesti().catch(() => ({ ok: false, mesaj: "Sunucuya ulaşılamadı." })));
            setTestEdiliyor(false);
          }}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3696] disabled:opacity-50"
        >
          {testEdiliyor ? <Loader2 size={13} className="animate-spin" /> : <PlugZap size={13} />} Bağlantıyı test et
        </button>
        {test ? (
          <span className={cn("text-xs font-medium", test.ok ? "text-success-text" : "text-destructive-text")}>{test.mesaj}</span>
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-foreground">Son PayTR ödemeleri</span>
        {d.siparisler.length === 0 ? (
          <span className="text-xs text-muted-text">Henüz PayTR üzerinden ödeme denemesi yok.</span>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            {d.siparisler.map((s) => (
              <div key={s.merchantOid} className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2 text-xs last:border-b-0">
                <span className="min-w-0 truncate">
                  {tarihGoster(s.createdAt, true)} · {s.email}
                </span>
                <span className="text-muted-text">
                  {s.plan} · {s.donem === "yillik" ? "Yıllık" : "Aylık"}
                  {s.testMode ? " · TEST" : ""}
                </span>
                <span className="font-semibold tabular-nums">{s.tutar.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺</span>
                <span
                  title={s.hata ?? undefined}
                  className={cn(
                    "rounded-full px-2 py-0.5 font-semibold",
                    s.durum === "odendi" ? "bg-success-bg text-success-text" : s.durum === "basarisiz" ? "bg-destructive-bg text-destructive-text" : "bg-muted-bg text-muted-text",
                  )}
                >
                  {s.durum === "odendi" ? "Ödendi" : s.durum === "basarisiz" ? "Başarısız" : "Bekliyor"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
