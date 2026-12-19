"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckSquare, Eye, FileCheck2, Info, PackageCheck, ShoppingBag, Truck, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore, type EticaretSiparis } from "@/lib/mukellef-store";
import { ETICARET_PLATFORMLARI, ETICARET_PLATFORM_TIPI_RENGI } from "@/lib/eticaret-entegrasyonlari";
import { KARGO_FIRMALARI } from "@/lib/kargo-entegrasyonlari";
import { printKargoBarkodu } from "@/lib/export-utils";
import { cn } from "@/lib/utils";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

/** Sipariş > E-Ticaret Siparişleri — Ayarlar > E-Ticaret Entegrasyonları'nda
 * tanımlı pazaryeri/altyapılardan (bkz. eticaret-entegrasyonlari.ts) "gelen"
 * mock siparişleri listeler (store.eticaretSiparisleri). "Yeni" durumundaki
 * siparişler toplu (checkbox) veya tek tek (sipariş detayı) faturaya
 * dönüştürülebilir; Ayarlar > Kargo Entegrasyonu'nda bağlı bir taşıyıcı
 * platforma eşlenmişse sipariş detayından "Kargo Barkodu Yazdır" da
 * yapılabilir (bkz. platformKargoEslemeleri, ör. Trendyol -> DHL Express,
 * Hepsiburada -> hepsiJET). Liste ayrıca platforma göre filtrelenebilir.
 * Bildirim zili (MukellefHeader.tsx) ve dashboard'un sağ panelindeki "Yeni
 * Siparişler" kartı da aynı veriyi okur — oradan tıklanan bir sipariş buraya
 * `?highlight=<id>` ile yönlendirilir. */

const DURUM_TONE: Record<EticaretSiparis["durum"], "info" | "success" | "destructive"> = {
  Yeni: "info",
  Faturalandı: "success",
  İptal: "destructive",
};

function platformOf(key: string) {
  return ETICARET_PLATFORMLARI.find((p) => p.key === key);
}

function kargoFirmasiOf(key: string | undefined) {
  return key ? KARGO_FIRMALARI.find((f) => f.key === key) : undefined;
}

