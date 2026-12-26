"use client";

/**
 * Raporların gerçek hesaplardaki sürümleri: yalnızca kullanıcının sisteme
 * girdiği kayıtlardan hesaplanır (yönetici önizlemesindeki demo raporlar
 * ayrı dosyalarda kalır). Kayıt yoksa tablolar boş, özetler sıfır görünür.
 */

import { odemeDurumu } from "@/lib/odeme-durumu";
import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { DonutChart, StatTile } from "@/components/ui/Charts";
import { useMukellefStore, type MukellefStoreValue } from "@/lib/mukellef-store";
import { ReportTable } from "./reportUtils";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

/* ------------------------------------------------------------------ */
/* Yardımcılar                                                          */
/* ------------------------------------------------------------------ */

/** "₺1.234,56", "1.234,56 ₺", "(B) 1.234,56 ₺", "1234.5" → sayı */
export function sayiCoz(s?: string | null): number {
  if (!s) return 0;
  const negatif = /^\s*-|\(A\)\s*-/.test(s);
  let t = s.replace(/[^\d.,]/g, "");
  if (!t) return 0;
  if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
  else if ((t.match(/\./g) ?? []).length > 1) t = t.replace(/\./g, "");
  const n = Number(t);
  if (!Number.isFinite(n)) return 0;
  return negatif ? -n : n;
}

/** "13.12.2026", "2026-12-13", "2026-12-13T10:00" → Date */
export function tarihCoz(s?: string | null): Date | null {
  if (!s || s === "—") return null;
  let m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(s);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return null;
}

const tl = (n: number) => `₺${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const trTarih = (d: Date | null) => (d ? d.toLocaleDateString("tr-TR") : "—");
const donem = (d: Date | null) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` : "—");
const RENKLER = ["#1E40AF", "#3B82F6", "#059669", "#B45309", "#7C3AED", "#DC2626", "#0891B2"];

type Store = MukellefStoreValue | null;

export interface FaturaKaydi {
  no: string;
  cari: string;
  tarih: Date | null;
  vade: Date | null;
  /** TL karşılığı (döviz × kur) */
  toplam: number;
  matrah: number;
  kdv: number;
  doviz: string;
  durum: string;
  /** Tahsil/ödeme sonrası kalan (TL) — bkz. lib/odeme-durumu.ts */
  kalan: number;
  tip: string;
  proje: string;
  kdvDagilimi: Record<string, { matrah: number; kdv: number }>;
}

const SATIS_MODULLERI = ["gelirler/satis-faturalari"];
const SATIS_IADE_MODULLERI = ["giderler/satis-iade-faturalari"];
const ALIS_MODULLERI = ["giderler/alis-faturalari"];
const ALIS_IADE_MODULLERI = ["gelirler/alis-iade-faturalari"];

export function faturaOku(r: Record<string, string>): FaturaKaydi {
  const kur = Number(r.__kur) || 1;
  const doviz = r.__doviz || r.dovizCinsi || r.dovizKodu || "TRY";
  const carp = doviz === "TRY" ? 1 : kur;
  const toplamHam = r.__toplam !== undefined ? Number(r.__toplam) : sayiCoz(r.tutar ?? r.odenecekTutar);
  const kdvHam = r.__kdv !== undefined ? Number(r.__kdv) : sayiCoz(r.kdvTutari);
  const matrahHam = r.__matrah !== undefined ? Number(r.__matrah) : toplamHam - kdvHam;
  let kdvDagilimi: FaturaKaydi["kdvDagilimi"] = {};
  try {
    kdvDagilimi = r.__kdvDagilimi ? JSON.parse(r.__kdvDagilimi) : {};
  } catch {
    kdvDagilimi = {};
  }
  return {
    no: r.faturaNo || "—",
    cari: r.musteri || r.musteriTedarikci || "—",
    tarih: tarihCoz(r.__tarih) ?? tarihCoz(r.tarih),
    vade: tarihCoz(r.__vade) ?? tarihCoz(r.vadeTarihi),
    toplam: toplamHam * carp,
    matrah: matrahHam * carp,
    kdv: kdvHam * carp,
    doviz,
    durum: r.durum || "—",
    kalan: odemeDurumu(r, "tahsilat").kalan * carp,
    tip: r.faturaTipi || "—",
    proje: r.__proje || "",
    kdvDagilimi: Object.fromEntries(
      Object.entries(kdvDagilimi).map(([k, v]) => [k, { matrah: v.matrah * carp, kdv: v.kdv * carp }]),
    ),
  };
}

