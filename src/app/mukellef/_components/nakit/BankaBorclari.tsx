"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calculator,
  Check,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Info,
  Landmark,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { StatTile } from "@/components/ui/Charts";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore } from "@/lib/mukellef-store";
import { cn } from "@/lib/utils";
import {
  BANKA_BORCLARI_STORE_KEY,
  BORC_TURLERI,
  anuite,
  aylikOran,
  borcDurumu,
  borcuOku,
  borcuYaz,
  isoCoz,
  isoTarih,
  planOlustur,
  type BankaBorcu,
  type FaizDonemi,
  type Taksit,
} from "@/lib/banka-borc";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const KASA_BANKA_KEY = "nakit/kasa-ve-bankalar";

const tl = (n: number) => `₺${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const trTarih = (iso?: string) => (iso ? isoCoz(iso).toLocaleDateString("tr-TR", { day: "2-digit", month: "short", year: "numeric" }) : "—");
const sayi = (s: string) => {
  const t = s.replace(/\s/g, "");
  if (!t) return 0;
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t);
  return Number.isFinite(n) ? n : 0;
};
const bakiyeCoz = (s?: string) => {
  const neg = /^\s*-/.test(s ?? "");
  const n = sayi((s ?? "").replace(/[^\d.,]/g, ""));
  return neg ? -n : n;
};
const bakiyeYaz = (n: number) => `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
const gunFarki = (iso: string, bugun: string) => Math.round((isoCoz(bugun).getTime() - isoCoz(iso).getTime()) / 86400000);

interface Taslak {
  rowId: string | null;
  banka: string;
  tur: string;
  aciklama: string;
  sozlesmeNo: string;
  anapara: string;
  faizOrani: string;
  faizDonemi: FaizDonemi;
  vergiOrani: string;
  vade: string;
  taksit: string;
  baslangic: string;
  odemeHesabi: string;
  notlar: string;
}

const bosTaslak = (): Taslak => ({
  rowId: null,
  banka: "",
  tur: "Kredi",
  aciklama: "",
  sozlesmeNo: "",
  anapara: "",
  faizOrani: "",
  faizDonemi: "Aylık",
  vergiOrani: "0",
  vade: "",
  taksit: "",
  baslangic: isoTarih(new Date()),
  odemeHesabi: "",
  notlar: "",
});

const BOS: Record<string, string>[] = [];
function yeniBorcId() {
  return `borc-${Date.now()}`;
}

const metin = (n: number) => (n ? String(n).replace(".", ",") : "");

