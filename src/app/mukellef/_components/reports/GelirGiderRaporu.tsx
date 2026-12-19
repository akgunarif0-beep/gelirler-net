"use client";

/**
 * Gelir-Gider Raporu: satış/alış faturaları, gider kayıtları ve banka
 * borçlarından dönemsel kâr/zarar ve nakit dengesi. Tutarlar KDV hariçtir
 * (KDV gelir veya gider değildir; KDV Raporu'nda izlenir). Fatura ve gider
 * tarihleri esas alınır (tahakkuk); tahsilat/ödeme tarihleri değil.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, Info } from "lucide-react";
import { StatTile } from "@/components/ui/Charts";
import { useMukellefStore } from "@/lib/mukellef-store";
import { cn } from "@/lib/utils";
import {
  GELIR_GIDER_KATEGORI_KEY,
  KATEGORISIZ,
  KREDI_FAIZI_KATEGORISI,
  buildSeedGelirGiderKategorileri,
  kokKategori,
} from "@/lib/gelir-gider-kategori";
import { BANKA_BORCLARI_STORE_KEY, borcuOku, isoCoz } from "@/lib/banka-borc";
import { KATEGORILI_FATURA_MODULLERI } from "../stok/Kategoriler";
import { GIDER_LISTESI_STORE_KEY, SEED_GIDERLER } from "../gider/GiderEkle";
import { faturaOku, sayiCoz, tarihCoz } from "./GercekRaporlar";
import { ReportTable } from "./reportUtils";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const GELIR_RENK = "#2563EB";
const GIDER_RENK = "#D97706";
const AYLAR = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
const AYLAR_UZUN = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

const tl = (n: number) => `₺${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const tlKisa = (n: number) =>
  Math.abs(n) >= 1_000_000
    ? `₺${(n / 1_000_000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} Mn`
    : Math.abs(n) >= 1000
      ? `₺${(n / 1000).toLocaleString("tr-TR", { maximumFractionDigits: 1 })} B`
      : `₺${Math.round(n).toLocaleString("tr-TR")}`;
const yuzde = (n: number) => `%${n.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`;

interface Kalem {
  tarih: Date;
  tur: "Gelir" | "Gider";
  kategori: string;
  kaynak: string;
  aciklama: string;
  /** KDV hariç; iadeler negatif */
  tutar: number;
}

interface KrediKalemi {
  tarih: Date;
  banka: string;
  taksit: number;
  faiz: number;
  anapara: number;
}

const BOS: Record<string, string>[] = [];

function kalemleriTopla(store: ReturnType<typeof useMukellefStore>) {
  const kalemler: Kalem[] = [];
  const krediler: KrediKalemi[] = [];
  if (!store) return { kalemler, krediler, kalanBorc: 0 };

  const faturaEkle = (modul: string, tur: "Gelir" | "Gider", isaret: 1 | -1, kaynak: string) => {
    for (const r of store.getDocumentRows(modul)) {
      const f = faturaOku(r);
      if (!f.tarih) continue;
      kalemler.push({
        tarih: f.tarih,
        tur,
        kategori: r.__kategori || KATEGORISIZ,
        kaynak,
        aciklama: `${f.no} · ${f.cari}`,
        tutar: isaret * f.matrah,
      });
    }
  };
  faturaEkle(KATEGORILI_FATURA_MODULLERI.Gelir[0], "Gelir", 1, "Satış Faturası");
  faturaEkle(KATEGORILI_FATURA_MODULLERI.Gelir[1], "Gelir", -1, "Satış İadesi");
  faturaEkle(KATEGORILI_FATURA_MODULLERI.Gider[0], "Gider", 1, "Alış Faturası");
  faturaEkle(KATEGORILI_FATURA_MODULLERI.Gider[1], "Gider", -1, "Alış İadesi");

  for (const r of store.getExtraRows(GIDER_LISTESI_STORE_KEY, SEED_GIDERLER)) {
    const tarih = tarihCoz(r.__tarih) ?? tarihCoz(r.Tarih);
    if (!tarih) continue;
    const kdv = r["KDV Tutarı"] && r["KDV Tutarı"] !== "—" ? sayiCoz(r["KDV Tutarı"]) : 0;
    kalemler.push({
      tarih,
      tur: "Gider",
      kategori: r.Kategori && r.Kategori !== "—" ? r.Kategori : KATEGORISIZ,
      kaynak: "Gider",
      aciklama: `${r.Cari && r.Cari !== "—" ? `${r.Cari} · ` : ""}${r.Açıklama ?? ""}`,
      tutar: sayiCoz(r.Tutar) - kdv,
    });
  }

  let kalanBorc = 0;
  for (const r of store.getExtraRows(BANKA_BORCLARI_STORE_KEY, BOS)) {
    const b = borcuOku(r);
    for (const t of b.plan) {
      if (!t.odendi) kalanBorc += t.tutar;
      const tarih = isoCoz(t.vade);
      krediler.push({ tarih, banka: b.banka, taksit: t.tutar, faiz: t.faiz + t.vergi, anapara: t.anapara });
      if (t.faiz + t.vergi > 0) {
        kalemler.push({
          tarih,
          tur: "Gider",
          kategori: KREDI_FAIZI_KATEGORISI,
          kaynak: "Banka Borcu",
          aciklama: `${b.banka} ${t.no}. taksit faizi`,
          tutar: t.faiz + t.vergi,
        });
      }
    }
  }
  return { kalemler, krediler, kalanBorc };
}