function paraToSayi(deger: string): number {
  const temiz = (deger ?? "").replace(/[^\d,.-]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(temiz);
  return Number.isFinite(n) ? n : 0;
}

function bugunTr() {
  return new Date().toLocaleDateString("tr-TR");
}

export function EticaretSiparisleri() {
  const store = useMukellefStore();
  const siparisler = useMemo(() => store?.eticaretSiparisleri ?? [], [store]);

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [platformFiltre, setPlatformFiltre] = useState<string | null>(null);
  const [detayId, setDetayId] = useState<string | null>(null);
  const [eslemeAcik, setEslemeAcik] = useState(false);

  // highlightId, sunucu tarafı render ile eşleşmesi için ilk render'da her
  // zaman null başlar (SSR'da window yok) — URL'deki ?highlight= değeri bu
  // yüzden bir lazy useState initializer yerine mount sonrası bir effect'te
  // (hydration mismatch oluşturmadan) okunur.
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const highlightRef = useRef<HTMLTableRowElement | null>(null);

  useEffect(() => {
    const h = new URLSearchParams(window.location.search).get("highlight");
    if (!h) return;
    const t = setTimeout(() => setHighlightId(h), 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!highlightId) return;
    const t = setTimeout(() => setHighlightId(null), 3000);
    return () => clearTimeout(t);
  }, [highlightId]);

  useEffect(() => {
    if (highlightId && highlightRef.current) {
      highlightRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [highlightId]);

  const mevcutPlatformlar = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const s of siparisler) {
      if (!seen.has(s.platform)) {
        seen.add(s.platform);
        out.push(s.platform);
      }
    }
    return out;
  }, [siparisler]);

  const filtrelenmisSiparisler = useMemo(
    () => (platformFiltre ? siparisler.filter((s) => s.platform === platformFiltre) : siparisler),
    [siparisler, platformFiltre],
  );

  const secilebilirler = useMemo(
    () => filtrelenmisSiparisler.filter((s) => s.durum === "Yeni"),
    [filtrelenmisSiparisler],
  );

  const toggleSelectAll = () => {
    if (selected.size === secilebilirler.length && secilebilirler.length > 0) {
      setSelected(new Set());
    } else {
      setSelected(new Set(secilebilirler.map((s) => s.id)));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const siparisleriFaturayaCevir = (secilenler: EticaretSiparis[]) => {
    if (secilenler.length === 0) return;

    secilenler.forEach((s, i) => {
      const platform = platformOf(s.platform);
      const tutarSayi = paraToSayi(s.tutar);
      const kdvSayi = tutarSayi - tutarSayi / 1.2;
      const faturaNo = `FTR2026${String(200000 + Math.floor(Math.random() * 89999) + i).padStart(6, "0")}`;
      const ettn =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${i}-0000-0000-000000000000`;
      store?.addDocumentRow("e-faturalar/giden-e-faturalar", {
        __rowId: `efat-${Date.now()}-${i}`,
        faturaNo,
        musteri: s.musteri,
        faturaTipi: "Satış",
        senaryoTipi: "Temel",
        odenecekTutar: s.tutar,
        kdvTutari: `₺${kdvSayi.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        dovizKodu: "TRY",
        durum: "Taslak",
        ettn,
        tarih: bugunTr(),
        eticaretKaynagi: `${platform?.ad ?? s.platform} — ${s.siparisNo}`,
      });
      store?.updateEticaretSiparisDurum(s.id, "Faturalandı");
    });

    store?.pushToast(
      `${secilenler.length} sipariş için fatura kesildi ve Giden e-Faturalar listesine eklendi.`,
      "success",
    );
  };

  const faturaKes = () => {
    const secilenler = siparisler.filter((s) => selected.has(s.id));
    siparisleriFaturayaCevir(secilenler);
    setSelected(new Set());
  };

  const faturaKesTekli = (siparis: EticaretSiparis) => {
    siparisleriFaturayaCevir([siparis]);
    setSelected((prev) => {
      if (!prev.has(siparis.id)) return prev;
      const next = new Set(prev);
      next.delete(siparis.id);
      return next;
    });
  };

  const detaySiparis = useMemo(() => siparisler.find((s) => s.id === detayId) ?? null, [siparisler, detayId]);
  const detayPlatform = detaySiparis ? platformOf(detaySiparis.platform) : null;
  const eslenenKargoKey = detaySiparis ? store?.platformKargoEslemeleri?.[detaySiparis.platform] : undefined;
  const eslenenKargo = kargoFirmasiOf(eslenenKargoKey);
  const eslenenKargoBagli = eslenenKargoKey ? Boolean(store?.kargoBaglantilari?.[eslenenKargoKey]?.bagli) : false;
  const kargoHazir = Boolean(eslenenKargo && eslenenKargoBagli);

  const kargoBarkoduYazdir = () => {
    if (!detaySiparis || !kargoHazir || !eslenenKargo) return;
    const takipNoParcasi = detaySiparis.siparisNo.replace(/[^0-9]/g, "").slice(-8).padStart(8, "0");
    const takipNo = `${eslenenKargo.key.slice(0, 3).toUpperCase()}${takipNoParcasi}${Math.floor(10 + Math.random() * 89)}`;
    printKargoBarkodu({
      siparisNo: detaySiparis.siparisNo,
      platform: detayPlatform?.ad ?? detaySiparis.platform,
      kargoFirmasi: eslenenKargo.ad,
      musteri: detaySiparis.musteri,
      tutar: detaySiparis.tutar,
      kalemSayisi: detaySiparis.kalemSayisi,
      takipNo,
    });
    store?.pushToast(`"${eslenenKargo.ad}" için kargo barkodu (demo) oluşturuldu ve yazdırmaya gönderildi.`, "info");
  };

  const bagliKargoFirmalari = useMemo(
    () => KARGO_FIRMALARI.filter((f) => store?.kargoBaglantilari?.[f.key]?.bagli),
    [store],
  );

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">E-Ticaret Siparişleri</h3>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted-text">
            Toplam {siparisler.length} kayıt
            {platformFiltre ? ` (filtrelenen: ${filtrelenmisSiparisler.length})` : ""}.
          </span>
          <button
            type="button"
            onClick={() => setEslemeAcik(true)}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
          >
            <Truck size={13} />
            Platform → Kargo Eşleme
          </button>
        </div>
      </div>

      <p className="mx-5 rounded-lg bg-[#EFF6FF] px-3 py-2 text-xs font-medium text-primary">
        Bu ekran, Ayarlar &gt; E-Ticaret Entegrasyonları&apos;nda tanımlı pazaryeri/altyapılardan (Trendyol, Hepsiburada, Shopify vb.)
        gelen siparişleri (demo/mock) listeler. &quot;Yeni&quot; durumundaki siparişleri seçip toplu, ya da bir siparişin detayından
        tek tek faturaya dönüştürebilir; bağlı bir taşıyıcı eşliyse kargo barkodu da yazdırabilirsiniz.
      </p>

      {mevcutPlatformlar.length > 1 ? (
        <div className="mx-5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-muted-text">Platform:</span>
          <button
            type="button"
            onClick={() => setPlatformFiltre(null)}
            className={cn(
              "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
              platformFiltre === null
                ? "border-primary bg-[#EFF6FF] text-primary"
                : "border-border bg-card text-foreground/70 hover:border-primary hover:text-primary",
            )}
          >
            Tümü ({siparisler.length})
          </button>
          {mevcutPlatformlar.map((key) => {
            const p = platformOf(key);
            const adet = siparisler.filter((s) => s.platform === key).length;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPlatformFiltre(key)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  platformFiltre === key
                    ? "border-primary bg-[#EFF6FF] text-primary"
                    : "border-border bg-card text-foreground/70 hover:border-primary hover:text-primary",
                )}
              >
                {p?.ad ?? key} ({adet})
              </button>
            );
          })}
        </div>
      ) : null}

      {selected.size > 0 ? (
        <div className="mx-5 flex items-center justify-between rounded-lg bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-primary">
          <span>{selected.size} sipariş seçildi</span>
          <button
            type="button"
            onClick={faturaKes}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B3696]"
          >
            <FileCheck2 size={12} />
            Seçilenleri Faturaya Dönüştür
          </button>
        </div>
      ) : null}

      <YatayKaydirma>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              <th className="whitespace-nowrap px-3 py-2.5">
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  disabled={secilebilirler.length === 0}
                  aria-label="Tümünü seç"
                  className="flex h-6 w-6 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <CheckSquare size={15} className={selected.size > 0 && selected.size === secilebilirler.length ? "text-primary" : undefined} />
                </button>
              </th>
              <th className="px-4 py-2.5">Sipariş No</th>
              <th className="px-4 py-2.5">Platform</th>
              <th className="px-4 py-2.5">Müşteri</th>
              <th className="px-4 py-2.5">Tarih</th>
              <th className="px-4 py-2.5">Tutar</th>
              <th className="px-4 py-2.5">Kalem</th>
              <th className="px-4 py-2.5">Durum</th>
              <th className="px-4 py-2.5 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {filtrelenmisSiparisler.length === 0 ? (
              <tr>
                <td colSpan={9} className="px-4 py-10 text-center text-sm text-muted-text">
                  Sipariş Bulunamadı.
                </td>
              </tr>
            ) : (
              filtrelenmisSiparisler.map((s) => {
                const platform = platformOf(s.platform);
                const vurgulu = s.id === highlightId;
                return (
                  <tr
                    key={s.id}
                    ref={vurgulu ? highlightRef : undefined}
                    data-row-id={s.id}
                    className={cn(
                      "border-t border-border transition-colors",
                      vurgulu ? "bg-[#FEF3C7]" : selected.has(s.id) ? "bg-[#EFF6FF]" : undefined,
                    )}
                  >
                    <td className="px-3 py-2.5">
                      {s.durum === "Yeni" ? (
                        <input
                          type="checkbox"
                          checked={selected.has(s.id)}
                          onChange={() => toggleSelectRow(s.id)}
                          className="accent-primary"
                        />
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 font-medium text-foreground">{s.siparisNo}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
                          platform ? ETICARET_PLATFORM_TIPI_RENGI[platform.tip] : "bg-muted-bg text-muted-text",
                        )}
                      >
                        <ShoppingBag size={11} />
                        {platform?.ad ?? s.platform}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-foreground">{s.musteri}</td>
                    <td className="px-4 py-2.5 text-muted-text">{s.tarih}</td>
                    <td className="px-4 py-2.5 font-semibold text-foreground">{s.tutar}</td>
                    <td className="px-4 py-2.5 text-muted-text">{s.kalemSayisi}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={DURUM_TONE[s.durum]}>{s.durum}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setDetayId(s.id)}
                        aria-label="Sipariş Detayı"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
                      >
                        <Eye size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </YatayKaydirma>
      <div className="h-1" />

      {detaySiparis ? (
        <Modal title="Sipariş Detayı" onClose={() => setDetayId(null)} maxWidth="max-w-md">
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2.5">
              {[
                ["Sipariş No", detaySiparis.siparisNo],
                ["Platform", detayPlatform?.ad ?? detaySiparis.platform],
                ["Müşteri", detaySiparis.musteri],
                ["Tarih", detaySiparis.tarih],
                ["Tutar", detaySiparis.tutar],
                ["Kalem Sayısı", String(detaySiparis.kalemSayisi)],
                ["Durum", detaySiparis.durum],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="flex items-center justify-between gap-4 border-b border-border pb-2 text-sm last:border-0"
                >
                  <span className="text-muted-text">{label}</span>
                  <span className="font-semibold text-foreground">{value}</span>
                </div>
              ))}
            </div>

            {detaySiparis.durum === "Yeni" ? (
              <button
                type="button"
                onClick={() => {
                  faturaKesTekli(detaySiparis);
                  setDetayId(null);
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
              >
                <FileCheck2 size={13} />
                Faturaya Dönüştür
              </button>
            ) : null}

            {kargoHazir ? (
              <button
                type="button"
                onClick={kargoBarkoduYazdir}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-primary bg-card px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-[#EFF6FF]"
              >
                <PackageCheck size={13} />
                Kargo Barkodu Yazdır ({eslenenKargo?.ad})
              </button>
            ) : (
              <div className="flex items-start gap-2 rounded-lg bg-muted-bg px-3 py-2 text-[11px] text-muted-text">
                <Info size={13} className="mt-0.5 shrink-0" />
                <span>
                  {detayPlatform?.ad ?? detaySiparis.platform} için henüz bağlı bir kargo firması eşlenmemiş. Kargo
                  barkodu yazdırabilmek için önce{" "}
                  <Link href="/mukellef/ayarlar/kargo-entegrasyonu" className="font-semibold underline hover:text-primary">
                    Ayarlar &gt; Kargo Entegrasyonu
                  </Link>
                  &apos;ndan bir taşıyıcıya bağlanın, sonra üstteki &quot;Platform → Kargo Eşleme&quot;den bu platforma
                  atayın.
                </span>
              </div>
            )}
          </div>
        </Modal>
      ) : null}

      {eslemeAcik ? (
        <Modal title="Platform → Kargo Firması Eşleme" onClose={() => setEslemeAcik(false)} maxWidth="max-w-lg">
          <div className="flex flex-col gap-4">
            <p className="text-xs text-muted-text">
              Her pazaryeri/platform için (yalnızca bağlı olan) bir kargo firması seçin — örn. Trendyol siparişleri
              için DHL Express, Hepsiburada siparişleri için hepsiJET. Bu eşleme, sipariş detayındaki &quot;Kargo
              Barkodu Yazdır&quot; butonunun hangi taşıyıcıyı kullanacağını belirler.
            </p>
            {bagliKargoFirmalari.length === 0 ? (
              <p className="rounded-lg bg-warning-bg-strong px-3 py-2 text-xs font-medium text-warning-text">
                Henüz bağlı bir kargo firmanız yok.{" "}
                <Link href="/mukellef/ayarlar/kargo-entegrasyonu" className="font-semibold underline hover:text-warning-text/80">
                  Ayarlar &gt; Kargo Entegrasyonu
                </Link>
                &apos;ndan önce bir taşıyıcıya bağlanın.
              </p>
            ) : mevcutPlatformlar.length === 0 ? (
              <p className="rounded-lg bg-muted-bg px-3 py-2 text-xs font-medium text-muted-text">
                Henüz eşlenecek bir sipariş platformu yok.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {mevcutPlatformlar.map((key) => {
                  const p = platformOf(key);
                  const secili = store?.platformKargoEslemeleri?.[key] ?? "";
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between gap-3 border-b border-border pb-2.5 text-sm last:border-0"
                    >
                      <span className="font-semibold text-foreground">{p?.ad ?? key}</span>
                      <select
                        value={secili}
                        onChange={(e) => store?.setPlatformKargoEslemesi(key, e.target.value || null)}
                        className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      >
                        <option value="">Seçilmedi</option>
                        {bagliKargoFirmalari.map((f) => (
                          <option key={f.key} value={f.key}>
                            {f.ad}
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            )}
            <button
              type="button"
              onClick={() => setEslemeAcik(false)}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
            >
              <X size={13} />
              Kapat
            </button>
          </div>
        </Modal>
      ) : null}
    </Card>
  );
}