function faturalar(store: Store, moduller: string[]): FaturaKaydi[] {
  if (!store) return [];
  return moduller.flatMap((m) => store.getDocumentRows(m)).map(faturaOku);
}

function extra(store: Store, key: string) {
  return store?.getExtraRows(key, []) ?? [];
}

function Bos({ metin }: { metin: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-medium text-primary">
      <Info size={14} className="mt-0.5 shrink-0" />
      {metin}
    </div>
  );
}

/** Değerleri en büyük n dilime, kalanını "Diğer"e toplar. */
function dilimler(harita: Map<string, number>, n = 4) {
  const sirali = [...harita.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const ust = sirali.slice(0, n);
  const diger = sirali.slice(n).reduce((t, [, v]) => t + v, 0);
  if (diger > 0) ust.push(["Diğer", diger]);
  return ust.map(([label, value], i) => ({ label, value: Math.round(value), color: RENKLER[i % RENKLER.length] }));
}

/* ------------------------------------------------------------------ */
/* Satış Raporu                                                         */
/* ------------------------------------------------------------------ */

export function SatisRaporuGercek() {
  const store = useMukellefStore();
  const satislar = useMemo(() => faturalar(store, SATIS_MODULLERI), [store]);
  const iadeler = useMemo(() => faturalar(store, SATIS_IADE_MODULLERI), [store]);

  const toplam = satislar.reduce((t, f) => t + f.toplam, 0);
  const iadeToplam = iadeler.reduce((t, f) => t + f.toplam, 0);
  const simdi = new Date();
  const buAy = satislar.filter((f) => f.tarih && f.tarih.getMonth() === simdi.getMonth() && f.tarih.getFullYear() === simdi.getFullYear());

  const tipDagilimi = new Map<string, number>();
  const cariDagilimi = new Map<string, number>();
  const dovizDagilimi = new Map<string, number>();
  for (const f of satislar) {
    tipDagilimi.set(f.tip, (tipDagilimi.get(f.tip) ?? 0) + f.toplam);
    cariDagilimi.set(f.cari, (cariDagilimi.get(f.cari) ?? 0) + f.toplam);
    dovizDagilimi.set(f.doviz, (dovizDagilimi.get(f.doviz) ?? 0) + f.toplam);
  }

  const rows = satislar
    .slice()
    .sort((a, b) => (b.tarih?.getTime() ?? 0) - (a.tarih?.getTime() ?? 0))
    .map((f) => ({
      "Fatura No": f.no,
      Müşteri: f.cari,
      Tarih: trTarih(f.tarih),
      Kategori: f.tip,
      Tutar: tl(f.toplam),
      Durum: f.durum,
    }));

  return (
    <div className="flex flex-col gap-4">
      {satislar.length === 0 ? <Bos metin="Henüz satış faturası yok. Gelirler > Satış Faturaları'ndan fatura oluşturdukça rapor dolacak." /> : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <StatTile label="Toplam Satış" value={tl(toplam)} tone="primary" />
        <StatTile label="Fatura Adedi" value={String(buAy.length)} sub="Bu ay" />
        <StatTile label="Ortalama Fatura Tutarı" value={tl(satislar.length ? toplam / satislar.length : 0)} />
        <StatTile
          label="İade Oranı"
          value={`%${(toplam ? (iadeToplam / toplam) * 100 : 0).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`}
          tone="destructive"
        />
      </div>
      {satislar.length ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
          <h3 className="text-sm font-bold text-foreground">Satışların Dağılımı</h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <DonutChart title="Fatura Tipi Bazında" data={dilimler(tipDagilimi)} />
            <DonutChart title="Müşteri Bazında" data={dilimler(cariDagilimi)} />
            <DonutChart title="Döviz Bazında" data={dilimler(dovizDagilimi)} />
          </div>
        </div>
      ) : null}
      <ReportTable
        columns={["Fatura No", "Müşteri", "Tarih", "Kategori", "Tutar", "Durum"].map((k) => ({ key: k, label: k }))}
        rows={rows}
        fileBaseName="satis-raporu"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* KDV Raporu                                                           */
/* ------------------------------------------------------------------ */

export function KdvRaporuGercek() {
  const store = useMukellefStore();
  const rows = useMemo(() => {
    type Satir = { donem: string; tur: string; oran: string; matrah: number; hesaplanan: number; indirilecek: number };
    const satirlar = new Map<string, Satir>();
    const ekle = (f: FaturaKaydi, tur: string, isaret: 1 | -1, hesaplananMi: boolean) => {
      const dagilim = Object.keys(f.kdvDagilimi).length
        ? f.kdvDagilimi
        : { [f.matrah ? String(Math.round((f.kdv / f.matrah) * 100)) : "0"]: { matrah: f.matrah, kdv: f.kdv } };
      for (const [oran, d] of Object.entries(dagilim)) {
        const anahtar = `${donem(f.tarih)}|${tur}|${oran}`;
        const s = satirlar.get(anahtar) ?? { donem: donem(f.tarih), tur, oran, matrah: 0, hesaplanan: 0, indirilecek: 0 };
        s.matrah += isaret * d.matrah;
        if (hesaplananMi) s.hesaplanan += isaret * d.kdv;
        else s.indirilecek += isaret * d.kdv;
        satirlar.set(anahtar, s);
      }
    };
    for (const f of faturalar(store, SATIS_MODULLERI)) ekle(f, "Satış Faturası", 1, true);
    for (const f of faturalar(store, SATIS_IADE_MODULLERI)) ekle(f, "Satış İade Faturası", -1, true);
    for (const f of faturalar(store, ALIS_MODULLERI)) ekle(f, "Alış Faturası", 1, false);
    for (const f of faturalar(store, ALIS_IADE_MODULLERI)) ekle(f, "Alış İade Faturası", -1, false);
    for (const g of extra(store, "giderler/gider-listesi")) {
      const kdv = sayiCoz(g["KDV Tutarı"]);
      if (!kdv) continue;
      const t = tarihCoz(g.__tarih) ?? tarihCoz(g.Tarih);
      const anahtar = `${donem(t)}|Gider|—`;
      const s = satirlar.get(anahtar) ?? { donem: donem(t), tur: "Gider", oran: "—", matrah: 0, hesaplanan: 0, indirilecek: 0 };
      s.matrah += sayiCoz(g.Tutar) - kdv;
      s.indirilecek += kdv;
      satirlar.set(anahtar, s);
    }
    return [...satirlar.values()].sort((a, b) => b.donem.localeCompare(a.donem) || a.tur.localeCompare(b.tur));
  }, [store]);

  const hesaplanan = rows.reduce((t, r) => t + r.hesaplanan, 0);
  const indirilecek = rows.reduce((t, r) => t + r.indirilecek, 0);

  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 ? <Bos metin="Henüz KDV'li fatura ya da gider kaydı yok." /> : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Hesaplanan KDV" value={tl(hesaplanan)} tone="primary" />
        <StatTile label="İndirilecek KDV" value={tl(indirilecek)} />
        <StatTile
          label={hesaplanan - indirilecek >= 0 ? "Ödenecek KDV" : "Devreden KDV"}
          value={tl(Math.abs(hesaplanan - indirilecek))}
          tone={hesaplanan - indirilecek >= 0 ? "destructive" : "success"}
        />
      </div>
      <ReportTable
        columns={[
          { key: "Dönem", label: "Dönem" },
          { key: "Belge Türü", label: "Belge Türü" },
          { key: "KDV Oranı", label: "KDV Oranı" },
          { key: "Matrah", label: "Matrah" },
          { key: "Hesaplanan KDV", label: "Hesaplanan KDV" },
          { key: "İndirilecek KDV", label: "İndirilecek KDV" },
        ]}
        rows={rows.map((r) => ({
          Dönem: r.donem,
          "Belge Türü": r.tur,
          "KDV Oranı": r.oran === "—" ? "—" : `%${r.oran}`,
          Matrah: tl(r.matrah),
          "Hesaplanan KDV": r.hesaplanan ? tl(r.hesaplanan) : "—",
          "İndirilecek KDV": r.indirilecek ? tl(r.indirilecek) : "—",
        }))}
        fileBaseName="kdv-raporu"
      />
      <p className="text-[11px] text-muted-text">
        Bilgi amaçlıdır; beyanname için kayıtların mali müşaviriniz tarafından kontrol edilmesi gerekir.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Kasa / Banka                                                         */
/* ------------------------------------------------------------------ */

export function KasaBankaRaporuGercek() {
  const store = useMukellefStore();
  const hesaplar = extra(store, "nakit/kasa-ve-bankalar");
  const kasa = hesaplar.filter((h) => /kasa/i.test(h.Tür ?? "")).reduce((t, h) => t + sayiCoz(h.Bakiye), 0);
  const banka = hesaplar.filter((h) => !/kasa/i.test(h.Tür ?? "")).reduce((t, h) => t + sayiCoz(h.Bakiye), 0);

  return (
    <div className="flex flex-col gap-4">
      {hesaplar.length === 0 ? <Bos metin="Henüz kasa veya banka hesabı tanımlanmamış (Nakit > Kasa ve Bankalar)." /> : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Toplam Kasa Bakiyesi" value={tl(kasa)} tone="primary" />
        <StatTile label="Toplam Banka Bakiyesi" value={tl(banka)} tone="success" />
        <StatTile label="Hesap Sayısı" value={String(hesaplar.length)} />
      </div>
      <ReportTable
        columns={[
          { key: "Hesap Adı", label: "Hesap" },
          { key: "Tür", label: "Tür" },
          { key: "Hesap Kodu", label: "Hesap Kodu" },
          { key: "IBAN", label: "IBAN" },
          { key: "Bakiye", label: "Bakiye" },
        ]}
        rows={hesaplar}
        fileBaseName="kasa-banka-raporu"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stok                                                                 */
/* ------------------------------------------------------------------ */

export function StoktakiUrunlerRaporuGercek() {
  const store = useMukellefStore();
  const urunler = extra(store, "stok/stok-karti-listesi");
  const rows = urunler.map((u) => {
    const miktar = sayiCoz(u["Stok Miktarı"]);
    const maliyet = sayiCoz(u["Alış Fiyatı"]);
    return {
      "Ürün Kodu": u["Stok Kodu"] ?? "—",
      "Ürün Adı": u["Stok Adı"] ?? "—",
      Depo: u.Depo ?? "—",
      Stok: `${miktar.toLocaleString("tr-TR")} ${u.Birim ?? ""}`.trim(),
      "Birim Maliyet": tl(maliyet),
      "Toplam Değer": tl(miktar * maliyet),
      __miktar: String(miktar),
      __kritik: String(sayiCoz(u["Kritik Stok"])),
      __deger: String(miktar * maliyet),
    };
  });
  const toplamAdet = rows.reduce((t, r) => t + Number(r.__miktar), 0);
  const toplamDeger = rows.reduce((t, r) => t + Number(r.__deger), 0);
  const kritik = rows.filter((r) => Number(r.__kritik) > 0 && Number(r.__miktar) <= Number(r.__kritik)).length;
  const tukenen = rows.filter((r) => Number(r.__miktar) <= 0).length;

  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 ? <Bos metin="Henüz stok kartı yok (Stok > Stok Kartı Ekle)." /> : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatTile label="Toplam Ürün Çeşidi" value={String(rows.length)} />
        <StatTile label="Toplam Stok Adedi" value={toplamAdet.toLocaleString("tr-TR")} />
        <StatTile label="Toplam Envanter Değeri" value={tl(toplamDeger)} tone="primary" sub="Alış fiyatı üzerinden" />
        <StatTile label="Kritik Stok Altında" value={`${kritik} ürün`} tone={kritik ? "destructive" : "success"} />
        <StatTile label="Stok Dışı Kalan" value={`${tukenen} ürün`} tone={tukenen ? "destructive" : "success"} />
      </div>
      <ReportTable
        columns={["Ürün Kodu", "Ürün Adı", "Depo", "Stok", "Birim Maliyet", "Toplam Değer"].map((k) => ({ key: k, label: k }))}
        rows={rows}
        fileBaseName="stoktaki-urunler-raporu"
      />
    </div>
  );
}

export function StokHareketRaporuGercek() {
  const store = useMukellefStore();
  const rows = extra(store, "stok/stok-hareketleri").map((r) => ({ ...r, "Hareket Tipi": r["Hareket Türü"] ?? "—" }));
  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 ? <Bos metin="Henüz stok hareketi yok (Stok > Depo Hareketleri)." /> : null}
      <ReportTable
        columns={["Tarih", "Ürün Adı", "Hareket Tipi", "Miktar", "Depo", "Belge No"].map((k) => ({ key: k, label: k }))}
        rows={rows}
        fileBaseName="stok-hareket-raporu"
      />
    </div>
  );
}

export function SiparisHareketRaporuGercek() {
  const store = useMukellefStore();
  const rows = extra(store, "siparis/siparis-listesi").map((r) => ({ ...r, Müşteri: r["Cari Hesap"] ?? "—" }));
  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 ? <Bos metin="Henüz sipariş yok (Siparişler > Sipariş Oluştur)." /> : null}
      <ReportTable
        columns={["Sipariş No", "Müşteri", "Tarih", "Sipariş Tipi", "Tutar", "Durum"].map((k) => ({ key: k, label: k }))}
        rows={rows}
        fileBaseName="siparis-hareket-raporu"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cari Yaşlandırma                                                     */
/* ------------------------------------------------------------------ */

interface Yas {
  cari: string;
  toplam: number;
  g0: number;
  g31: number;
  g61: number;
  g90: number;
  kalemler: { belge: string; tarih: Date | null; gun: number; tutar: number }[];
}

export function CariYaslandirmaRaporuGercek() {
  const store = useMukellefStore();
  const [acik, setAcik] = useState<string | null>(null);

  const liste = useMemo(() => {
    const bugun = new Date();
    const harita = new Map<string, Yas>();
    const ekle = (cari: string, belge: string, tarih: Date | null, tutar: number) => {
      if (!tutar) return;
      const gun = tarih ? Math.max(0, Math.floor((bugun.getTime() - tarih.getTime()) / 86_400_000)) : 0;
      const y = harita.get(cari) ?? { cari, toplam: 0, g0: 0, g31: 0, g61: 0, g90: 0, kalemler: [] };
      y.toplam += tutar;
      if (gun <= 30) y.g0 += tutar;
      else if (gun <= 60) y.g31 += tutar;
      else if (gun <= 90) y.g61 += tutar;
      else y.g90 += tutar;
      y.kalemler.push({ belge, tarih, gun, tutar });
      harita.set(cari, y);
    };
    // Tahsil edilmemiş satış faturaları (vade tarihine, yoksa fatura tarihine göre)
    for (const f of faturalar(store, SATIS_MODULLERI)) {
      if (/ödendi|tahsil|iptal/i.test(f.durum)) continue;
      ekle(f.cari, `Fatura ${f.no}`, f.vade ?? f.tarih, f.kalan);
    }
    // Cari açılış bakiyeleri (borcu olan müşteriler)
    for (const c of extra(store, "musteri-tedarikci/cari-listesi")) {
      if (c["Bakiye Durum"] !== "Borcu Var") continue;
      ekle(c["Cari Ünvan"] ?? "—", "Açılış bakiyesi", tarihCoz(c["Bakiye Tarihi"]), sayiCoz(c["Bakiye Sayi"]));
    }
    return [...harita.values()].filter((y) => y.toplam > 0).sort((a, b) => b.toplam - a.toplam);
  }, [store]);

  const genel = liste.reduce(
    (a, y) => ({ toplam: a.toplam + y.toplam, g0: a.g0 + y.g0, g31: a.g31 + y.g31, g61: a.g61 + y.g61, g90: a.g90 + y.g90 }),
    { toplam: 0, g0: 0, g31: 0, g61: 0, g90: 0 },
  );

  return (
    <div className="flex flex-col gap-4">
      {liste.length === 0 ? (
        <Bos metin="Tahsil edilmemiş satış faturası ya da borçlu cari açılış bakiyesi yok." />
      ) : null}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <StatTile label="Toplam Alacak" value={tl(genel.toplam)} tone="primary" />
        <StatTile label="Borçlu Cari Sayısı" value={String(liste.length)} />
        <StatTile label="0-30 Gün" value={tl(genel.g0)} tone="success" />
        <StatTile label="31-60 Gün" value={tl(genel.g31)} />
        <StatTile label="61-90 Gün" value={tl(genel.g61)} />
        <StatTile label="90+ Gün" value={tl(genel.g90)} tone="destructive" />
      </div>
      <YatayKaydirma className="rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              {["Cari", "Toplam", "0-30 Gün", "31-60 Gün", "61-90 Gün", "90+ Gün", ""].map((b) => (
                <th key={b} className="whitespace-nowrap px-4 py-2.5">
                  {b}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {liste.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-text">
                  Kayıt bulunamadı.
                </td>
              </tr>
            ) : (
              liste.map((y) => (
                <Fragment key={y.cari}>
                  <tr className="border-t border-border">
                    <td className="px-4 py-2.5 font-medium text-foreground">{y.cari}</td>
                    <td className="px-4 py-2.5 font-semibold">{tl(y.toplam)}</td>
                    <td className="px-4 py-2.5">{tl(y.g0)}</td>
                    <td className="px-4 py-2.5">{tl(y.g31)}</td>
                    <td className="px-4 py-2.5">{tl(y.g61)}</td>
                    <td className="px-4 py-2.5 text-destructive-text">{tl(y.g90)}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setAcik(acik === y.cari ? null : y.cari)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg"
                        aria-label="Ayrıntı"
                      >
                        {acik === y.cari ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      </button>
                    </td>
                  </tr>
                  {acik === y.cari
                    ? y.kalemler.map((k, i) => (
                        <tr key={i} className="bg-muted-bg/40 text-xs text-muted-text">
                          <td className="px-8 py-1.5">{k.belge}</td>
                          <td className="px-4 py-1.5">{tl(k.tutar)}</td>
                          <td className="px-4 py-1.5" colSpan={5}>
                            {trTarih(k.tarih)} · {k.gun} gün
                          </td>
                        </tr>
                      ))
                    : null}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </YatayKaydirma>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Proje Raporu                                                         */
/* ------------------------------------------------------------------ */

export function ProjeRaporuGercek() {
  const store = useMukellefStore();
  const projeler = extra(store, "tanimlar/proje-tanimlari")
    .map((p) => p.Başlık || p["Proje Adı"] || "")
    .filter(Boolean);
  const [proje, setProje] = useState("");

  const uygun = (p: string) => !proje || p === proje;
  const satis = faturalar(store, SATIS_MODULLERI).filter((f) => uygun(f.proje));
  const alis = faturalar(store, ALIS_MODULLERI).filter((f) => uygun(f.proje));
  const giderler = extra(store, "giderler/gider-listesi");
  const teklifler = extra(store, "teklif/teklif-listesi");
  const paneller = [
    {
      baslik: "Satış Faturaları",
      kolonlar: ["Fatura No", "Müşteri", "Tutar"],
      satirlar: satis.map((f) => ({ "Fatura No": f.no, Müşteri: f.cari, Tutar: tl(f.toplam) })),
      toplam: tl(satis.reduce((t, f) => t + f.toplam, 0)),
    },
    {
      baslik: "Alış Faturaları",
      kolonlar: ["Fatura No", "Tedarikçi", "Tutar"],
      satirlar: alis.map((f) => ({ "Fatura No": f.no, Tedarikçi: f.cari, Tutar: tl(f.toplam) })),
      toplam: tl(alis.reduce((t, f) => t + f.toplam, 0)),
    },
    ...(proje
      ? []
      : [
          {
            baslik: "Giderler",
            kolonlar: ["Tarih", "Cari", "Tutar"],
            satirlar: giderler.map((g) => ({ Tarih: g.Tarih, Cari: g.Cari, Tutar: g.Tutar })),
            toplam: tl(giderler.reduce((t, g) => t + sayiCoz(g.Tutar), 0)),
          },
          {
            baslik: "Teklifler",
            kolonlar: ["Teklif No", "Müşteri", "Tutar"],
            satirlar: teklifler.map((t) => ({ "Teklif No": t["Teklif No"], Müşteri: t["Cari Hesap"], Tutar: t.Tutar })),
            toplam: `${teklifler.length} adet`,
          },
        ]),
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm">
          <span className="font-medium text-foreground">Proje</span>
          <select
            value={proje}
            onChange={(e) => setProje(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm outline-none focus:border-primary"
          >
            <option value="">Tüm kayıtlar</option>
            {projeler.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <span className="text-xs text-muted-text">
          Proje seçildiğinde, faturalarda &quot;Proje Kodu&quot; alanı bu projeyle eşleşen kayıtlar listelenir.
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {paneller.map((p) => (
          <div key={p.baslik} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground">{p.baslik}</h3>
              <span className="text-xs font-semibold text-muted-text">{p.toplam}</span>
            </div>
            <div className="max-h-48 overflow-y-auto rounded-lg border border-border">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-muted-bg">
                  <tr className="text-left font-semibold text-muted-text">
                    {p.kolonlar.map((k) => (
                      <th key={k} className="whitespace-nowrap px-2.5 py-1.5">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {p.satirlar.length === 0 ? (
                    <tr>
                      <td colSpan={p.kolonlar.length} className="px-2.5 py-4 text-center text-muted-text">
                        Kayıt yok
                      </td>
                    </tr>
                  ) : (
                    p.satirlar.map((s, i) => (
                      <tr key={i} className="border-t border-border">
                        {p.kolonlar.map((k) => (
                          <td key={k} className="whitespace-nowrap px-2.5 py-1.5">
                            {(s as Record<string, string | undefined>)[k] ?? "—"}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
