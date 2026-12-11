"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck, Info, Link2, Link2Off, Loader2, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useSmmmStore, type OfisEntegrasyonBaglantisi } from "@/lib/smmm-store";
import { OFIS_ENTEGRASYONLARI, type OfisEntegrasyonTanimi } from "@/lib/ofis-entegrasyonlari";

/**
 * Ayarlar > Entegrasyon Ayarları — SGK e-Bildirge, GİB e-Beyanname,
 * e-Fatura/e-Arşiv Entegratörü, e-Tebligat (PTT/GİB) ve e-Defter için
 * bağlantı kartları.
 *
 * Alan adları ilgili kurumların kendi genel kullanım kılavuzları incelenerek
 * gerçekçi biçimde belirlendi (bkz. src/lib/ofis-entegrasyonlari.ts içindeki
 * `kaynak` alanları), ancak burada GERÇEK bir API/kurum sistemine bağlanılmaz —
 * "Bağlantıyı Test Et" her zaman başarılı görünen bir simülasyondur.
 */
export function OfisEntegrasyonlariTab() {
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" />
        <div>
          <strong>Demo/Simülasyon:</strong> Aşağıdaki her kart, ilgili kurumun (SGK, GİB, özel entegratör, PTT/UETS,
          e-Defter saklayıcısı) kendi genel kullanım kılavuzuna göre gerçekçi alanlar içerir; ancak{" "}
          <strong>hiçbir kart gerçek bir kurum sistemine bağlanmaz.</strong> &quot;Bağlantıyı Test Et&quot; her zaman
          başarılı görünür ve girdiğiniz kullanıcı kodu/şifre/API anahtarı hiçbir yere gönderilmez. Gerçek kurum
          hesaplarınız (e-imza/mali mühür dahil) hazır olduğunda bu ekranın arkasındaki servis katmanı gerçek bir
          bağlantıyla değiştirilebilir.
        </div>
      </div>

      {OFIS_ENTEGRASYONLARI.map((tanim) => (
        <OfisKarti key={tanim.key} tanim={tanim} />
      ))}
    </div>
  );
}

function OfisKarti({ tanim }: { tanim: OfisEntegrasyonTanimi }) {
  const store = useSmmmStore();
  const baglanti: OfisEntegrasyonBaglantisi = store?.ofisEntegrasyonlari[tanim.key] ?? { bagli: false, alanlar: {} };

  const [alanlar, setAlanlar] = useState<Record<string, string>>(baglanti.alanlar);
  const [test, setTest] = useState(false);

  const setAlan = (key: string, value: string) => setAlanlar((prev) => ({ ...prev, [key]: value }));

  const eksikAlanVar = tanim.alanlar.some((a) => !a.opsiyonel && !(alanlar[a.key] ?? "").trim());

  const baglantiTestEt = async () => {
    if (eksikAlanVar) {
      store?.pushToast("Lütfen tüm zorunlu bağlantı alanlarını doldurun.", "destructive");
      return;
    }
    setTest(true);
    await new Promise((resolve) => setTimeout(resolve, 700 + Math.random() * 500));
    setTest(false);
    const pad = (n: number) => String(n).padStart(2, "0");
    const now = new Date();
    store?.setOfisEntegrasyonu(tanim.key, {
      bagli: true,
      alanlar,
      baglantiTarihi: `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`,
    });
    store?.pushToast(`"${tanim.ad}" bağlantısı (demo) başarılı sayıldı — gerçek bir kurum sistemine bağlanılmadı.`, "success");
  };

  const baglantiyiKaldir = () => {
    store?.setOfisEntegrasyonu(tanim.key, { bagli: false, baglantiTarihi: undefined });
    store?.pushToast(`"${tanim.ad}" bağlantısı kaldırıldı.`, "info");
  };

  return (
    <Card className="flex flex-col gap-3.5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#CCFBF1] text-[10px] font-bold text-[#0D9488]">
            {tanim.kisaAd.slice(0, 3).toUpperCase()}
          </span>
          <div>
            <h3 className="text-sm font-bold text-foreground">{tanim.ad}</h3>
            <p className="mt-0.5 max-w-xl text-xs text-muted-text">{tanim.aciklama}</p>
          </div>
        </div>
        {baglanti.bagli ? (
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#ECFDF5] px-2.5 py-1 text-xs font-semibold text-success">
            <CircleCheck size={13} />
            Bağlı (demo){baglanti.baglantiTarihi ? ` · ${baglanti.baglantiTarihi}` : ""}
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
        {tanim.alanlar.map((alan) =>
          alan.type === "select" ? (
            <label key={alan.key} className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              {alan.label}
              <select
                value={alanlar[alan.key] ?? ""}
                onChange={(e) => setAlan(alan.key, e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-[#0D9488]"
              >
                <option value="">Seçiniz</option>
                {(alan.options ?? []).map((o) => (
                  <option key={o} value={o}>
                    {o}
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
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-[#0D9488]"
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
          className="flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B7A70] disabled:opacity-60"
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
    </Card>
  );
}
