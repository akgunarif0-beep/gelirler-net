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
  Star,
  Truck,
  TriangleAlert,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { useMukellefStore } from "@/lib/mukellef-store";
import type { BasitBaglanti } from "@/lib/mukellef-store";
import { KARGO_FIRMALARI, type KargoFirmaTanimi } from "@/lib/kargo-entegrasyonlari";

/**
 * Ayarlar > Kargo Entegrasyonu — Yurtiçi Kargo, Sürat Kargo, DHL Express,
 * Aras Kargo, UPS, PTT Kargo, hepsiJET, BYEXPRESS, Kolay Gelsin, Scotty,
 * hepsiLojistik, OPLOG, PTS, ASE, UMT, Navlungo ve Basit Kargo için
 * bağlantı kartları. 17 taşıyıcı olduğundan (bkz. kargo-entegrasyonlari.ts)
 * her kart varsayılan olarak kapalıdır — bağlı olan veya üzerine tıklanan
 * kart genişler (accordion).
 *
 * Her kartın alan adları ilgili taşıyıcının genel API/entegrasyon
 * dökümantasyonu baz alınarak belirlendi (bkz. `kaynak` alanları), ancak
 * burada GERÇEK bir API çağrısı YAPILMAZ — "Bağlantıyı Test Et" her zaman
 * başarılı görünen bir simülasyondur.
 */
export function KargoEntegrasyonlariTab() {
  const store = useMukellefStore();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const defaultFirma = store?.defaultKargoFirmasi
    ? KARGO_FIRMALARI.find((f) => f.key === store.defaultKargoFirmasi)
    : null;

  return (
    <div className="flex flex-col gap-4 pb-4">
      <Card className="flex items-start gap-2.5 border-amber-300 bg-amber-50 text-amber-900">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" />
        <div className="text-xs leading-relaxed">
          <strong>Demo/Simülasyon:</strong> Aşağıdaki her kart, ilgili taşıyıcının kendi genel API/entegrasyon
          dökümantasyonuna göre gerçekçi alanlar içerir; ancak <strong>hiçbir kart gerçek bir kargo firmasına
          bağlanmaz.</strong> &quot;Bağlantıyı Test Et&quot; her zaman başarılı görünür, girdiğiniz kullanıcı
          adı/şifre/anahtarlar hiçbir yere gönderilmez ve gerçek gönderi/etiket oluşturulmaz. Gerçek bir taşıyıcı
          hesabınız olduğunda bu ekranın arkasındaki servis katmanı gerçek bir bağlantıyla değiştirilebilir.
        </div>
      </Card>

      {defaultFirma ? (
        <p className="flex items-center gap-2 rounded-lg bg-success-bg px-3 py-2 text-xs font-medium text-success-text">
          <Star size={14} className="shrink-0" fill="currentColor" />
          Varsayılan kargo firmanız: <strong>{defaultFirma.ad}</strong> — sipariş/irsaliye ekranlarında bu taşıyıcı
          önerilir.
        </p>
      ) : (
        <p className="rounded-lg bg-muted-bg px-3 py-2 text-xs font-medium text-muted-text">
          Henüz bir varsayılan kargo firması seçmediniz. Bağlandığınız bir taşıyıcıda &quot;Varsayılan Yap&quot;a
          tıklayarak seçebilirsiniz.
        </p>
      )}

      {KARGO_FIRMALARI.map((tanim) => (
        <KargoCard
          key={tanim.key}
          tanim={tanim}
          acik={openKey === tanim.key}
          onToggle={() => setOpenKey((prev) => (prev === tanim.key ? null : tanim.key))}
        />
      ))}
    </div>
  );
}

function KargoCard({
  tanim,
  acik,
  onToggle,
}: {
  tanim: KargoFirmaTanimi;
  acik: boolean;
  onToggle: () => void;
}) {
  const store = useMukellefStore();
  const baglanti: BasitBaglanti = store?.kargoBaglantilari[tanim.key] ?? { bagli: false, alanlar: {} };
  const varsayilan = store?.defaultKargoFirmasi === tanim.key;

  const [alanlar, setAlanlar] = useState<Record<string, string>>(baglanti.alanlar);
  const [test, setTest] = useState(false);

  const setAlan = (key: string, value: string) => setAlanlar((prev) => ({ ...prev, [key]: value }));
  const eksikAlanVar = tanim.alanlar.some((a) => a.required !== false && !(alanlar[a.key] ?? "").trim());

  const baglantiTestEt = async () => {
    if (eksikAlanVar) {
      store?.pushToast("Lütfen tüm bağlantı alanlarını doldurun.", "destructive");
      return;
    }
    setTest(true);
    await new Promise((resolve) => setTimeout(resolve, 700 + Math.random() * 500));
    setTest(false);
    store?.setKargoBaglanti(tanim.key, { bagli: true, alanlar });
    store?.pushToast(`"${tanim.ad}" bağlantısı (demo) başarılı sayıldı — gerçek bir API çağrısı yapılmadı.`, "success");
  };

  const baglantiyiKaldir = () => {
    store?.setKargoBaglanti(tanim.key, { bagli: false });
    if (varsayilan) store?.setDefaultKargoFirmasi(null);
    store?.pushToast(`"${tanim.ad}" bağlantısı kaldırıldı.`, "info");
  };

  const varsayilanYap = () => {
    store?.setDefaultKargoFirmasi(tanim.key);
    store?.pushToast(`"${tanim.ad}" varsayılan kargo firması yapıldı.`, "success");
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
            <Truck size={16} />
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
            {tanim.alanlar.map((alan) =>
              alan.type === "select" ? (
                <label key={alan.key} className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
                  {alan.label}
                  <select
                    value={alanlar[alan.key] ?? ""}
                    onChange={(e) => setAlan(alan.key, e.target.value)}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
                  >
                    <option value="">Seçiniz</option>
                    {alan.options?.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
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
              ),
            )}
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