export function BankaBorclari() {
  const store = useMukellefStore();
  const satirlar = store?.getExtraRows(BANKA_BORCLARI_STORE_KEY, BOS) ?? BOS;
  const hesaplar = store?.getExtraRows(KASA_BANKA_KEY, BOS) ?? BOS;
  const borclar = useMemo(() => satirlar.map(borcuOku), [satirlar]);
  const bugun = isoTarih(new Date());

  const [kapananlar, setKapananlar] = useState(false);
  const [acik, setAcik] = useState<Set<string>>(() => new Set());
  const [taslak, setTaslak] = useState<Taslak | null>(null);
  const [silinecek, setSilinecek] = useState<string | null>(null);

  const durumlar = useMemo(() => new Map(borclar.map((b) => [b.rowId!, borcDurumu(b, bugun)])), [borclar, bugun]);
  const aktifler = borclar.filter((b) => !durumlar.get(b.rowId!)!.kapandi);
  const gorunen = (kapananlar ? borclar : aktifler).slice().sort((a, b) => {
    const sa = durumlar.get(a.rowId!)!.siradaki?.vade ?? "9999";
    const sb = durumlar.get(b.rowId!)!.siradaki?.vade ?? "9999";
    return sa.localeCompare(sb);
  });

  const ozet = aktifler.reduce(
    (o, b) => {
      const d = durumlar.get(b.rowId!)!;
      o.toplam += d.toplamGeriOdeme;
      o.kalan += d.kalanBorc;
      o.aylik += d.siradaki?.tutar ?? 0;
      o.geciken += d.geciken.length;
      o.gecikenTutar += d.geciken.reduce((s, t) => s + t.tutar, 0);
      return o;
    },
    { toplam: 0, kalan: 0, aylik: 0, geciken: 0, gecikenTutar: 0 },
  );
  const buAyBitis = isoTarih(new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0));
  const buAyOdenecek = aktifler.reduce(
    (s, b) => s + b.plan.filter((t) => !t.odendi && t.vade <= buAyBitis).reduce((x, t) => x + t.tutar, 0),
    0,
  );

  const kaydetBorc = (b: BankaBorcu) => {
    if (!store) return;
    if (b.rowId) store.updateExtraRow(BANKA_BORCLARI_STORE_KEY, b.rowId, borcuYaz(b), []);
    else store.addExtraRow(BANKA_BORCLARI_STORE_KEY, { __rowId: yeniBorcId(), ...borcuYaz(b) }, []);
  };

  /** Ödeme hesabının bakiyesini değiştirir (ödeme: −, geri alma: +). */
  const hesapBakiyesi = (hesapAdi: string | undefined, fark: number) => {
    if (!store || !hesapAdi) return;
    const h = hesaplar.find((x) => x["Hesap Adı"] === hesapAdi);
    if (!h) return;
    store.updateExtraRow(KASA_BANKA_KEY, h.__rowId!, { Bakiye: bakiyeYaz(bakiyeCoz(h.Bakiye) + fark) }, []);
  };

  const taksitOde = (b: BankaBorcu, t: Taksit) => {
    const plan = b.plan.map((x) =>
      x.no === t.no ? { ...x, odendi: true, odemeTarihi: bugun, odemeHesabi: b.odemeHesabi || undefined } : x,
    );
    kaydetBorc({ ...b, plan });
    hesapBakiyesi(b.odemeHesabi, -t.tutar);
    store?.pushToast(
      `${b.banka} ${t.no}. taksit ödendi (${tl(t.tutar)})${b.odemeHesabi ? ` — ${b.odemeHesabi} bakiyesinden düşüldü` : ""}.`,
      "success",
    );
  };

  const taksitGeriAl = (b: BankaBorcu, t: Taksit) => {
    const plan = b.plan.map((x) => (x.no === t.no ? { ...x, odendi: false, odemeTarihi: undefined, odemeHesabi: undefined } : x));
    kaydetBorc({ ...b, plan });
    hesapBakiyesi(t.odemeHesabi, t.tutar);
    store?.pushToast(`${t.no}. taksit ödemesi geri alındı.`, "info");
  };

  const toggle = (id: string) =>
    setAcik((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Toplam Geri Ödeme" value={tl(ozet.toplam)} sub="Açık borçlar, faiz dahil" />
        <StatTile label="Kalan Borç" value={tl(ozet.kalan)} tone="destructive" sub={`${aktifler.length} açık borç`} />
        <StatTile label="Aylık Taksit Yükü" value={tl(ozet.aylik)} tone="primary" sub={`Bu ay ödenecek: ${tl(buAyOdenecek)}`} />
        <StatTile
          label="Geciken Taksit"
          value={String(ozet.geciken)}
          tone={ozet.geciken ? "destructive" : "muted"}
          sub={ozet.geciken ? tl(ozet.gecikenTutar) : "Geciken yok"}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-bold text-foreground">Banka Borçları</h3>
          <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-text">
            <input type="checkbox" checked={kapananlar} onChange={(e) => setKapananlar(e.target.checked)} className="accent-primary" />
            Kapananları göster
          </label>
        </div>
        <button type="button" onClick={() => setTaslak(bosTaslak())} className={primaryButtonClass}>
          <Plus size={14} />
          Yeni Borç
        </button>
      </div>

      {gorunen.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted-bg text-muted-text">
            <Landmark size={20} />
          </span>
          <p className="text-sm font-semibold text-foreground">Kayıtlı banka borcu yok</p>
          <p className="max-w-md text-xs text-muted-text">
            Kredi, kredi kartı taksitleri veya leasing borçlarınızı ekleyin; taksit planı otomatik çıkar, geciken taksitler
            işaretlenir ve Gelir-Gider raporunda faiz gideri ile nakit dengesi hesaplanır.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {gorunen.map((b) => {
            const d = durumlar.get(b.rowId!)!;
            const acikMi = acik.has(b.rowId!);
            const oran = d.taksitSayisi ? (d.odenenTaksit / d.taksitSayisi) * 100 : 0;
            const Ikon = /kart/i.test(b.tur) ? CreditCard : Landmark;
            return (
              <div key={b.rowId} className={cn("rounded-2xl border bg-card", d.geciken.length ? "border-destructive/40" : "border-border")}>
                <div className="flex items-start gap-3 p-4">
                  <button
                    type="button"
                    onClick={() => toggle(b.rowId!)}
                    aria-label={acikMi ? "Taksitleri gizle" : "Taksitleri göster"}
                    className="mt-1.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-text hover:bg-muted-bg"
                  >
                    {acikMi ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  <span className="mt-0.5 hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted-bg text-muted-text sm:flex">
                    <Ikon size={17} />
                  </span>
                  <button type="button" onClick={() => toggle(b.rowId!)} className="min-w-0 flex-1 text-left">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[15px] font-semibold text-foreground">{b.banka}</span>
                      <Badge tone="info">{b.tur}</Badge>
                      {d.kapandi ? <Badge tone="success">Kapandı</Badge> : null}
                      {d.geciken.length ? (
                        <Badge tone="destructive">
                          <AlertTriangle size={11} className="mr-0.5 inline" />
                          {d.geciken.length} geciken
                        </Badge>
                      ) : null}
                    </div>
                    {b.aciklama ? <p className="truncate text-xs text-muted-text">{b.aciklama}</p> : null}
                    <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-muted-text">
                      <span>
                        {d.odenenTaksit}/{d.taksitSayisi} taksit
                      </span>
                      <span>
                        Taksit: <b className="text-foreground">{tl(d.siradaki?.tutar ?? b.plan[0]?.tutar ?? 0)}</b>
                      </span>
                      {b.faizOrani ? (
                        <span>
                          Faiz: %{b.faizOrani.toLocaleString("tr-TR")} {b.faizDonemi.toLocaleLowerCase("tr-TR")}
                        </span>
                      ) : (
                        <span>Faizsiz</span>
                      )}
                      {d.siradaki ? (
                        <span className={d.siradaki.vade < bugun ? "font-semibold text-destructive-text" : ""}>
                          Sıradaki: {trTarih(d.siradaki.vade)}
                        </span>
                      ) : null}
                    </p>
                    <div className="mt-2 h-1.5 w-full max-w-md overflow-hidden rounded-full bg-muted-bg">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${oran}%` }} />
                    </div>
                  </button>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-text">Kalan</span>
                    <span className={cn("text-base font-bold tabular-nums", d.kalanBorc ? "text-destructive-text" : "text-success-text")}>
                      {tl(d.kalanBorc)}
                    </span>
                    <span className="text-[10px] text-muted-text">Toplam {tl(d.toplamGeriOdeme)}</span>
                    <div className="mt-1 flex gap-1">
                      <button
                        type="button"
                        onClick={() => setTaslak(taslakYap(b))}
                        aria-label="Düzenle"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
                      >
                        <Pencil size={14} />
                      </button>
                      {silinecek === b.rowId ? (
                        <button
                          type="button"
                          onClick={() => {
                            store?.deleteExtraRow(BANKA_BORCLARI_STORE_KEY, b.rowId!, []);
                            setSilinecek(null);
                          }}
                          className="h-7 rounded-lg bg-destructive px-2 text-[11px] font-semibold text-white"
                        >
                          Sil?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSilinecek(b.rowId!)}
                          aria-label="Sil"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {acikMi ? (
                  <div className="border-t border-border">
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 px-4 py-3 text-xs text-muted-text sm:grid-cols-4">
                      <span>
                        Ana para: <b className="text-foreground">{tl(b.anapara)}</b>
                      </span>
                      <span>
                        Toplam faiz{b.vergiOrani ? " + vergi" : ""}: <b className="text-foreground">{tl(d.toplamFaiz)}</b>
                      </span>
                      <span>
                        Kalan anapara: <b className="text-foreground">{tl(d.kalanAnapara)}</b>
                      </span>
                      <span>
                        Ödeme hesabı: <b className="text-foreground">{b.odemeHesabi || "—"}</b>
                      </span>
                      {b.sozlesmeNo ? <span>Sözleşme/Kart No: {b.sozlesmeNo}</span> : null}
                      {b.notlar ? <span className="col-span-full">Not: {b.notlar}</span> : null}
                    </div>
                    <YatayKaydirma>
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="bg-muted-bg text-left font-semibold text-muted-text">
                            <th className="px-4 py-2">#</th>
                            <th className="px-4 py-2">Vade</th>
                            <th className="px-4 py-2 text-right">Taksit</th>
                            <th className="px-4 py-2 text-right">Faiz{b.vergiOrani ? " + Vergi" : ""}</th>
                            <th className="px-4 py-2 text-right">Anapara</th>
                            <th className="px-4 py-2 text-right">Kalan Anapara</th>
                            <th className="px-4 py-2">Durum</th>
                            <th className="px-4 py-2" />
                          </tr>
                        </thead>
                        <tbody>
                          {b.plan.map((t) => {
                            const gecikti = !t.odendi && t.vade < bugun;
                            const siradakiMi = d.siradaki?.no === t.no;
                            return (
                              <tr key={t.no} className={cn("border-t border-border", gecikti && "bg-destructive-bg/40", siradakiMi && !gecikti && "bg-primary/5")}>
                                <td className="px-4 py-2 text-muted-text">{t.no}</td>
                                <td className="whitespace-nowrap px-4 py-2">{trTarih(t.vade)}</td>
                                <td className="whitespace-nowrap px-4 py-2 text-right font-semibold tabular-nums">{tl(t.tutar)}</td>
                                <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums text-muted-text">{tl(t.faiz + t.vergi)}</td>
                                <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums text-muted-text">{tl(t.anapara)}</td>
                                <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums text-muted-text">{tl(t.kalan)}</td>
                                <td className="whitespace-nowrap px-4 py-2">
                                  {t.odendi ? (
                                    <span className="font-semibold text-success-text">Ödendi · {trTarih(t.odemeTarihi)}</span>
                                  ) : gecikti ? (
                                    <span className="font-semibold text-destructive-text">{gunFarki(t.vade, bugun)} gün gecikti</span>
                                  ) : (
                                    <span className="text-muted-text">Bekliyor</span>
                                  )}
                                </td>
                                <td className="whitespace-nowrap px-4 py-2 text-right">
                                  {t.odendi ? (
                                    <button
                                      type="button"
                                      onClick={() => taksitGeriAl(b, t)}
                                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-muted-text hover:bg-muted-bg"
                                    >
                                      <RotateCcw size={12} />
                                      Geri al
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => taksitOde(b, t)}
                                      className={cn(
                                        "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold",
                                        gecikti || siradakiMi ? "bg-primary text-white hover:bg-[#1B3696]" : "border border-border text-foreground/80 hover:border-primary",
                                      )}
                                    >
                                      <Check size={12} />
                                      Öde
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </YatayKaydirma>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      <p className="flex items-start gap-1.5 text-[11px] text-muted-text">
        <Info size={13} className="mt-px shrink-0" />
        Muhasebe notu: taksitlerin yalnızca faiz (ve KKDF/BSMV) kısmı Gelir-Gider raporunda &quot;Kredi Faizleri&quot; gideri
        olarak yazılır; anapara geri ödemesi gider değil, borç azalışıdır. Nakit dengesinde ise taksitin tamamı çıkış sayılır.
      </p>

      {taslak ? (
        <BorcFormu
          taslak={taslak}
          setTaslak={setTaslak}
          hesaplar={hesaplar.map((h) => h["Hesap Adı"]).filter(Boolean)}
          mevcut={taslak.rowId ? borclar.find((x) => x.rowId === taslak.rowId) : undefined}
          onKaydet={(b) => {
            kaydetBorc(b);
            store?.pushToast(taslak.rowId ? "Borç güncellendi." : `${b.banka} borcu ve ${b.plan.length} taksitlik plan oluşturuldu.`, "success");
            setTaslak(null);
          }}
          onHata={(m) => store?.pushToast(m, "destructive")}
        />
      ) : null}
    </div>
  );
}

function taslakYap(b: BankaBorcu): Taslak {
  return {
    rowId: b.rowId ?? null,
    banka: b.banka,
    tur: b.tur,
    aciklama: b.aciklama,
    sozlesmeNo: b.sozlesmeNo,
    anapara: metin(b.anapara),
    faizOrani: metin(b.faizOrani),
    faizDonemi: b.faizDonemi,
    vergiOrani: String(b.vergiOrani || 0),
    vade: b.vade ? String(b.vade) : "",
    taksit: metin(b.taksitTutari),
    baslangic: b.baslangic,
    odemeHesabi: b.odemeHesabi,
    notlar: b.notlar,
  };
}

function Alan({ etiket, children, ipucu, className }: { etiket: string; children: React.ReactNode; ipucu?: string; className?: string }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1 text-xs font-semibold text-foreground/80", className)}>
      {etiket}
      {children}
      {ipucu ? <span className="text-[10px] font-normal text-muted-text">{ipucu}</span> : null}
    </label>
  );
}

function BorcFormu({
  taslak,
  setTaslak,
  hesaplar,
  mevcut,
  onKaydet,
  onHata,
}: {
  taslak: Taslak;
  setTaslak: (t: Taslak | null) => void;
  hesaplar: string[];
  mevcut?: BankaBorcu;
  onKaydet: (b: BankaBorcu) => void;
  onHata: (m: string) => void;
}) {
  const g = (p: Partial<Taslak>) => setTaslak({ ...taslak, ...p });
  const odenmisVar = !!mevcut?.plan.some((t) => t.odendi);

  const parametreler = {
    anapara: sayi(taslak.anapara),
    faizOrani: sayi(taslak.faizOrani),
    faizDonemi: taslak.faizDonemi,
    vergiOrani: sayi(taslak.vergiOrani),
    vade: Math.floor(sayi(taslak.vade)),
    taksitTutari: sayi(taslak.taksit),
    baslangic: taslak.baslangic,
  };
  const onizleme = planOlustur(parametreler);
  const toplam = onizleme.reduce((s, t) => s + t.tutar, 0);
  const faiz = onizleme.reduce((s, t) => s + t.faiz + t.vergi, 0);
  const hesaplanan = anuite(parametreler.anapara, aylikOran(parametreler.faizOrani, parametreler.faizDonemi, parametreler.vergiOrani), parametreler.vade);
  const yetersizTaksit =
    parametreler.taksitTutari > 0 && onizleme.length > 0 && onizleme[onizleme.length - 1].tutar > parametreler.taksitTutari * 1.5;

  const kaydet = () => {
    if (!taslak.banka.trim()) return onHata("Banka adı zorunlu.");
    if (parametreler.anapara <= 0) return onHata("Ana para 0'dan büyük olmalı.");
    if (parametreler.vade <= 0 || parametreler.vade > 600) return onHata("Vade (taksit sayısı) 1 ile 600 arasında olmalı.");
    let plan = onizleme;
    if (mevcut && odenmisVar) {
      // Ödenmiş taksitler olduğu gibi korunur.
      plan = plan.map((t) => mevcut.plan.find((x) => x.no === t.no && x.odendi) ?? t);
    }
    onKaydet({
      rowId: taslak.rowId ?? undefined,
      banka: taslak.banka,
      tur: taslak.tur,
      aciklama: taslak.aciklama,
      sozlesmeNo: taslak.sozlesmeNo,
      ...parametreler,
      odemeHesabi: taslak.odemeHesabi,
      notlar: taslak.notlar,
      plan,
    });
  };

  return (
    <Modal title={taslak.rowId ? "Banka Borcunu Düzenle" : "Yeni Banka Borcu"} onClose={() => setTaslak(null)} maxWidth="max-w-2xl">
      <div className="flex flex-col gap-3.5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Alan etiket="Banka *">
            <input value={taslak.banka} onChange={(e) => g({ banka: e.target.value })} placeholder="Ör. Garanti BBVA" className={inputClass} autoFocus />
          </Alan>
          <Alan etiket="Borç Türü">
            <select value={taslak.tur} onChange={(e) => g({ tur: e.target.value })} className={inputClass}>
              {BORC_TURLERI.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Alan>
          <Alan etiket="Açıklama">
            <input value={taslak.aciklama} onChange={(e) => g({ aciklama: e.target.value })} placeholder="Taşıt kredisi, Bonus kart…" className={inputClass} />
          </Alan>
          <Alan etiket="Sözleşme / Kart No">
            <input value={taslak.sozlesmeNo} onChange={(e) => g({ sozlesmeNo: e.target.value })} placeholder="Son 4 hane yeterli" className={inputClass} />
          </Alan>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Alan etiket="Ana Para (₺) *">
            <input inputMode="decimal" value={taslak.anapara} onChange={(e) => g({ anapara: e.target.value })} placeholder="0,00" className={cn(inputClass, "text-right")} />
          </Alan>
          <Alan etiket="Faiz Oranı (%)">
            <div className="flex gap-1">
              <input inputMode="decimal" value={taslak.faizOrani} onChange={(e) => g({ faizOrani: e.target.value })} placeholder="0" className={cn(inputClass, "min-w-0 flex-1 text-right")} />
              <select value={taslak.faizDonemi} onChange={(e) => g({ faizDonemi: e.target.value as FaizDonemi })} className={cn(inputClass, "w-[78px] px-1.5")} aria-label="Faiz dönemi">
                <option>Aylık</option>
                <option>Yıllık</option>
              </select>
            </div>
          </Alan>
          <Alan etiket="Vade (taksit) *">
            <input inputMode="numeric" value={taslak.vade} onChange={(e) => g({ vade: e.target.value.replace(/\D/g, "") })} placeholder="12" className={cn(inputClass, "text-right")} />
          </Alan>
          <Alan etiket="Taksit (₺)" ipucu="Boşsa eşit taksit hesaplanır">
            <input inputMode="decimal" value={taslak.taksit} onChange={(e) => g({ taksit: e.target.value })} placeholder={hesaplanan ? metin(hesaplanan) : "0,00"} className={cn(inputClass, "text-right")} />
          </Alan>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <Alan etiket="KKDF + BSMV (%, faiz üzerinden)" className="w-56" ipucu="Ödeme planınızdaki oranı girin (bireysel kredilerde genelde KKDF %15 + BSMV %15).">
            <input inputMode="decimal" value={taslak.vergiOrani} onChange={(e) => g({ vergiOrani: e.target.value })} className={cn(inputClass, "text-right")} />
          </Alan>
          <button
            type="button"
            onClick={() => (hesaplanan ? g({ taksit: metin(hesaplanan) }) : onHata("Önce ana para ve vadeyi girin."))}
            className={cn(secondaryButtonClass, "mb-[18px]")}
          >
            <Calculator size={14} />
            Taksiti hesapla (anüite)
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Alan etiket="Kredi Kullanım Tarihi" ipucu="İlk taksit bu tarihten bir ay sonra planlanır.">
            <input type="date" value={taslak.baslangic} onChange={(e) => g({ baslangic: e.target.value || isoTarih(new Date()) })} className={inputClass} />
          </Alan>
          <Alan etiket="Ödeme Hesabı" ipucu="Taksit ödendiğinde bu hesabın bakiyesinden düşülür.">
            <select value={taslak.odemeHesabi} onChange={(e) => g({ odemeHesabi: e.target.value })} className={inputClass}>
              <option value="">—</option>
              {hesaplar.map((h) => (
                <option key={h}>{h}</option>
              ))}
            </select>
          </Alan>
        </div>

        {onizleme.length ? (
          <div className="grid grid-cols-2 gap-2 rounded-xl border border-primary/20 bg-primary/5 p-3 text-xs sm:grid-cols-4">
            <div>
              <span className="block text-muted-text">Taksit</span>
              <b className="text-foreground">
                {onizleme.length} × {tl(onizleme[0].tutar)}
              </b>
            </div>
            <div>
              <span className="block text-muted-text">Toplam geri ödeme</span>
              <b className="text-foreground">{tl(toplam)}</b>
            </div>
            <div>
              <span className="block text-muted-text">Toplam faiz{parametreler.vergiOrani ? " + vergi" : ""}</span>
              <b className="text-destructive-text">{tl(faiz)}</b>
            </div>
            <div>
              <span className="block text-muted-text">İlk / son taksit</span>
              <b className="text-foreground">
                {trTarih(onizleme[0].vade)} – {trTarih(onizleme[onizleme.length - 1].vade)}
              </b>
            </div>
            {yetersizTaksit ? (
              <p className="col-span-full font-semibold text-destructive-text">
                Girilen taksit faiz ve anaparayı karşılamıyor; son taksit {tl(onizleme[onizleme.length - 1].tutar)} çıkıyor.
              </p>
            ) : null}
          </div>
        ) : null}

        <Alan etiket="Notlar">
          <textarea value={taslak.notlar} onChange={(e) => g({ notlar: e.target.value })} rows={2} className={inputClass} />
        </Alan>

        {odenmisVar ? (
          <p className="flex items-start gap-1.5 text-[11px] text-muted-text">
            <Info size={13} className="mt-px shrink-0" />
            Ödenmiş taksitler korunur; ödenmemiş taksitler yeni bilgilere göre yeniden planlanır.
          </p>
        ) : null}

        <button type="button" onClick={kaydet} className={cn(primaryButtonClass, "w-full justify-center py-2.5")}>
          {taslak.rowId ? "Değişiklikleri Kaydet" : "Borcu ve Taksit Planını Oluştur"}
        </button>
      </div>
    </Modal>
  );
}
