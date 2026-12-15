"use client";

/**
 * Ana sayfa "Kısayollar" alanı — kullanıcı kendine göre düzenler.
 * İki tür kısayol vardır:
 *  - Sayfa / işlem: tıklayınca ilgili ekran açılır (Cari Ekle, Yeni Satış Faturası…)
 *  - Gösterge: kayıtlardan canlı hesaplanan bir değer (Bekleyen Tahsilat…),
 *    tıklayınca ayrıntı ekranı açılır.
 * Kısayollar eklenir, kaldırılır, yeniden adlandırılır ve sıralanır; seçim
 * panel verisiyle birlikte kaydedilir.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Gauge,
  MousePointerClick,
  Pencil,
  Plus,
  Search,
  TrendingDown,
  TrendingUp,
  X,
  type LucideIcon,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { MUKELLEF_NAV } from "@/lib/nav-config";
import { DOCUMENT_MODULES } from "@/lib/document-modules";
import { useKaliciDurum, useMukellefStore } from "@/lib/mukellef-store";
import { odemeDurumu, odemeYonu } from "@/lib/odeme-durumu";
import { BANKA_BORCLARI_STORE_KEY, borcDurumu, borcuOku } from "@/lib/banka-borc";
import { karttanOku } from "@/lib/urun-karti";
import { cn } from "@/lib/utils";
import { faturaOku, sayiCoz, tarihCoz } from "../reports/GercekRaporlar";

/* ------------------------------------------------------------------ */
/* Kısayol modeli                                                       */
/* ------------------------------------------------------------------ */

export interface Kisayol {
  id: string;
  tur: "sayfa" | "gosterge" | "not";
  /** Sayfa: katalog id'si; gösterge: gösterge id'si */
  kaynak: string;
  /** Kullanıcının verdiği ad (boşsa katalogdaki ad) */
  baslik?: string;
  /** Yalnızca eski sürümden kalan elle yazılmış değerler için */
  deger?: string;
}

interface SayfaTanimi {
  id: string;
  ad: string;
  grup: string;
  href: string;
  Ikon: LucideIcon;
}

/** Belge modüllerinin "yeni" ekranları için tekil ad: "Satış Faturaları" → "Satış Faturası" */
function tekil(ad: string) {
  const sesli = /[aeıioöuü]$/i;
  return ad.replace(/(\S+?)(ları|leri)$/u, (_, kok: string, ek: string) =>
    `${kok}${sesli.test(kok) ? (ek === "ları" ? "sı" : "si") : ek === "ları" ? "ı" : "i"}`,
  );
}

const SAYFALAR: SayfaTanimi[] = (() => {
  const liste: SayfaTanimi[] = [];
  for (const k of MUKELLEF_NAV.categories) {
    if (!k.slug) continue;
    if (!k.items?.length) {
      liste.push({ id: k.slug, ad: k.label, grup: k.label, href: `/mukellef/${k.slug}`, Ikon: k.icon });
      continue;
    }
    for (const it of k.items) {
      const anahtar = `${k.slug}/${it.slug}`;
      if (DOCUMENT_MODULES[anahtar]?.createForm) {
        liste.push({ id: `${anahtar}/yeni`, ad: `Yeni ${tekil(it.label)}`, grup: k.label, href: `/mukellef/${anahtar}/yeni`, Ikon: k.icon });
      }
      liste.push({ id: anahtar, ad: it.label, grup: k.label, href: `/mukellef/${anahtar}`, Ikon: k.icon });
    }
  }
  return liste;
})();

interface GostergeTanimi {
  id: string;
  ad: string;
  aciklama: string;
  href: string;
}