function KategoriKarti({
  baslik,
  renk,
  gruplar,
  toplam,
}: {
  baslik: string;
  renk: string;
  gruplar: { kok: string; tutar: number; alt: { ad: string; tutar: number }[] }[];
  toplam: number;
}) {
  const [acik, setAcik] = useState<Set<string>>(() => new Set());
  const max = Math.max(...gruplar.map((g) => Math.abs(g.tutar)), 1);
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: renk }} />
          {baslik}
        </h3>
        <span className="text-sm font-bold tabular-nums text-foreground">{tl(toplam)}</span>
      </div>
      {gruplar.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-text">Bu dönemde kayıt yok.</p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {gruplar.map((g) => {
            const altVar = g.alt.length > 1 || (g.alt.length === 1 && g.alt[0].ad !== g.kok);
            const aciklik = acik.has(g.kok);
            return (
              <div key={g.kok} className="flex flex-col gap-1">
                <button
                  type="button"
                  disabled={!altVar}
                  onClick={() =>
                    setAcik((p) => {
                      const n = new Set(p);
                      if (n.has(g.kok)) n.delete(g.kok);
                      else n.add(g.kok);
                      return n;
                    })
                  }
                  className="flex items-center justify-between gap-2 text-left text-xs"
                >
                  <span className="flex min-w-0 items-center gap-1 font-medium text-foreground">
                    {altVar ? (aciklik ? <ChevronDown size={13} /> : <ChevronRight size={13} />) : <span className="w-[13px]" />}
                    <span className="truncate">{g.kok}</span>
                  </span>
                  <span className="shrink-0 tabular-nums text-foreground">
                    {tl(g.tutar)} <span className="text-muted-text">· {yuzde(toplam ? (g.tutar / toplam) * 100 : 0)}</span>
                  </span>
                </button>
                <div className="ml-[17px] h-2 overflow-hidden rounded-full bg-muted-bg">
                  <div className="h-full rounded-full" style={{ width: `${Math.max((Math.abs(g.tutar) / max) * 100, 2)}%`, background: renk }} />
                </div>
                {aciklik ? (
                  <div className="ml-[17px] mt-1 flex flex-col gap-1 border-l border-border pl-3">
                    {g.alt.map((a) => (
                      <div key={a.ad} className="flex justify-between gap-2 text-[11px] text-muted-text">
                        <span className="truncate">{a.ad}</span>
                        <span className="shrink-0 tabular-nums">{tl(a.tutar)}</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Aylık gelir (mavi) ve gider (turuncu) yan yana sütunlar; tek eksen, üzerine gelince tooltip. */
function AylikGrafik({ aylar }: { aylar: { ay: number; gelir: number; gider: number; net: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...aylar.flatMap((a) => [a.gelir, a.gider]), 1);
  const h = hover !== null ? aylar[hover] : null;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-foreground">Aylık Gelir ve Gider</h3>
        <div className="flex items-center gap-4 text-[11px] text-muted-text">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: GELIR_RENK }} />
            Gelir
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: GIDER_RENK }} />
            Gider
          </span>
        </div>
      </div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-border" />
        <span className="pointer-events-none absolute -top-2 right-0 bg-card pl-1 text-[10px] text-muted-text">{tlKisa(max)}</span>
        <div className="flex h-40 items-end gap-1 border-b border-border pt-3 sm:gap-2">
          {aylar.map((a, i) => (
            <div
              key={a.ay}
              className={cn("flex h-full flex-1 cursor-default items-end justify-center gap-[2px] rounded-t-md", hover === i && "bg-muted-bg/70")}
              onMouseEnter={() => setHover(i)}
              onMouseLeave={() => setHover(null)}
              onClick={() => setHover(i)}
            >
              <div className="w-[38%] max-w-4 rounded-t" style={{ height: `${(a.gelir / max) * 100}%`, background: GELIR_RENK }} />
              <div className="w-[38%] max-w-4 rounded-t" style={{ height: `${(a.gider / max) * 100}%`, background: GIDER_RENK }} />
            </div>
          ))}
        </div>
        {h ? (
          <div
            className="pointer-events-none absolute top-2 z-10 w-44 rounded-lg border border-border bg-card p-2.5 text-[11px] shadow-lg"
            style={{ left: `clamp(0px, calc(${((hover! + 0.5) / aylar.length) * 100}% - 88px), calc(100% - 176px))` }}
          >
            <p className="mb-1 font-semibold text-foreground">{AYLAR_UZUN[h.ay]}</p>
            <p className="flex justify-between text-muted-text">
              <span>Gelir</span>
              <span className="tabular-nums text-foreground">{tl(h.gelir)}</span>
            </p>
            <p className="flex justify-between text-muted-text">
              <span>Gider</span>
              <span className="tabular-nums text-foreground">{tl(h.gider)}</span>
            </p>
            <p className="mt-1 flex justify-between border-t border-border pt-1 font-semibold">
              <span>Net</span>
              <span className={cn("tabular-nums", h.net < 0 ? "text-destructive-text" : "text-success-text")}>{tl(h.net)}</span>
            </p>
          </div>
        ) : null}
      </div>
      <div className="flex gap-1 sm:gap-2">
        {aylar.map((a) => (
          <span key={a.ay} className="flex-1 text-center text-[10px] text-muted-text">
            {AYLAR[a.ay]}
          </span>
        ))}
      </div>
    </div>
  );
}

export function GelirGiderRaporu() {
  const store = useMukellefStore();
  const { kalemler, krediler, kalanBorc } = useMemo(() => kalemleriTopla(store), [store]);
  const seed = useMemo(() => buildSeedGelirGiderKategorileri(), []);
  const katRows = store?.getExtraRows(GELIR_GIDER_KATEGORI_KEY, seed) ?? seed;

  const buYil = new Date().getFullYear();
  const yillar = useMemo(() => {
    const s = new Set<number>([buYil]);
    for (const k of kalemler) s.add(k.tarih.getFullYear());
    return [...s].sort((a, b) => b - a);
  }, [kalemler, buYil]);
  const [yil, setYil] = useState(buYil);
  const [ay, setAy] = useState<number | "tum">("tum");

  const donemde = (d: Date) => d.getFullYear() === yil && (ay === "tum" || d.getMonth() === ay);
  const secili = kalemler.filter((k) => donemde(k.tarih));
  const seciliKredi = krediler.filter((k) => donemde(k.tarih));

  const gelir = secili.filter((k) => k.tur === "Gelir").reduce((s, k) => s + k.tutar, 0);
  const gider = secili.filter((k) => k.tur === "Gider").reduce((s, k) => s + k.tutar, 0);
  const net = gelir - gider;
  const krediTaksit = seciliKredi.reduce((s, k) => s + k.taksit, 0);
  const krediAnapara = seciliKredi.reduce((s, k) => s + k.anapara, 0);
  const denge = net - krediAnapara;

  const gruplar = (tur: "Gelir" | "Gider") => {
    const harita = new Map<string, Map<string, number>>();
    for (const k of secili.filter((x) => x.tur === tur)) {
      const kok = k.kategori === KATEGORISIZ ? KATEGORISIZ : kokKategori(katRows, k.kategori, tur);
      if (!harita.has(kok)) harita.set(kok, new Map());
      const alt = harita.get(kok)!;
      alt.set(k.kategori, (alt.get(k.kategori) ?? 0) + k.tutar);
    }
    return [...harita.entries()]
      .map(([kok, alt]) => ({
        kok,
        tutar: [...alt.values()].reduce((a, b) => a + b, 0),
        alt: [...alt.entries()].map(([ad, tutar]) => ({ ad, tutar })).sort((a, b) => b.tutar - a.tutar),
      }))
      .sort((a, b) => b.tutar - a.tutar);
  };

  const aylik = AYLAR.map((_, i) => {
    const ayKalem = kalemler.filter((k) => k.tarih.getFullYear() === yil && k.tarih.getMonth() === i);
    const g = ayKalem.filter((k) => k.tur === "Gelir").reduce((s, k) => s + k.tutar, 0);
    const d = ayKalem.filter((k) => k.tur === "Gider").reduce((s, k) => s + k.tutar, 0);
    const kr = krediler.filter((k) => k.tarih.getFullYear() === yil && k.tarih.getMonth() === i);
    const anapara = kr.reduce((s, k) => s + k.anapara, 0);
    return { ay: i, gelir: Math.max(g, 0), gider: Math.max(d, 0), net: g - d, taksit: kr.reduce((s, k) => s + k.taksit, 0), anapara, denge: g - d - anapara };
  });

  const ayAdedi = ay === "tum" ? Math.max(1, aylik.filter((a) => a.gelir || a.gider || a.taksit).length) : 1;
  const borcYuku = gelir > 0 ? (krediTaksit / ayAdedi / (gelir / ayAdedi)) * 100 : null;

  const satirlar = secili
    .slice()
    .sort((a, b) => b.tarih.getTime() - a.tarih.getTime())
    .map((k) => ({
      Tarih: k.tarih.toLocaleDateString("tr-TR"),
      Tür: k.tur,
      Kategori: k.kategori,
      Kaynak: k.kaynak,
      Açıklama: k.aciklama,
      "Tutar (KDV hariç)": tl(k.tutar),
    }));

  const donemAdi = ay === "tum" ? `${yil}` : `${AYLAR_UZUN[ay]} ${yil}`;
  const kategorisizSayisi = secili.filter((k) => k.kategori === KATEGORISIZ).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <select value={yil} onChange={(e) => setYil(Number(e.target.value))} className="rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary" aria-label="Yıl">
          {yillar.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select
          value={ay}
          onChange={(e) => setAy(e.target.value === "tum" ? "tum" : Number(e.target.value))}
          className="rounded-lg border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary"
          aria-label="Ay"
        >
          <option value="tum">Tüm yıl</option>
          {AYLAR_UZUN.map((a, i) => (
            <option key={a} value={i}>
              {a}
            </option>
          ))}
        </select>
        <span className="text-xs text-muted-text">Tutarlar KDV hariçtir; fatura/gider tarihine göre hesaplanır.</span>
      </div>

      {kalemler.length === 0 ? (
        <div className="flex items-start gap-2 rounded-lg bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-medium text-primary">
          <Info size={14} className="mt-0.5 shrink-0" />
          Henüz gelir veya gider kaydı yok. Satış/alış faturaları, Gider kayıtları ve Nakit &gt; Banka Borçları girdikçe rapor dolacak.
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label={`Toplam Gelir (${donemAdi})`} value={tl(gelir)} tone="primary" />
        <StatTile label="Toplam Gider" value={tl(gider)} sub="Kredi faizleri dahil" />
        <StatTile
          label={net >= 0 ? "Net Kâr" : "Net Zarar"}
          value={tl(net)}
          tone={net >= 0 ? "success" : "destructive"}
          sub={gelir > 0 ? `Kâr marjı ${yuzde((net / gelir) * 100)}` : undefined}
        />
        <StatTile
          label="Kredi Sonrası Denge"
          value={tl(denge)}
          tone={denge >= 0 ? "success" : "destructive"}
          sub={`Net kâr − anapara taksitleri (${tl(krediAnapara)})`}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Dönem Kredi Taksitleri" value={tl(krediTaksit)} sub={`Faiz ${tl(krediTaksit - krediAnapara)} · Anapara ${tl(krediAnapara)}`} />
        <StatTile label="Kalan Banka Borcu" value={tl(kalanBorc)} tone={kalanBorc ? "destructive" : "muted"} sub="Tüm açık taksitler" />
        <StatTile
          label="Taksit / Gelir Oranı"
          value={borcYuku === null ? "—" : yuzde(borcYuku)}
          tone={borcYuku !== null && borcYuku > 35 ? "destructive" : "muted"}
          sub="Gelirin ne kadarı kredi taksitine gidiyor"
        />
      </div>

      <AylikGrafik aylar={aylik} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <KategoriKarti baslik="Gelirler (kategoriye göre)" renk={GELIR_RENK} gruplar={gruplar("Gelir")} toplam={gelir} />
        <KategoriKarti baslik="Giderler (kategoriye göre)" renk={GIDER_RENK} gruplar={gruplar("Gider")} toplam={gider} />
      </div>
      {kategorisizSayisi ? (
        <p className="flex items-start gap-1.5 text-[11px] text-muted-text">
          <Info size={13} className="mt-px shrink-0" />
          Bu dönemde {kategorisizSayisi} kayıt kategorisiz. Gider Listesi&apos;nden veya faturalarda kategori seçerek dağılımı netleştirebilirsiniz.{" "}
          <Link href="/mukellef/gider/gider-kategorileri" className="font-semibold text-primary hover:underline">
            Kategorileri yönet
          </Link>
        </p>
      ) : null}

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
        <h3 className="text-sm font-bold text-foreground">{yil} Aylık Gelir-Gider Dengesi</h3>
        <YatayKaydirma>
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-muted-bg text-left font-semibold text-muted-text">
                <th className="px-3 py-2">Ay</th>
                <th className="px-3 py-2 text-right">Gelir</th>
                <th className="px-3 py-2 text-right">Gider</th>
                <th className="px-3 py-2 text-right">Net Kâr/Zarar</th>
                <th className="px-3 py-2 text-right">Kredi Taksiti</th>
                <th className="px-3 py-2 text-right">Kredi Sonrası Denge</th>
              </tr>
            </thead>
            <tbody>
              {aylik.map((a) => (
                <tr key={a.ay} className={cn("border-t border-border", ay === a.ay && "bg-primary/5")}>
                  <td className="px-3 py-1.5 font-medium text-foreground">{AYLAR_UZUN[a.ay]}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{tl(a.gelir)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">{tl(a.gider)}</td>
                  <td className={cn("px-3 py-1.5 text-right font-semibold tabular-nums", a.net < 0 ? "text-destructive-text" : a.net > 0 ? "text-success-text" : "text-muted-text")}>{tl(a.net)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums text-muted-text">{tl(a.taksit)}</td>
                  <td className={cn("px-3 py-1.5 text-right font-semibold tabular-nums", a.denge < 0 ? "text-destructive-text" : a.denge > 0 ? "text-success-text" : "text-muted-text")}>{tl(a.denge)}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-border bg-muted-bg/60 font-bold">
                <td className="px-3 py-2">Toplam</td>
                <td className="px-3 py-2 text-right tabular-nums">{tl(aylik.reduce((s, a) => s + a.gelir, 0))}</td>
                <td className="px-3 py-2 text-right tabular-nums">{tl(aylik.reduce((s, a) => s + a.gider, 0))}</td>
                <td className="px-3 py-2 text-right tabular-nums">{tl(aylik.reduce((s, a) => s + a.net, 0))}</td>
                <td className="px-3 py-2 text-right tabular-nums">{tl(aylik.reduce((s, a) => s + a.taksit, 0))}</td>
                <td className="px-3 py-2 text-right tabular-nums">{tl(aylik.reduce((s, a) => s + a.denge, 0))}</td>
              </tr>
            </tbody>
          </table>
        </YatayKaydirma>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-bold text-foreground">Dönem Kayıtları</h3>
        <ReportTable
          columns={["Tarih", "Tür", "Kategori", "Kaynak", "Açıklama", "Tutar (KDV hariç)"].map((k) => ({ key: k, label: k }))}
          rows={satirlar}
          fileBaseName={`gelir-gider-${donemAdi.replace(" ", "-").toLocaleLowerCase("tr-TR")}`}
        />
      </div>
    </div>
  );
}
