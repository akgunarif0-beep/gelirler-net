"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Download, Package, Pencil, Plus, Search, Trash2, Wrench } from "lucide-react";
import { Card, PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { StatTile } from "@/components/ui/Charts";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import { karHesapla, karttanOku, type UrunTuru } from "@/lib/urun-karti";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "./stok/StokKartiEkle";
import { UrunKartiModal } from "./stok/UrunKartiFormu";
import { DepoHareketleri } from "./stok/DepoHareketleri";
import { Kategoriler } from "./stok/Kategoriler";
import { Depolar } from "./stok/Depolar";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const TABS = [
  { slug: "urunler", label: "Ürünler" },
  { slug: "hizmetler", label: "Hizmetler" },
  { slug: "urun-hareketleri", label: "Ürün Hareketleri" },
  { slug: "kategoriler", label: "Kategoriler" },
];

const tl = (n: number) => `₺${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function UrunListesi({ tur }: { tur: UrunTuru }) {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedStokRows(), []);
  const satirlar = store?.getExtraRows(STOK_LISTESI_STORE_KEY, seed) ?? seed;
  const [q, setQ] = useState("");
  const [modal, setModal] = useState<{ row: Record<string, string> | null } | null>(null);
  const [silinecek, setSilinecek] = useState<string | null>(null);

  const kartlar = useMemo(
    () => satirlar.map((r) => ({ r, k: karttanOku(r) })).filter(({ k }) => k.tur === tur),
    [satirlar, tur],
  );
  const filtreli = useMemo(() => {
    const s = q.trim().toLocaleLowerCase("tr-TR");
    if (!s) return kartlar;
    return kartlar.filter(({ k }) => [k.ad, k.kod, k.barkod, k.kategori].some((v) => v.toLocaleLowerCase("tr-TR").includes(s)));
  }, [kartlar, q]);

  const stoklu = kartlar.filter(({ k }) => k.stokTakibi);
  const kritik = stoklu.filter(({ k }) => k.kritikStok > 0 && k.stokMiktari <= k.kritikStok);
  const stokDegeri = stoklu.reduce((t, { k }) => t + Math.max(0, k.stokMiktari) * karHesapla(k).toplamMaliyet, 0);
  const marjlar = kartlar.map(({ k }) => karHesapla(k).karMarji).filter((m): m is number => m !== null);
  const ortMarj = marjlar.length ? marjlar.reduce((a, b) => a + b, 0) / marjlar.length : null;
  const urun = tur === "Ürün";

  const disaAktar = () => {
    downloadCsv(
      urun ? "urunler.csv" : "hizmetler.csv",
      filtreli.map(({ k }) => {
        const h = karHesapla(k);
        return {
          Kod: k.kod,
          Ad: k.ad,
          Kategori: k.kategori,
          Birim: k.birim,
          "Alış (KDV hariç)": h.alisHaric.toFixed(2),
          "Alış KDV": `%${k.alisKdv}`,
          "Toplam Maliyet": h.toplamMaliyet.toFixed(2),
          "Satış (KDV hariç)": h.satisHaric.toFixed(2),
          "Satış KDV": `%${k.satisKdv}`,
          "Satış (KDV dahil)": h.satisDahil.toFixed(2),
          "Kâr Marjı %": h.karMarji === null ? "" : h.karMarji.toFixed(1),
          Stok: k.stokTakibi ? String(k.stokMiktari) : "",
          Durum: k.aktif ? "Aktif" : "Pasif",
        };
      }),
      ["Kod", "Ad", "Kategori", "Birim", "Alış (KDV hariç)", "Alış KDV", "Toplam Maliyet", "Satış (KDV hariç)", "Satış KDV", "Satış (KDV dahil)", "Kâr Marjı %", "Stok", "Durum"].map(
        (k) => ({ key: k, label: k }),
      ),
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <div className={`grid grid-cols-2 gap-3 ${urun ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        <StatTile label={urun ? "Ürün sayısı" : "Hizmet sayısı"} value={String(kartlar.length)} />
        <StatTile label="Ortalama kâr marjı" value={ortMarj === null ? "—" : `%${ortMarj.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`} tone="success" />
        {urun ? (
          <>
            <StatTile label="Stok değeri (maliyet)" value={tl(stokDegeri)} tone="primary" sub="KDV hariç" />
            <StatTile label="Kritik stokta" value={`${kritik.length} ürün`} tone={kritik.length ? "destructive" : "muted"} />
          </>
        ) : (
          <StatTile label="Aktif" value={String(kartlar.filter(({ k }) => k.aktif).length)} />
        )}
      </div>

      <Card className="flex flex-col gap-3 p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4 sm:px-5">
          <div className="relative min-w-[220px] flex-1 sm:max-w-sm">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Ad, kod, barkod veya kategori ara"
              className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={disaAktar}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
            >
              <Download size={13} />
              <span className="hidden sm:inline">Excel&apos;e Aktar</span>
            </button>
            <button
              type="button"
              onClick={() => setModal({ row: null })}
              className="flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-white hover:bg-[#1B3696]"
            >
              <Plus size={14} />
              Yeni {tur}
            </button>
          </div>
        </div>

        <YatayKaydirma>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="px-4 py-2.5">Kod</th>
                <th className="px-4 py-2.5">{tur} Adı</th>
                <th className="px-4 py-2.5">Kategori</th>
                <th className="px-4 py-2.5 text-right">Maliyet</th>
                <th className="px-4 py-2.5 text-right">Satış (KDV hariç)</th>
                <th className="px-4 py-2.5 text-right">Kâr Marjı</th>
                {urun ? <th className="px-4 py-2.5 text-right">Stok</th> : null}
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {filtreli.length === 0 ? (
                <tr>
                  <td colSpan={urun ? 8 : 7} className="px-4 py-12 text-center text-sm text-muted-text">
                    <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-muted-bg">
                      {urun ? <Package size={18} /> : <Wrench size={18} />}
                    </span>
                    {q ? "Aramayla eşleşen kayıt yok." : `Henüz ${tur.toLocaleLowerCase("tr-TR")} kartı yok. "Yeni ${tur}" ile ekleyin.`}
                  </td>
                </tr>
              ) : (
                filtreli.map(({ r, k }) => {
                  const h = karHesapla(k);
                  const kritikMi = k.stokTakibi && k.kritikStok > 0 && k.stokMiktari <= k.kritikStok;
                  return (
                    <tr key={r.__rowId} className="border-t border-border hover:bg-muted-bg/40">
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-xs text-muted-text">{k.kod}</td>
                      <td className="px-4 py-2.5">
                        <button type="button" onClick={() => setModal({ row: r })} className="text-left font-medium text-foreground hover:text-primary">
                          {k.ad}
                        </button>
                        <span className="block text-[11px] text-muted-text">
                          {k.birim}
                          {k.aktif ? "" : " · Pasif"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-muted-text">{k.kategori || "—"}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{tl(h.toplamMaliyet)}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                        {tl(h.satisHaric)}
                        <span className="block text-[11px] text-muted-text">KDV %{k.satisKdv} · {tl(h.satisDahil)}</span>
                      </td>
                      <td className={`whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums ${h.netKar < 0 ? "text-destructive-text" : "text-success"}`}>
                        {h.karMarji === null ? "—" : `%${h.karMarji.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`}
                      </td>
                      {urun ? (
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                          {k.stokTakibi ? (
                            <span className={`inline-flex items-center gap-1 font-semibold ${kritikMi ? "text-destructive-text" : "text-foreground"}`}>
                              {kritikMi ? <AlertTriangle size={12} /> : null}
                              {k.stokMiktari.toLocaleString("tr-TR")}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-text">Takipsiz</span>
                          )}
                        </td>
                      ) : null}
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1">
                          <button type="button" onClick={() => setModal({ row: r })} aria-label="Düzenle" className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary">
                            <Pencil size={14} />
                          </button>
                          {silinecek === r.__rowId ? (
                            <button
                              type="button"
                              onClick={() => {
                                store?.deleteExtraRow(STOK_LISTESI_STORE_KEY, r.__rowId, seed);
                                setSilinecek(null);
                              }}
                              className="rounded-lg bg-destructive px-2 text-[11px] font-semibold text-white"
                            >
                              Sil?
                            </button>
                          ) : (
                            <button type="button" onClick={() => setSilinecek(r.__rowId)} aria-label="Sil" className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text">
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </YatayKaydirma>
        <div className="h-1" />
      </Card>

      {modal ? <UrunKartiModal duzenlenen={modal.row} varsayilanTur={tur} onClose={() => setModal(null)} /> : null}
    </div>
  );
}

const ALT_BASLIKLAR: Record<string, string> = {
  urunler: "Stoklu mallarınız: maliyet, satış fiyatı, kâr marjı ve stok durumu.",
  hizmetler: "Stok tutulmayan hizmetleriniz: maliyet, satış fiyatı ve kâr marjı.",
  "urun-hareketleri": "Stok giriş, çıkış, transfer ve sayım hareketleri (faturalardan gelenler dahil).",
  kategoriler: "Ürün ve hizmetleri sınıflandırmak için kategori ağacı.",
};

export function UrunHizmetSection({ activeSlug = "urunler" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Ürün / Hizmet" subtitle={ALT_BASLIKLAR[activeSlug] ?? ALT_BASLIKLAR.urunler} />
      <SubNavTabs basePath="/mukellef/urun-hizmet" items={TABS} />
      {activeSlug === "hizmetler" ? (
        <UrunListesi key="hizmet" tur="Hizmet" />
      ) : activeSlug === "urun-hareketleri" ? (
        <DepoHareketleri />
      ) : activeSlug === "kategoriler" ? (
        <Kategoriler />
      ) : (
        <UrunListesi key="urun" tur="Ürün" />
      )}
    </div>
  );
}

export function DepoSection({ activeSlug = "depolar" }: { activeSlug?: string }) {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading
        title="Depo"
        subtitle={activeSlug === "depo-hareketleri" ? "Stok giriş, çıkış, transfer ve sayım düzeltmeleri." : "Stoklarınızın tutulduğu depo / şube tanımları."}
      />
      <SubNavTabs
        basePath="/mukellef/depo"
        items={[
          { slug: "depolar", label: "Depolar" },
          { slug: "depo-hareketleri", label: "Depo Hareketleri" },
        ]}
      />
      {activeSlug === "depo-hareketleri" ? <DepoHareketleri /> : <Depolar />}
    </div>
  );
}
