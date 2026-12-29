"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LayoutGrid,
  RotateCcw,
  Plus,
  CheckCircle2,
  AlertCircle,
  TrendingDown,
  TrendingUp,
  CalendarDays,
  ShoppingBag,
  Receipt,
  X,
} from "lucide-react";
import type { Session } from "@/lib/auth";
import { useKaliciDurum, useMukellefStore, yerelTarih, type Reminder } from "@/lib/mukellef-store";
import { HatirlaticiFormModal, HatirlaticiSatiri, siraliHatirlaticilar } from "./Hatirlaticilar";
import { ETICARET_PLATFORMLARI } from "@/lib/eticaret-entegrasyonlari";
import { cn } from "@/lib/utils";
import { KisayollarBolumu, VARSAYILAN_KISAYOLLAR } from "./dashboard/Kisayollar";
import { tlBicim, usePanoVerisi, type PanoVerisi } from "./dashboard/panoVerisi";

const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];

function StatMini({
  label,
  value,
  tone = "default",
  href,
}: {
  label: string;
  value: string;
  tone?: "default" | "destructive" | "warning";
  href?: string;
}) {
  const Kap = href ? Link : "div";
  return (
    <Kap
      href={href ?? ""}
      className={cn(
        "flex min-w-0 flex-col justify-between rounded-[10px] border border-border bg-background p-3",
        href && "transition-colors hover:border-primary/60 hover:bg-[#EFF6FF]/60 focus-visible:outline-2 focus-visible:outline-primary",
      )}
    >
      <div className="text-[10.5px] font-bold leading-snug tracking-wide text-muted-text [overflow-wrap:anywhere]">{label}</div>
      <div
        className={cn(
          "mt-1 text-lg font-bold tabular-nums sm:text-[19px]",
          tone === "destructive" && "text-destructive",
          tone === "warning" && "text-[#F59E0B]",
          tone === "default" && "text-foreground",
        )}
      >
        {value}
      </div>
    </Kap>
  );
}