const GOSTERGELER: GostergeTanimi[] = [
  { id: "bekleyen-tahsilat", ad: "Bekleyen Tahsilat", aciklama: "Tahsil edilmemiş satış faturaları (kalan tutar)", href: "/mukellef/gelirler/satis-faturalari" },
  { id: "geciken-tahsilat", ad: "Geciken Tahsilat", aciklama: "Vadesi geçmiş, tahsil edilmemiş tutar", href: "/mukellef/gelirler/satis-faturalari" },
  { id: "bekleyen-odeme", ad: "Bekleyen Ödeme", aciklama: "Ödenmemiş alış faturaları ve giderler", href: "/mukellef/giderler/alis-faturalari" },
  { id: "kasa-toplami", ad: "Kasa Toplamı", aciklama: "Kasa hesaplarının bakiyesi", href: "/mukellef/nakit/kasa-ve-bankalar" },
  { id: "banka-toplami", ad: "Banka Toplamı", aciklama: "Banka hesaplarının bakiyesi", href: "/mukellef/nakit/kasa-ve-bankalar" },
  { id: "banka-borcu", ad: "Kalan Banka Borcu", aciklama: "Açık kredi ve kart taksitleri", href: "/mukellef/nakit/banka-borclari" },
  { id: "bu-ay-satis", ad: "Bu Ay Satış", aciklama: "Bu ayki satış faturaları (KDV hariç)", href: "/mukellef/raporlar/gelir-gider-raporu" },
  { id: "bu-ay-gider", ad: "Bu Ay Gider", aciklama: "Bu ayki gider ve alışlar (KDV hariç)", href: "/mukellef/raporlar/gelir-gider-raporu" },
  { id: "kritik-stok", ad: "Kritik Stok", aciklama: "Kritik eşiğin altındaki ürün sayısı", href: "/mukellef/urun-hizmet/urunler" },
  { id: "acik-teklif", ad: "Açık Teklifler", aciklama: "Yanıt bekleyen teklif sayısı", href: "/mukellef/teklif/teklif-listesi" },
  { id: "cari-sayisi", ad: "Cari Sayısı", aciklama: "Kayıtlı müşteri ve tedarikçi", href: "/mukellef/musteri-tedarikci/musteriler" },
  { id: "gelen-e-belgeler", ad: "Gelen E-Belgeler", aciklama: "Gelen e-fatura ve e-irsaliyeler", href: "/mukellef/e-faturalar/gelen-e-faturalar" },
  { id: "gonderilen-e-belgeler", ad: "Gönderilen E-Belgeler", aciklama: "Giden e-fatura, e-arşiv ve e-irsaliyeler", href: "/mukellef/e-faturalar/giden-e-faturalar" },
  { id: "hatali-e-belgeler", ad: "Hatalı E-Belgeler", aciklama: "Gönderimde hata alan e-belgeler", href: "/mukellef/e-faturalar/giden-e-faturalar" },
];

export const VARSAYILAN_KISAYOLLAR: Kisayol[] = [
  { id: "k-cari", tur: "sayfa", kaynak: "musteri-tedarikci/cari-ekle" },
  { id: "k-satis", tur: "sayfa", kaynak: "gelirler/satis-faturalari/yeni" },
  { id: "k-gider", tur: "sayfa", kaynak: "gider/gider-ekle" },
  { id: "k-teklif", tur: "sayfa", kaynak: "teklif/teklif-olustur" },
  { id: "bekleyen-tahsilat", tur: "gosterge", kaynak: "bekleyen-tahsilat" },
  { id: "bekleyen-odeme", tur: "gosterge", kaynak: "bekleyen-odeme" },
  { id: "kasa-toplami", tur: "gosterge", kaynak: "kasa-toplami" },
  { id: "gelen-e-belgeler", tur: "gosterge", kaynak: "gelen-e-belgeler" },
];

const normal = (s: string) => s.toLocaleLowerCase("tr-TR").replace(/\s+/g, " ").trim();

/** Önceki sürümde kaydedilen ({label, value}) kısayolları yeni modele çevirir. */
function gocEt(ham: unknown): Kisayol | null {
  if (!ham || typeof ham !== "object") return null;
  const k = ham as Record<string, unknown>;
  if (typeof k.tur === "string" && typeof k.kaynak === "string") return k as unknown as Kisayol;
  const id = String(k.id ?? "");
  if (GOSTERGELER.some((g) => g.id === id)) return { id, tur: "gosterge", kaynak: id };
  const etiket = normal(String(k.label ?? ""));
  const sayfa = SAYFALAR.find((s) => normal(s.ad) === etiket) ?? SAYFALAR.find((s) => etiket && normal(s.ad).includes(etiket));
  if (sayfa) return { id: id || `k-${sayfa.id}`, tur: "sayfa", kaynak: sayfa.id };
  if (!etiket) return null;
  return { id: id || `not-${etiket}`, tur: "not", kaynak: "", baslik: String(k.label), deger: String(k.value ?? "") };
}

/* ------------------------------------------------------------------ */
/* Göstergelerin canlı değerleri                                       */
/* ------------------------------------------------------------------ */

type Ton = "normal" | "olumlu" | "olumsuz" | "uyari";
interface GostergeDegeri {
  deger: string;
  alt?: string;
  ton: Ton;
}

