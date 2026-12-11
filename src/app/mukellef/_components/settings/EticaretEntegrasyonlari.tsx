"use client";

import { useState } from "react";
import {
  CircleAlert,
  CircleCheck,
  CreditCard,
  Info,
  Link2,
  Link2Off,
  Loader2,
  ShoppingBag,
  Store,
  TriangleAlert,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { useMukellefStore, type EticaretBaglanti } from "@/lib/mukellef-store";
import {
  ETICARET_PLATFORMLARI,
  ETICARET_PLATFORM_TIPI_RENGI,
  type EticaretPlatformTanimi,
  type EticaretPlatformTipi,
} from "@/lib/eticaret-entegrasyonlari";

const TIP_IKONU: Record<EticaretPlatformTipi, React.ElementType> = {
  Pazaryeri: ShoppingBag,
  "E-Ticaret Altyapısı": Store,
  "Ödeme Sistemi": CreditCard,
};

/**
 * Ayarlar > E-Ticaret Entegrasyonları — Hepsiburada, Trendyol, İkas,
 * İdeasoft, Ticimax, Shopify ve Shopier için bağlantı kartları.
 *
 * Her kartın alan adları (Merchant ID, Client Secret, Üye Kodu vb.) ve
 * "yetenekler" listesi ilgili sağlayıcının kendi genel/yayınlanan API
 * dökümantasyonu incelenerek belirlendi (bkz. src/lib/eticaret-entegrasyonlari.ts
 * içindeki `kaynak` alanları). Ancak burada GERÇEK bir API çağrısı YAPILMAZ —
 * "Bağlantıyı Test Et" her zaman başarılı görünen bir simülasyondur. Gerçek
 * bir mağaza/API hesabınız olduğunda, sunucu tarafında bu sağlayıcıya özel
 * gerçek bir istemci (fetch/OAuth/SOAP) bu katmanın yerine geçebilir.
 */
export function EticaretEntegrasyonlariTab() {
  return (
    <div className="flex flex-col gap-4 pb-4">
      <Card className="flex items-start gap-2.5 border-amber-300 bg-amber-50 text-amber-900">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" />
        <div className="text-xs leading-relaxed">
          <strong>Demo/Simülasyon:</strong> Aşağıdaki her kart, ilgili sağlayıcının (Hepsiburada, Trendyol, İkas,
          İdeasoft, Ticimax, Shopify, Shopier) kendi genel API dökümantasyonuna göre gerçekçi alanlar içerir; ancak{" "}
          <strong>hiçbir kart gerçek bir mağaza/API&apos;ye bağlanmaz.</strong> &quot;Bağlantıyı Test Et&quot; her zaman
          başarılı görünür, girdiğiniz anahtarlar/parolalar hiçbir yere gönderilmez ve senkronizasyon anahtarları
          yalnızca ekranda &quot;açık&quot; görünür — gerçek sipariş/stok/fatura verisi çekilmez veya gönderilmez.
          Gerçek bir entegratör/mağaza hesabınız olduğunda bu ekranın arkasındaki servis katmanı gerçek bir
          bağlantıyla değiştirilebilir.
        </div>
      </Card>

      {ETICARET_PLATFORMLARI.map((tanim) => (
        <PlatformCard key={tanim.key} tanim={tanim} />
      ))}
    </div>
  );
}

function PlatformCard({ tanim }: { tanim: EticaretPlatformTanimi }) {
  const store = useMukellefStore();
  const baglanti: EticaretBaglanti = store?.eticaretBaglantilari[tanim.key] ?? {
    bagli: false,
    alanlar: {},
    siparisSenkron: false,
    stokFiyatSenkron: false,
    faturaEslestirme: false,
  };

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
    store?.setEticaretBaglanti(tanim.key, { bagli: true, alanlar });
    store?.pushToast(
      `"${tanim.ad}" bağlantısı (demo) başarılı sayıldı — gerçek bir API çağrısı yapılmadı.`,
      "success",
    );
  };

  const baglantiyiKaldir = () => {
    store?.setEticaretBaglanti(tanim.key, {
      bagli: false,
      siparisSenkron: false,
      stokFiyatSenkron: false,
      faturaEslestirme: false,
    });
    store?.pushToast(`"${tanim.ad}" bağlantısı kaldırıldı.`, "info");
  };

  const senkronDegistir = (alan: "siparisSenkron" | "stokFiyatSenkron" | "faturaEslestirme") => {
    store?.setEticaretBaglanti(tanim.key, { [alan]: !baglanti[alan] });
  };

  const Icon = TIP_IKONU[tanim.tip];

  return (
    <Card className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <Icon size={16} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-foreground">{tanim.ad}</h3>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                  ETICARET_PLATFORM_TIPI_RENGI[tanim.tip],
                )}
              >
                {tanim.tip}
              </span>
            </div>
            <p className="mt-0.5 max-w-xl text-xs text-muted-text">{tanim.aciklama}</p>
          </div>
        </div>
        {baglanti.bagli ? (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-success">
            <CircleCheck size={13} />
            Bağlı (demo)
          </span>
        ) : (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-muted-bg px-2.5 py-1 text-xs font-medium text-muted-text">
            <CircleAlert size={13} />
            Bağlı değil
          </span>
        )}
      </div>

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
          <button
            type="button"
            onClick={baglantiyiKaldir}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-destructive-text hover:text-destructive-text"
          >
            <Link2Off size={13} />
            Bağlantıyı Kaldır
          </button>
        ) : null}
      </div>

      {baglanti.bagli ? (
        <div className="flex flex-col gap-2.5 border-t border-border pt-3.5">
          <SenkronSatiri
            label="Sipariş Senkronizasyonu"
            aciklama="Yeni siparişleri bu panele (demo) yansıtır."
            acik={baglanti.siparisSenkron}
            onToggle={() => senkronDegistir("siparisSenkron")}
          />
          <SenkronSatiri
            label="Stok / Fiyat Senkronizasyonu"
            aciklama="Stok ve fiyat değişikliklerini karşılıklı (demo) eşitler."
            acik={baglanti.stokFiyatSenkron}
            onToggle={() => senkronDegistir("stokFiyatSenkron")}
          />
          <SenkronSatiri
            label="Fatura Eşleştirme"
            aciklama="Kesilen faturaları ilgili siparişle (demo) ilişkilendirir."
            acik={baglanti.faturaEslestirme}
            onToggle={() => senkronDegistir("faturaEslestirme")}
          />
        </div>
      ) : null}
    </Card>
  );
}

function SenkronSatiri({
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