export function MukellefDashboard({ session }: { session: Session }) {
  const store = useMukellefStore();
  const router = useRouter();
  const notify = (message: string, tone: "success" | "info" = "info") => store?.pushToast(message, tone);
  const today = new Date().toLocaleDateString("tr-TR", { day: "numeric", month: "long" }).toUpperCase();

  const tumHatirlaticilar = siraliHatirlaticilar((store?.reminders ?? []).filter((r) => !r.tamamlandi));
  const bugunStr = yerelTarih();
  const gecikenler = tumHatirlaticilar.filter((r) => r.tarih < bugunStr);
  const bugunkuler = tumHatirlaticilar.filter((r) => r.tarih === bugunStr);
  const yaklasanlar = tumHatirlaticilar.filter((r) => r.tarih > bugunStr).slice(0, 6);
  const pano = usePanoVerisi();
  const yeniSiparisler = (store?.eticaretSiparisleri ?? []).filter((s) => s.durum === "Yeni");

  // e-Belge kartları: kayıtlı belgelerden canlı sayım
  const belgeler = (anahtar: string) => store?.getDocumentRows(anahtar) ?? [];
  const say = (satirlar: Record<string, string>[], desen: RegExp, alan = "durum") =>
    String(satirlar.filter((r) => desen.test(r[alan] ?? "")).length);
  const gelenEF = belgeler("e-faturalar/gelen-e-faturalar");
  const gidenEF = belgeler("e-faturalar/giden-e-faturalar");
  const gidenEA = belgeler("e-arsiv-faturalari/giden-e-arsiv-faturalari");
  const gelenEI = belgeler("e-irsaliyeler/gelen-e-irsaliyeler");
  const gidenEI = belgeler("e-irsaliyeler/giden-e-irsaliyeler");
  const buAyEki = (() => {
    const d = new Date();
    return `.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
  })();

  const [editMode, setEditMode] = useState(false);
  const [, setKisayolHam] = useKaliciDurum<unknown[]>("dashboard/kisayollar", VARSAYILAN_KISAYOLLAR, VARSAYILAN_KISAYOLLAR);

  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [duzenlenecek, setDuzenlenecek] = useState<Reminder | null>(null);

  const [eFaturaKartKapali, setEFaturaKartKapali] = useState(false);
  const eFaturaBasvuruTamamlandi = store?.eFaturaBasvuru?.gonderildi ?? false;

  const resetLayout = () => {
    setKisayolHam(VARSAYILAN_KISAYOLLAR);
    setEditMode(false);
    notify("Yerleşim sıfırlandı.", "success");
  };



  return (
    <div className="flex flex-col gap-5 xl:flex-row xl:items-start">
      {/* MAIN COLUMN */}
      <div className="@container flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-foreground sm:text-[22px]">Merhaba, {session.name.split(" ")[0]} 👋</h1>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setEditMode((v) => !v);
                notify(editMode ? "Düzenleme modu kapatıldı." : "Düzenleme modu açıldı — kısayolları kaldırabilirsiniz.", "success");
              }}
              className={cn(
                "flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors",
                editMode
                  ? "border-primary bg-[#EFF6FF] text-primary"
                  : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary",
              )}
            >
              <LayoutGrid size={13} />
              {editMode ? "Düzenlemeyi Bitir" : "Düzenle"}
            </button>
            <button
              type="button"
              onClick={resetLayout}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
            >
              <RotateCcw size={13} />
              Yerleşimi Sıfırla
            </button>
          </div>
        </div>

        {!eFaturaBasvuruTamamlandi && !eFaturaKartKapali ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-primary/30 bg-[#EFF6FF] px-4 py-3.5">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-primary">
                <Receipt size={16} />
              </div>
              <div>
                <div className="text-sm font-bold text-foreground">E-Fatura ayarlarınızı tamamlayın</div>
                <div className="text-xs text-muted-text">
                  E-Fatura açılışı için gerekli başvuruyu henüz tamamlamadınız.
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/mukellef/ayarlar/e-fatura-basvurusu"
                className="rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
              >
                E-fatura ayarları için bu linke tıklayın
              </Link>
              <button
                type="button"
                onClick={() => setEFaturaKartKapali(true)}
                aria-label="Kartı kapat"
                className="shrink-0 text-muted-text hover:text-foreground"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        ) : null}

        {/* Tahsilat Grafiği — satış faturalarından canlı */}
        <TahsilatGrafigi pano={pano} />

        {/* Kısayollar — kullanıcı ekler, sıralar, yeniden adlandırır */}
        <KisayollarBolumu duzenleme={editMode} onBildir={notify} />

        {/* Borçlar/Alacaklar + Finansal Dağılım */}
        <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-[1.15fr_1fr]">
          <BorcAlacakKarti pano={pano} />
          <FinansalDagilimKarti pano={pano} />
        </div>

        {/* Varlıklar + Kaynaklar */}
        <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
          <TabloKarti
            baslik="Varlıklar"
            satirlar={[
              { ad: "Tahsil Edilecek Faturalar", deger: pano?.tahsilEdilecekFatura ?? 0, href: "/mukellef/gelirler/satis-faturalari" },
              { ad: "Cari Alacaklar (açılış bakiyesi)", deger: pano?.cariAlacak ?? 0, href: "/mukellef/musteri-tedarikci/musteriler" },
              { ad: "Portföydeki Çek ve Senetler", deger: (pano?.portfoyCek ?? 0) + (pano?.portfoySenet ?? 0), href: "/mukellef/cek-senet/cekler" },
              { ad: "Kasa ve Banka", deger: (pano?.kasa ?? 0) + (pano?.banka ?? 0), href: "/mukellef/nakit/kasa-ve-bankalar" },
            ]}
            toplamAd="Toplam Varlık"
            toplam={pano?.toplamVarlik ?? 0}
            renk="text-primary"
          />
          <TabloKarti
            baslik="Kaynaklar"
            satirlar={[
              { ad: "Ödenecek Faturalar", deger: pano?.odenecekFatura ?? 0, href: "/mukellef/giderler/alis-faturalari" },
              { ad: "Ödenecek Giderler", deger: pano?.odenecekGider ?? 0, href: "/mukellef/gider/gider-listesi" },
              { ad: "Banka Borçları", deger: pano?.bankaBorcu ?? 0, href: "/mukellef/nakit/banka-borclari" },
              { ad: "Verilen Çek ve Senetler", deger: pano?.verilenCekSenet ?? 0, href: "/mukellef/cek-senet/cekler" },
              { ad: "Cari Borçlar (açılış bakiyesi)", deger: pano?.cariBorc ?? 0, href: "/mukellef/musteri-tedarikci/tedarikciler" },
            ]}
            toplamAd="Toplam Yükümlülük"
            toplam={pano?.toplamYukumluluk ?? 0}
            renk="text-destructive-text"
            alt={{ ad: "Net Varlık", deger: (pano?.toplamVarlik ?? 0) - (pano?.toplamYukumluluk ?? 0) }}
          />
        </div>

        {/* Tahsilatlar + Ödemeler */}
        <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2">
          <DurumKarti
            baslik="Tahsilatlar"
            bekleyen={pano?.tahsilEdilecekFatura ?? 0}
            bekleyenAdet={pano?.tahsilEdilecekFaturaAdet ?? 0}
            geciken={pano?.gecikenTahsilat ?? 0}
            gecikenAdet={pano?.gecikenTahsilatAdet ?? 0}
            tamamMetni="Tüm tahsilatlar tamamlandı"
            bekleyenMetni="tahsil edilecek"
            yokMetni="Geciken tahsilat yok"
            href="/mukellef/gelirler/satis-faturalari"
            renk="success"
          />
          <DurumKarti
            baslik="Ödemeler"
            bekleyen={(pano?.odenecekFatura ?? 0) + (pano?.odenecekGider ?? 0)}
            bekleyenAdet={(pano?.odenecekFaturaAdet ?? 0) + (pano?.odenecekGiderAdet ?? 0)}
            geciken={pano?.gecikenOdeme ?? 0}
            gecikenAdet={pano?.gecikenOdemeAdet ?? 0}
            tamamMetni="Tüm ödemeler tamamlandı"
            bekleyenMetni="ödenecek"
            yokMetni="Geciken ödeme yok"
            href="/mukellef/giderler/alis-faturalari"
            renk="primary"
          />
        </div>

        {/* e-Fatura */}
        <div className="rounded-[14px] border border-border bg-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <span className="text-sm font-bold text-foreground">e-Fatura</span>
            <span className="text-xs text-[#94A3B8]">Toplam Fatura: {gelenEF.length + gidenEF.length}</span>
          </div>
          <div className="grid grid-cols-1 gap-5 @3xl:grid-cols-2">
            <div>
              <div className="mb-2.5 flex items-center gap-1.5">
                <TrendingUp size={13} className="text-primary" />
                <span className="text-[11.5px] font-bold tracking-wide text-primary">GELEN e-FATURA</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 @lg:grid-cols-4 @3xl:grid-cols-2">
                <StatMini label="TOPLAM GELEN" value={String(gelenEF.length)} href="/mukellef/e-faturalar/gelen-e-faturalar" />
                <StatMini label="ONAY BEKLEYEN" value={String(gelenEF.filter((r) => !/kabul|redd/i.test(r.kabulDurumu ?? "")).length)} href="/mukellef/e-faturalar/gelen-e-faturalar" />
                <StatMini label="HATA ALAN" value={say(gelenEF, /hata/i)} tone="destructive" href="/mukellef/e-faturalar/gelen-e-faturalar" />
                <StatMini label="REDDEDİLEN" value={say(gelenEF, /redd/i, "kabulDurumu")} tone="destructive" href="/mukellef/e-faturalar/gelen-e-faturalar" />
              </div>
            </div>
            <div>
              <div className="mb-2.5 flex items-center gap-1.5">
                <TrendingDown size={13} className="text-success rotate-180" />
                <span className="text-[11.5px] font-bold tracking-wide text-success">GİDEN e-FATURA</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 @lg:grid-cols-4 @3xl:grid-cols-2">
                <StatMini label="TOPLAM GİDEN" value={String(gidenEF.length)} href="/mukellef/e-faturalar/giden-e-faturalar" />
                <StatMini label="ONAY BEKLEYEN" value={say(gidenEF, /bekle/i)} href="/mukellef/e-faturalar/giden-e-faturalar" />
                <StatMini label="GÖNDERİLMEYEN" value={say(gidenEF, /taslak|gönderilmedi|gonderilmedi/i)} tone="warning" href="/mukellef/e-faturalar/giden-e-faturalar" />
                <StatMini label="HATA ALAN" value={say(gidenEF, /hata/i)} tone="destructive" href="/mukellef/e-faturalar/giden-e-faturalar" />
              </div>
            </div>
          </div>
        </div>

        {/* e-Arşiv + e-İrsaliye */}
        <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-[1.2fr_1fr]">
          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-3.5 block text-sm font-bold text-foreground">e-Arşiv</span>
            <div className="grid grid-cols-2 gap-2.5 @md:grid-cols-3">
              <StatMini label="BU AY GİDEN e-ARŞİV" value={String(gidenEA.filter((r) => (r.tarih ?? "").endsWith(buAyEki)).length)} href="/mukellef/e-arsiv-faturalari/giden-e-arsiv-faturalari" />
              <StatMini label="GİB RAPOR GÖNDERİM HATASI" value={say(gidenEA, /hata/i)} tone="destructive" href="/mukellef/e-arsiv-faturalari/giden-e-arsiv-faturalari" />
              <StatMini label="İPTAL EDİLEN e-ARŞİV" value={say(gidenEA, /iptal/i)} href="/mukellef/e-arsiv-faturalari/giden-e-arsiv-faturalari" />
            </div>
          </div>
          <div className="rounded-[14px] border border-border bg-card p-5">
            <span className="mb-3.5 block text-sm font-bold text-foreground">e-İrsaliye</span>
            <div className="grid grid-cols-2 gap-2.5">
              <StatMini label="GELEN e-İRSALİYE" value={String(gelenEI.length)} href="/mukellef/e-irsaliyeler/gelen-e-irsaliyeler" />
              <StatMini label="GİDEN e-İRSALİYE" value={String(gidenEI.length)} href="/mukellef/e-irsaliyeler/giden-e-irsaliyeler" />
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <aside className="grid w-full grid-cols-1 gap-3.5 sm:grid-cols-[repeat(auto-fit,minmax(18rem,1fr))] xl:flex xl:w-[280px] xl:shrink-0 xl:flex-col">
        <button
          type="button"
          onClick={() => setReminderModalOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-primary p-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] col-span-full xl:col-span-1"
        >
          <Plus size={14} />
          Yeni Hatırlatıcı Oluştur
        </button>

        {yeniSiparisler.length > 0 ? (
          <div className="flex flex-col gap-0.5 rounded-[14px] border border-border bg-card p-2.5">
            <div className="flex items-center justify-between px-3 py-2.5">
              <span className="flex items-center gap-2.5 text-[13px] font-semibold text-foreground/80">
                <ShoppingBag size={15} className="text-muted-text" />
                Yeni Siparişler
              </span>
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1.5 text-[10.5px] font-bold text-white">
                {yeniSiparisler.length}
              </span>
            </div>
            {yeniSiparisler.slice(0, 4).map((s) => {
              const platformAd = ETICARET_PLATFORMLARI.find((p) => p.key === s.platform)?.ad ?? s.platform;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => router.push(`/mukellef/siparis/eticaret-siparisleri?highlight=${s.id}`)}
                  className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2.5 text-left hover:bg-muted-bg/60"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-primary">
                    <ShoppingBag size={13} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[10.5px] font-bold tracking-wide text-muted-text">
                      {platformAd.toUpperCase()}
                    </div>
                    <div className="truncate text-[12.5px] text-foreground">
                      {s.siparisNo} · <b className="text-primary">{s.tutar}</b>
                    </div>
                  </div>
                </button>
              );
            })}
            {yeniSiparisler.length > 4 ? (
              <Link
                href="/mukellef/siparis/eticaret-siparisleri"
                className="rounded-[10px] px-3 py-2 text-center text-[11px] font-semibold text-primary hover:bg-muted-bg/60"
              >
                Tümünü gör ({yeniSiparisler.length})
              </Link>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-0.5 rounded-[14px] border border-border bg-card p-2.5">
          <div className="flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-semibold text-foreground/80">
            <CalendarDays size={15} className="text-muted-text" />
            Yaklaşan İşlemler
          </div>

          {yaklasanlar.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted-text">Yaklaşan işlem bulunmuyor.</p>
          ) : null}
          {yaklasanlar.map((it) => (
            <HatirlaticiSatiri key={it.id} r={it} kompakt onDuzenle={(r) => setDuzenlenecek(r)} />
          ))}

          <div className="mt-1 px-3 pb-0.5 pt-2.5">
            <div className="mb-2 flex items-center gap-2">
              <CalendarDays size={15} className="text-muted-text" />
              <span className="text-[13px] font-semibold text-foreground/80">Bugün</span>
            </div>
            {bugunkuler.length === 0 ? (
              <div className="rounded-[10px] border border-[#A7F3D0] bg-success-bg px-3.5 py-3">
                <div className="mb-1 text-[11px] font-bold tracking-wide text-success-text">BUGÜN · {today}</div>
                <div className="text-xs text-success">Aktif işlem bulunmuyor</div>
              </div>
            ) : (
              <div className="flex flex-col gap-0.5 rounded-[10px] border border-[#BFDBFE] bg-[#EFF6FF] p-1">
                {bugunkuler.map((it) => (
                  <HatirlaticiSatiri key={it.id} r={it} kompakt onDuzenle={(r) => setDuzenlenecek(r)} />
                ))}
              </div>
            )}
          </div>

          <div className="mt-1.5 flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[13px] font-semibold text-destructive">
            <AlertCircle size={15} className="text-destructive" />
            Geciken İşlemler
          </div>
          {gecikenler.length === 0 ? (
            <p className="px-3 pb-2 text-xs text-muted-text">Geciken işlem yok.</p>
          ) : null}
          {gecikenler.map((it) => (
            <HatirlaticiSatiri key={it.id} r={it} kompakt onDuzenle={(r) => setDuzenlenecek(r)} />
          ))}
        </div>
      </aside>

      {reminderModalOpen || duzenlenecek ? (
        <HatirlaticiFormModal
          duzenlenecek={duzenlenecek}
          onClose={() => {
            setReminderModalOpen(false);
            setDuzenlenecek(null);
          }}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Canlı kartlar                                                        */
/* ------------------------------------------------------------------ */

const AY_ADLARI = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const RENK_TAHSIL = "#059669";
const RENK_GECIKEN = "#3B82F6";
const RENK_BEKLEYEN = "#DBE5F7";

function TahsilatGrafigi({ pano }: { pano: PanoVerisi | null }) {
  const [secili, setSecili] = useState<number | null>(null);
  const aylar = pano?.aylik ?? [];
  const max = Math.max(...aylar.map((a) => a.satis), 1);
  const aktif = aylar.filter((a) => a.satis > 0);
  const sonAylar = aktif.slice(-3).reverse();
  const g = secili !== null ? aylar[secili] : null;
  return (
    <div className="rounded-[14px] border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm font-bold text-foreground">Tahsilat Grafiği</span>
        <span className="text-[11px] text-muted-text">{pano?.yil} · KDV dahil</span>
      </div>
      {aktif.length === 0 ? (
        <p className="mb-4 text-xs text-muted-text">Bu yıl henüz satış faturası yok. Satış faturaları ve tahsilatlar girildikçe burada görünecek.</p>
      ) : (
        <div className="mb-4 flex flex-col gap-3.5">
          {sonAylar.map((a) => {
            const tahsilPct = a.satis > 0 ? Math.min(100, (a.tahsil / a.satis) * 100) : 0;
            const gecikenPct = a.satis > 0 ? Math.min(100 - tahsilPct, (a.vadesiGecen / a.satis) * 100) : 0;
            return (
              <div key={a.ay}>
                <div className="mb-1.5 flex flex-wrap justify-between gap-x-3 text-[12.5px]">
                  <span className="font-semibold text-foreground">{AY_ADLARI[a.ay]}</span>
                  <span className="text-muted-text">
                    Tahsilat {tlBicim(a.tahsil, 0)} · Vadesi Geçen {tlBicim(a.vadesiGecen, 0)} <span className="text-border">|</span> Toplam Satış{" "}
                    {tlBicim(a.satis, 0)}
                  </span>
                </div>
                <div className="flex h-[9px] gap-[2px] overflow-hidden rounded-full" style={{ background: RENK_BEKLEYEN }}>
                  {tahsilPct > 0 ? <div className="h-full" style={{ width: `${tahsilPct}%`, background: RENK_TAHSIL }} /> : null}
                  {gecikenPct > 0 ? <div className="h-full" style={{ width: `${gecikenPct}%`, background: RENK_GECIKEN }} /> : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1">
        {(
          [
            ["Tahsil Edilen", RENK_TAHSIL],
            ["Vadesi Geçen", RENK_GECIKEN],
            ["Bekleyen (vadesi gelmemiş)", RENK_BEKLEYEN],
          ] as const
        ).map(([ad, renk]) => (
          <span key={ad} className="flex items-center gap-1.5 text-[11.5px] text-muted-text">
            <span className="h-2 w-2 rounded-full" style={{ background: renk }} />
            {ad}
          </span>
        ))}
      </div>
      <div className="relative">
        <div className="flex h-24 items-end gap-1.5 border-b border-border">
          {aylar.map((a, i) => {
            const h = (a.satis / max) * 100;
            const tahsilH = a.satis > 0 ? (Math.min(a.tahsil, a.satis) / a.satis) * h : 0;
            const gecikenH = a.satis > 0 ? (Math.min(a.vadesiGecen, a.satis - Math.min(a.tahsil, a.satis)) / a.satis) * h : 0;
            return (
              <button
                key={a.ay}
                type="button"
                onMouseEnter={() => setSecili(i)}
                onMouseLeave={() => setSecili(null)}
                onFocus={() => setSecili(i)}
                onBlur={() => setSecili(null)}
                aria-label={`${AY_ADLARI[a.ay]}: satış ${tlBicim(a.satis, 0)}, tahsil ${tlBicim(a.tahsil, 0)}`}
                className={cn("flex h-full flex-1 flex-col-reverse items-center rounded-t-sm", secili === i && "bg-muted-bg/70")}
              >
                {a.satis > 0 ? (
                  <div className="flex w-full max-w-6 flex-col-reverse gap-[2px] overflow-hidden rounded-t" style={{ height: `${Math.max(h, 3)}%` }}>
                    {tahsilH > 0 ? <div style={{ height: `${(tahsilH / h) * 100}%`, background: RENK_TAHSIL }} /> : null}
                    {gecikenH > 0 ? <div style={{ height: `${(gecikenH / h) * 100}%`, background: RENK_GECIKEN }} /> : null}
                    <div className="flex-1" style={{ background: RENK_BEKLEYEN }} />
                  </div>
                ) : null}
              </button>
            );
          })}
        </div>
        {g && g.satis > 0 ? (
          <div className="pointer-events-none absolute -top-2 right-0 rounded-lg border border-border bg-card px-3 py-2 text-[11px] shadow-lg">
            <b className="text-foreground">{AY_ADLARI[g.ay]}</b> · Satış {tlBicim(g.satis, 0)} · Tahsil {tlBicim(g.tahsil, 0)} · Vadesi geçen{" "}
            {tlBicim(g.vadesiGecen, 0)}
          </div>
        ) : null}
      </div>
      <div className="mt-1 flex justify-between gap-1.5 px-0.5">
        {MONTHS.map((m) => (
          <span key={m} className="flex-1 text-center text-[10px] text-[#94A3B8]">
            {m}
          </span>
        ))}
      </div>
    </div>
  );
}

function BorcAlacakKarti({ pano }: { pano: PanoVerisi | null }) {
  const alacak = pano?.toplamAlacak ?? 0;
  const borc = pano?.toplamYukumluluk ?? 0;
  const max = Math.max(alacak, borc, 1);
  const net = alacak - borc;
  // Her toplamın hangi kayıtlardan geldiği kartın altında gösterilir; çubuklar en büyük kaleme gider.
  const borcKalemleri = [
    { ad: "Banka borçları (kalan taksitler)", deger: pano?.bankaBorcu ?? 0, href: "/mukellef/nakit/banka-borclari", not: pano?.gecikenTaksit ? `${pano.gecikenTaksit} taksit vadesi geçti` : "" },
    { ad: "Ödenecek alış faturaları", deger: pano?.odenecekFatura ?? 0, href: "/mukellef/giderler/alis-faturalari", not: "" },
    { ad: "Ödenmemiş giderler", deger: pano?.odenecekGider ?? 0, href: "/mukellef/giderler/gider-listesi", not: "" },
    { ad: "Carilere borç (açılış bakiyesi)", deger: pano?.cariBorc ?? 0, href: "/mukellef/musteri-tedarikci/cari-listesi", not: "" },
    { ad: "Verilen çek / senet", deger: pano?.verilenCekSenet ?? 0, href: "/mukellef/cek-senet/cekler", not: "" },
  ].filter((k) => k.deger > 0);
  const alacakKalemleri = [
    { ad: "Tahsil edilecek satış faturaları", deger: pano?.tahsilEdilecekFatura ?? 0, href: "/mukellef/gelirler/satis-faturalari", not: "" },
    { ad: "Carilerden alacak (açılış bakiyesi)", deger: pano?.cariAlacak ?? 0, href: "/mukellef/musteri-tedarikci/cari-listesi", not: "" },
    { ad: "Portföydeki çekler", deger: pano?.portfoyCek ?? 0, href: "/mukellef/cek-senet/cekler", not: "" },
    { ad: "Portföydeki senetler", deger: pano?.portfoySenet ?? 0, href: "/mukellef/cek-senet/senetler", not: "" },
  ].filter((k) => k.deger > 0);
  const enBuyuk = (l: typeof borcKalemleri, yedek: string) => (l.length ? l.reduce((a, b) => (b.deger > a.deger ? b : a)).href : yedek);
  return (
    <div className="rounded-[14px] border border-border bg-card p-5">
      <span className="mb-4 block text-sm font-bold text-foreground">Borçlar ve Alacaklar</span>
      <div className="mb-4 flex h-[130px] items-end gap-9 px-5">
        {(
          [
            ["Borçlarım", borc, "#DC2626", "#FEE2E2", enBuyuk(borcKalemleri, "/mukellef/nakit/banka-borclari")],
            ["Alacaklarım", alacak, "#059669", "#D1FAE5", enBuyuk(alacakKalemleri, "/mukellef/gelirler/satis-faturalari")],
          ] as const
        ).map(([ad, deger, renk, bos, href]) => (
          <Link key={ad} href={href} className="group flex h-full flex-col items-center justify-end gap-1.5">
            <span className="text-[11.5px] font-bold tabular-nums text-foreground">{tlBicim(deger, 0)}</span>
            <div
              className="w-14 rounded-t-md transition-opacity group-hover:opacity-80"
              style={{ height: deger > 0 ? `${Math.max((deger / max) * 90, 4)}px` : "6px", background: deger > 0 ? renk : bos }}
            />
            <span className="text-[11.5px] text-[#94A3B8] group-hover:text-primary">{ad}</span>
          </Link>
        ))}
      </div>
      {borcKalemleri.length || alacakKalemleri.length ? (
        <div className="mb-3 flex flex-col gap-2.5 text-[11.5px]">
          {(
            [
              ["Borç kaynakları", borcKalemleri, "bg-[#DC2626]"],
              ["Alacak kaynakları", alacakKalemleri, "bg-[#059669]"],
            ] as const
          ).map(([baslik, kalemler, nokta]) =>
            kalemler.length ? (
              <div key={baslik}>
                <div className="mb-1 font-semibold uppercase tracking-wide text-[10px] text-muted-text">{baslik}</div>
                {kalemler.map((k) => (
                  <Link key={k.ad} href={k.href} className="group flex items-center justify-between gap-2 rounded-md px-1.5 py-1 hover:bg-muted-bg">
                    <span className="flex min-w-0 items-center gap-1.5 text-foreground/80 group-hover:text-primary">
                      <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", nokta)} />
                      <span className="truncate">{k.ad}</span>
                      {k.not ? <span className="shrink-0 rounded bg-warning-bg-strong px-1.5 py-px text-[10px] font-semibold text-warning-text">{k.not}</span> : null}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-foreground">{tlBicim(k.deger, 0)}</span>
                  </Link>
                ))}
              </div>
            ) : null,
          )}
        </div>
      ) : null}
      <div className={cn("flex items-center justify-between rounded-[10px] px-4 py-3.5", net < 0 ? "bg-destructive-bg" : "bg-success-bg")}>
        <span className="text-[13px] font-semibold text-foreground/80">Net Bakiye</span>
        <span className={cn("text-base font-bold tabular-nums", net < 0 ? "text-destructive-text" : "text-success-text")}>{tlBicim(net)}</span>
      </div>
    </div>
  );
}

function FinansalDagilimKarti({ pano }: { pano: PanoVerisi | null }) {
  const dilimler = [
    { ad: "Çekler", deger: pano?.portfoyCek ?? 0, renk: "#059669", href: "/mukellef/cek-senet/cekler" },
    { ad: "Senetler", deger: pano?.portfoySenet ?? 0, renk: "#D97706", href: "/mukellef/cek-senet/senetler" },
    { ad: "Kasalar", deger: pano?.kasa ?? 0, renk: "#3B82F6", href: "/mukellef/nakit/kasa-ve-bankalar" },
    { ad: "Bankalar", deger: pano?.banka ?? 0, renk: "#1E40AF", href: "/mukellef/nakit/kasa-ve-bankalar" },
  ];
  const pozitif = dilimler.reduce((t, d) => t + Math.max(0, d.deger), 0);
  const net = dilimler.reduce((t, d) => t + d.deger, 0);
  let aci = 0;
  const parcalar = dilimler
    .filter((d) => d.deger > 0)
    .map((d) => {
      const bas = aci;
      aci += (d.deger / pozitif) * 360;
      return `${d.renk} ${bas}deg ${aci}deg`;
    });
  return (
    <div className="rounded-[14px] border border-border bg-card p-5">
      <span className="mb-4 block text-sm font-bold text-foreground">Finansal Dağılım Analizi</span>
      <div className="flex items-center gap-4">
        <div
          className="relative flex h-[96px] w-[96px] shrink-0 items-center justify-center rounded-full"
          style={{ background: parcalar.length ? `conic-gradient(${parcalar.join(", ")})` : "#E4ECFC" }}
        >
          <div className="flex h-[66px] w-[66px] flex-col items-center justify-center rounded-full bg-card text-center">
            {pozitif > 0 ? null : <span className="text-[9px] leading-tight text-[#94A3B8]">Pozitif bakiye yok</span>}
            <span className="text-[9.5px] text-muted-text">Net</span>
            <b className={cn("text-[10.5px] tabular-nums", net < 0 ? "text-destructive-text" : "text-foreground")}>{tlBicim(net, 0)}</b>
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          {dilimler.map((d) => (
            <Link key={d.ad} href={d.href} className="flex items-center gap-2 rounded hover:bg-muted-bg/60">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.renk }} />
              <span className="flex-1 text-xs font-semibold text-foreground">{d.ad}</span>
              <span className={cn("text-[11.5px] tabular-nums", d.deger < 0 ? "text-destructive-text" : d.deger > 0 ? "text-foreground" : "text-[#94A3B8]")}>
                {tlBicim(d.deger)}
              </span>
              <span className="w-9 text-right text-[10.5px] text-muted-text">{pozitif > 0 && d.deger > 0 ? `%${Math.round((d.deger / pozitif) * 100)}` : ""}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function TabloKarti({
  baslik,
  satirlar,
  toplamAd,
  toplam,
  renk,
  alt,
}: {
  baslik: string;
  satirlar: { ad: string; deger: number; href: string }[];
  toplamAd: string;
  toplam: number;
  renk: string;
  alt?: { ad: string; deger: number };
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-5">
      <span className="mb-3.5 block text-sm font-bold text-foreground">{baslik}</span>
      <div className="flex flex-col gap-1 text-[13px]">
        {satirlar.map((v) => (
          <Link key={v.ad} href={v.href} className="-mx-2 flex justify-between gap-3 rounded-md px-2 py-1 hover:bg-muted-bg/60">
            <span className="text-foreground/80">{v.ad}</span>
            <span className={cn("shrink-0 font-semibold tabular-nums", v.deger ? renk : "text-[#94A3B8]")}>{tlBicim(v.deger)}</span>
          </Link>
        ))}
      </div>
      <div className="mt-3 flex justify-between border-t border-border pt-3">
        <span className="text-[13.5px] font-bold text-foreground">{toplamAd}</span>
        <span className="text-[13.5px] font-bold tabular-nums text-foreground">{tlBicim(toplam)}</span>
      </div>
      {alt ? (
        <div className="mt-2 flex justify-between">
          <span className="text-[13.5px] font-bold text-foreground">{alt.ad}</span>
          <span className={cn("text-[13.5px] font-bold tabular-nums", alt.deger < 0 ? "text-destructive-text" : "text-success")}>{tlBicim(alt.deger)}</span>
        </div>
      ) : null}
    </div>
  );
}

function DurumKarti({
  baslik,
  bekleyen,
  bekleyenAdet,
  geciken,
  gecikenAdet,
  tamamMetni,
  bekleyenMetni,
  yokMetni,
  href,
  renk,
}: {
  baslik: string;
  bekleyen: number;
  bekleyenAdet: number;
  geciken: number;
  gecikenAdet: number;
  tamamMetni: string;
  bekleyenMetni: string;
  yokMetni: string;
  href: string;
  renk: "success" | "primary";
}) {
  return (
    <div className="rounded-[14px] border border-border bg-card p-5">
      <span className="mb-4 block text-sm font-bold text-foreground">{baslik}</span>
      <div className="flex justify-around gap-3">
        <Link href={href} className="flex flex-col items-center gap-2 text-center">
          <div
            className={cn(
              "flex h-16 w-16 items-center justify-center rounded-full border-[5px]",
              bekleyenAdet ? "border-[#FEF3C7]" : renk === "success" ? "border-success-bg" : "border-[#EFF6FF]",
            )}
          >
            {bekleyenAdet ? (
              <span className="text-sm font-bold text-[#B45309]">{bekleyenAdet}</span>
            ) : (
              <CheckCircle2 size={22} className={renk === "success" ? "text-success" : "text-primary"} />
            )}
          </div>
          {bekleyenAdet ? (
            <span className="text-[11px] leading-tight text-muted-text">
              <b className="text-foreground">{tlBicim(bekleyen)}</b>
              <br />
              {bekleyenMetni}
            </span>
          ) : (
            <span className="text-[11px] leading-tight text-muted-text">{tamamMetni}</span>
          )}
        </Link>
        <Link href={href} className="flex flex-col items-center gap-2 text-center">
          <div className={cn("flex h-16 w-16 items-center justify-center rounded-full border-[5px]", gecikenAdet ? "border-destructive-bg" : "border-muted-bg")}>
            {gecikenAdet ? (
              <span className="text-sm font-bold text-destructive">{gecikenAdet}</span>
            ) : (
              <CheckCircle2 size={22} className="text-[#94A3B8]" />
            )}
          </div>
          <span className={cn("text-[10px] font-bold tracking-wide", gecikenAdet ? "text-destructive" : "text-[#94A3B8]")}>GECİKMİŞ</span>
          <span className="-mt-1.5 text-[11px] text-muted-text">{gecikenAdet ? tlBicim(geciken) : yokMetni}</span>
        </Link>
      </div>
    </div>
  );
}