const tl = (n: number) => `₺${n.toLocaleString("tr-TR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
const BOS: Record<string, string>[] = [];

function useGostergeDegerleri(): Record<string, GostergeDegeri> {
  const store = useMukellefStore();
  return useMemo<Record<string, GostergeDegeri>>(() => {
    if (!store) return {};
    const belge = (k: string) => store.getDocumentRows(k);
    const ekstra = (k: string) => store.getExtraRows(k, BOS);
    const simdi = new Date();
    const buAy = (d: Date | null) => !!d && d.getFullYear() === simdi.getFullYear() && d.getMonth() === simdi.getMonth();
    const kurla = (r: Record<string, string>, n: number) => n * (r.__doviz && r.__doviz !== "TRY" ? Number(r.__kur) || 1 : 1);

    const tahsilat = { kalan: 0, adet: 0, geciken: 0, gecikenAdet: 0 };
    const odeme = { kalan: 0, adet: 0 };
    for (const modul of ["gelirler/satis-faturalari", "gelirler/alis-iade-faturalari", "giderler/alis-faturalari", "giderler/satis-iade-faturalari"]) {
      const yon = odemeYonu(modul)!;
      for (const r of belge(modul)) {
        const d = odemeDurumu(r, yon);
        const kalan = kurla(r, d.kalan);
        if (!kalan) continue;
        if (yon === "tahsilat") {
          tahsilat.kalan += kalan;
          tahsilat.adet++;
          if (d.gecikmis) {
            tahsilat.geciken += kalan;
            tahsilat.gecikenAdet++;
          }
        } else {
          odeme.kalan += kalan;
          odeme.adet++;
        }
      }
    }
    for (const g of ekstra("giderler/gider-listesi")) {
      if (g.Ödeme === "Ödendi") continue;
      const b = sayiCoz(g.Bakiye);
      if (b > 0) {
        odeme.kalan += b;
        odeme.adet++;
      }
    }

    const hesaplar = ekstra("nakit/kasa-ve-bankalar");
    const kasa = hesaplar.filter((h) => /kasa/i.test(h.Tür ?? "")).reduce((t, h) => t + sayiCoz(h.Bakiye), 0);
    const banka = hesaplar.filter((h) => !/kasa/i.test(h.Tür ?? "")).reduce((t, h) => t + sayiCoz(h.Bakiye), 0);

    const borclar = ekstra(BANKA_BORCLARI_STORE_KEY).map(borcuOku).map((b) => borcDurumu(b));
    const kalanBorc = borclar.reduce((t, d) => t + d.kalanBorc, 0);
    const gecikenTaksit = borclar.reduce((t, d) => t + d.geciken.length, 0);

    const satis =
      belge("gelirler/satis-faturalari").map(faturaOku).filter((f) => buAy(f.tarih)).reduce((t, f) => t + f.matrah, 0) -
      belge("giderler/satis-iade-faturalari").map(faturaOku).filter((f) => buAy(f.tarih)).reduce((t, f) => t + f.matrah, 0);
    const alis = belge("giderler/alis-faturalari").map(faturaOku).filter((f) => buAy(f.tarih)).reduce((t, f) => t + f.matrah, 0);
    const gider = ekstra("giderler/gider-listesi")
      .filter((g) => buAy(tarihCoz(g.__tarih) ?? tarihCoz(g.Tarih)))
      .reduce((t, g) => t + sayiCoz(g.Tutar) - (g["KDV Tutarı"] && g["KDV Tutarı"] !== "—" ? sayiCoz(g["KDV Tutarı"]) : 0), 0);

    const kritik = ekstra("stok/stok-karti-listesi")
      .map(karttanOku)
      .filter((k) => k.tur === "Ürün" && k.stokTakibi && k.kritikStok > 0 && k.stokMiktari <= k.kritikStok).length;
    const acikTeklif = ekstra("teklif/teklif-listesi").filter((t) => !/onay|redd|fatura|iptal/i.test(t.Durum ?? "")).length;
    const cariler = ekstra("musteri-tedarikci/cari-listesi").length;

    const gelen = belge("e-faturalar/gelen-e-faturalar").length + belge("e-irsaliyeler/gelen-e-irsaliyeler").length;
    const gidenler = [
      ...belge("e-faturalar/giden-e-faturalar"),
      ...belge("e-arsiv-faturalari/giden-e-arsiv-faturalari"),
      ...belge("e-irsaliyeler/giden-e-irsaliyeler"),
    ];
    const hatali = gidenler.filter((r) => /hata/i.test(r.durum ?? "")).length;
    const adet = (n: number) => `${n.toLocaleString("tr-TR")}`;

    const sonuc: Record<string, GostergeDegeri> = {
      "bekleyen-tahsilat": { deger: tl(tahsilat.kalan), alt: `${tahsilat.adet} fatura`, ton: "normal" },
      "geciken-tahsilat": { deger: tl(tahsilat.geciken), alt: `${tahsilat.gecikenAdet} fatura`, ton: tahsilat.gecikenAdet ? "olumsuz" : "normal" },
      "bekleyen-odeme": { deger: tl(odeme.kalan), alt: `${odeme.adet} kayıt`, ton: odeme.kalan ? "uyari" : "normal" },
      "kasa-toplami": { deger: tl(kasa), ton: kasa < 0 ? "olumsuz" : "olumlu" },
      "banka-toplami": { deger: tl(banka), ton: banka < 0 ? "olumsuz" : "olumlu" },
      "banka-borcu": { deger: tl(kalanBorc), alt: gecikenTaksit ? `${gecikenTaksit} geciken taksit` : undefined, ton: gecikenTaksit ? "olumsuz" : "normal" },
      "bu-ay-satis": { deger: tl(satis), ton: "olumlu" },
      "bu-ay-gider": { deger: tl(alis + gider), ton: "normal" },
      "kritik-stok": { deger: adet(kritik), alt: "ürün", ton: kritik ? "olumsuz" : "normal" },
      "acik-teklif": { deger: adet(acikTeklif), alt: "teklif", ton: "normal" },
      "cari-sayisi": { deger: adet(cariler), alt: "cari", ton: "normal" },
      "gelen-e-belgeler": { deger: adet(gelen), alt: "adet", ton: "normal" },
      "gonderilen-e-belgeler": { deger: adet(gidenler.length), alt: "adet", ton: "normal" },
      "hatali-e-belgeler": { deger: adet(hatali), alt: "adet", ton: hatali ? "olumsuz" : "normal" },
    };
    return sonuc;
  }, [store]);
}

/* ------------------------------------------------------------------ */
/* Bileşen                                                              */
/* ------------------------------------------------------------------ */

export function KisayollarBolumu({ duzenleme, onBildir }: { duzenleme: boolean; onBildir: (m: string, t?: "success" | "info") => void }) {
  const [ham, setHam] = useKaliciDurum<unknown[]>("dashboard/kisayollar", VARSAYILAN_KISAYOLLAR, VARSAYILAN_KISAYOLLAR);
  const kisayollar = useMemo(() => (Array.isArray(ham) ? ham.map(gocEt).filter((k): k is Kisayol => !!k) : VARSAYILAN_KISAYOLLAR), [ham]);
  const setKisayollar = (f: (k: Kisayol[]) => Kisayol[]) => setHam(f(kisayollar));
  const degerler = useGostergeDegerleri();
  const [ekleAcik, setEkleAcik] = useState(false);
  const [adlandir, setAdlandir] = useState<Kisayol | null>(null);
  const [yeniAd, setYeniAd] = useState("");

  const kaldir = (id: string) => {
    setKisayollar((l) => l.filter((k) => k.id !== id));
    onBildir("Kısayol kaldırıldı.", "success");
  };
  const tasi = (i: number, yon: -1 | 1) =>
    setKisayollar((l) => {
      const j = i + yon;
      if (j < 0 || j >= l.length) return l;
      const k = [...l];
      [k[i], k[j]] = [k[j], k[i]];
      return k;
    });

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <span className="text-sm font-bold text-foreground">Kısayollar</span>
          {duzenleme ? <span className="ml-2 text-[11px] text-muted-text">Sıralamak için okları, adını değiştirmek için kalemi kullanın.</span> : null}
        </div>
        <button
          type="button"
          onClick={() => setEkleAcik(true)}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Plus size={12} />
          Yeni Kısayol
        </button>
      </div>

      {kisayollar.length === 0 ? (
        <button
          type="button"
          onClick={() => setEkleAcik(true)}
          className="w-full rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-text hover:border-primary hover:text-primary"
        >
          Henüz kısayol yok. Sık kullandığınız sayfaları ve takip etmek istediğiniz değerleri ekleyin.
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3 @lg:grid-cols-3 @4xl:grid-cols-4">
          {kisayollar.map((k, i) => {
            const sayfa = k.tur === "sayfa" ? SAYFALAR.find((s) => s.id === k.kaynak) : undefined;
            const gosterge = k.tur === "gosterge" ? GOSTERGELER.find((g) => g.id === k.kaynak) : undefined;
            if (k.tur !== "not" && !sayfa && !gosterge) return null;
            const ad = k.baslik || sayfa?.ad || gosterge?.ad || "";
            const d = gosterge ? degerler[gosterge.id] : undefined;
            const href = sayfa?.href ?? gosterge?.href;
            const icerik =
              k.tur === "sayfa" && sayfa ? (
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
                    <sayfa.Ikon size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-bold text-foreground">{ad}</div>
                    <div className="flex items-center gap-0.5 text-[11px] text-muted-text">
                      {sayfa.grup}
                      <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-1">
                    <span className="text-[10.5px] font-bold uppercase tracking-wide text-muted-text">{ad}</span>
                    {href ? <ArrowUpRight size={12} className="shrink-0 text-muted-text opacity-0 transition-opacity group-hover:opacity-100" /> : null}
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span
                      className={cn(
                        "text-[19px] font-bold tabular-nums",
                        d?.ton === "olumsuz" ? "text-destructive" : d?.ton === "olumlu" ? "text-success" : d?.ton === "uyari" ? "text-[#B45309]" : "text-foreground",
                      )}
                    >
                      {k.tur === "not" ? k.deger || "—" : (d?.deger ?? "—")}
                    </span>
                    {d?.alt ? <span className="text-[11px] font-semibold text-muted-text">{d.alt}</span> : null}
                    {d?.ton === "olumlu" ? <TrendingUp size={12} strokeWidth={3} className="text-success" /> : null}
                    {d?.ton === "olumsuz" ? <TrendingDown size={12} strokeWidth={3} className="text-destructive" /> : null}
                  </div>
                </>
              );
            return (
              <div key={k.id} className="relative">
                {href && !duzenleme ? (
                  <Link
                    href={href}
                    className="group block h-full rounded-xl border border-border bg-card p-3.5 transition-colors hover:border-primary/60 hover:bg-[#EFF6FF]/50 focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    {icerik}
                  </Link>
                ) : (
                  <div className={cn("h-full rounded-xl border bg-card p-3.5", duzenleme ? "border-dashed border-primary/50" : "border-border")}>{icerik}</div>
                )}
                {duzenleme ? (
                  <div className="absolute -top-2 right-1 flex gap-0.5">
                    <button type="button" onClick={() => tasi(i, -1)} disabled={i === 0} aria-label="Sola taşı" className="flex h-5 w-5 items-center justify-center rounded-full bg-card text-muted-text shadow ring-1 ring-border hover:text-primary disabled:opacity-40">
                      <ArrowLeft size={11} />
                    </button>
                    <button type="button" onClick={() => tasi(i, 1)} disabled={i === kisayollar.length - 1} aria-label="Sağa taşı" className="flex h-5 w-5 items-center justify-center rounded-full bg-card text-muted-text shadow ring-1 ring-border hover:text-primary disabled:opacity-40">
                      <ArrowRight size={11} />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdlandir(k);
                        setYeniAd(ad);
                      }}
                      aria-label={`${ad} adını değiştir`}
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-card text-muted-text shadow ring-1 ring-border hover:text-primary"
                    >
                      <Pencil size={10} />
                    </button>
                    <button type="button" onClick={() => kaldir(k.id)} aria-label={`${ad} kısayolunu kaldır`} className="flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-white shadow-sm hover:bg-[#B91C1C]">
                      <X size={11} />
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {ekleAcik ? (
        <KisayolEkleModal
          mevcut={kisayollar}
          degerler={degerler}
          onEkle={(k) => {
            setKisayollar((l) => [...l, k]);
            onBildir("Kısayol eklendi.", "success");
          }}
          onClose={() => setEkleAcik(false)}
        />
      ) : null}

      {adlandir ? (
        <Modal title="Kısayolu Yeniden Adlandır" onClose={() => setAdlandir(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setKisayollar((l) => l.map((x) => (x.id === adlandir.id ? { ...x, baslik: yeniAd.trim() || undefined } : x)));
              setAdlandir(null);
            }}
            className="flex flex-col gap-3"
          >
            <input
              value={yeniAd}
              onChange={(e) => setYeniAd(e.target.value)}
              autoFocus
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <p className="text-[11px] text-muted-text">Boş bırakırsanız varsayılan ad kullanılır.</p>
            <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-[#1B3696]">
              Kaydet
            </button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}

function KisayolEkleModal({
  mevcut,
  degerler,
  onEkle,
  onClose,
}: {
  mevcut: Kisayol[];
  degerler: Record<string, GostergeDegeri>;
  onEkle: (k: Kisayol) => void;
  onClose: () => void;
}) {
  const [sekme, setSekme] = useState<"sayfa" | "gosterge">("sayfa");
  const [ara, setAra] = useState("");
  const q = normal(ara);
  const ekli = (tur: Kisayol["tur"], kaynak: string) => mevcut.some((k) => k.tur === tur && k.kaynak === kaynak);

  const sayfalar = SAYFALAR.filter((s) => !q || normal(`${s.ad} ${s.grup}`).includes(q));
  const gruplar = [...new Set(sayfalar.map((s) => s.grup))];
  const gostergeler = GOSTERGELER.filter((g) => !q || normal(`${g.ad} ${g.aciklama}`).includes(q));

  const ekleButonu = (tur: Kisayol["tur"], kaynak: string) =>
    ekli(tur, kaynak) ? (
      <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-success-text">
        <Check size={12} /> Eklendi
      </span>
    ) : (
      <button
        type="button"
        onClick={() => onEkle({ id: `k-${tur}-${kaynak}-${mevcut.length}`, tur, kaynak })}
        className="flex shrink-0 items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-semibold text-primary hover:border-primary hover:bg-[#EFF6FF]"
      >
        <Plus size={11} /> Ekle
      </button>
    );

  return (
    <Modal title="Yeni Kısayol" onClose={onClose} maxWidth="max-w-xl">
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted-bg p-1">
          {(
            [
              ["sayfa", "Sayfa / İşlem", MousePointerClick],
              ["gosterge", "Gösterge (canlı değer)", Gauge],
            ] as const
          ).map(([s, ad, Ikon]) => (
            <button
              key={s}
              type="button"
              onClick={() => setSekme(s)}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold",
                sekme === s ? "bg-card text-primary shadow-sm" : "text-muted-text hover:text-foreground",
              )}
            >
              <Ikon size={13} />
              {ad}
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-text">
          {sekme === "sayfa"
            ? "Tıklayınca ilgili ekranı doğrudan açan kısayollar (ör. Cari Ekle, Yeni Satış Faturası)."
            : "Kayıtlarınızdan otomatik hesaplanan değerler; tıklayınca ayrıntı ekranı açılır."}
        </p>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            value={ara}
            onChange={(e) => setAra(e.target.value)}
            placeholder={sekme === "sayfa" ? "Ara: cari, fatura, gider…" : "Ara: tahsilat, kasa, stok…"}
            autoFocus
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <div className="max-h-[50dvh] overflow-y-auto rounded-lg border border-border">
          {sekme === "sayfa" ? (
            gruplar.length === 0 ? (
              <p className="p-4 text-center text-xs text-muted-text">Eşleşen sayfa yok.</p>
            ) : (
              gruplar.map((g) => (
                <div key={g}>
                  <div className="sticky top-0 bg-muted-bg px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-muted-text">{g}</div>
                  {sayfalar
                    .filter((s) => s.grup === g)
                    .map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-2 border-t border-border px-3 py-2">
                        <span className="flex min-w-0 items-center gap-2 text-sm text-foreground">
                          <s.Ikon size={14} className="shrink-0 text-muted-text" />
                          <span className={cn("truncate", s.id.endsWith("/yeni") && "font-semibold")}>{s.ad}</span>
                        </span>
                        {ekleButonu("sayfa", s.id)}
                      </div>
                    ))}
                </div>
              ))
            )
          ) : gostergeler.length === 0 ? (
            <p className="p-4 text-center text-xs text-muted-text">Eşleşen gösterge yok.</p>
          ) : (
            gostergeler.map((g) => (
              <div key={g.id} className="flex items-center justify-between gap-2 border-t border-border px-3 py-2 first:border-t-0">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-foreground">{g.ad}</div>
                  <div className="text-[11px] text-muted-text">
                    {g.aciklama} · Şu an: <b className="text-foreground">{degerler[g.id]?.deger ?? "—"}</b>
                  </div>
                </div>
                {ekleButonu("gosterge", g.id)}
              </div>
            ))
          )}
        </div>
      </div>
    </Modal>
  );
}
