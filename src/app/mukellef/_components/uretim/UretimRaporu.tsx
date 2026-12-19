"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";
import { StatTile } from "@/components/ui/Charts";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";
import { cn } from "@/lib/utils";
import { bagliGiderToplami, emirOku, gerceklesenMaliyet, planiOlcekle, sayiBicim, tl } from "@/lib/uretim";
import { inputClass, secondaryButtonClass } from "../tanimlar/shared";
import { BosDurum, useUretimVerisi, yuzde } from "./ortak";

const yilBasi = () => `${new Date().getFullYear()}-01-01`;
const bugun = () => new Date().toISOString().slice(0, 10);

function csvIndir(ad: string, satirlar: (string | number)[][]) {
  const metin = satirlar.map((r) => r.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(";")).join("\n");
  const blob = new Blob([`\uFEFF${metin}`], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = ad;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function UretimRaporu() {
  const { emirSatirlari, baglam, giderler } = useUretimVerisi();
  const [bas, setBas] = useState(yilBasi);
  const [bit, setBit] = useState(bugun);

  const emirler = useMemo(() => emirSatirlari.map(emirOku), [emirSatirlari]);
  const tamamlanan = useMemo(
    () =>
      emirler
        .filter((e) => e.durum === "Tamamlandı" && (e.bitis || "") >= bas && (e.bitis || "") <= bit)
        .map((e) => ({ e, std: planiOlcekle(e), gercek: gerceklesenMaliyet(e, baglam.merkezler, bagliGiderToplami(giderler, e.no)) })),
    [emirler, bas, bit, baglam.merkezler, giderler],
  );

  const urunler = useMemo(() => {
    const m = new Map<string, { ad: string; birim: string; emir: number; uretilen: number; hurda: number; std: number; gercek: number }>();
    for (const { e, std, gercek } of tamamlanan) {
      const k = e.mamulRowId ?? e.mamulAd;
      const o = m.get(k) ?? { ad: e.mamulAd, birim: e.birim, emir: 0, uretilen: 0, hurda: 0, std: 0, gercek: 0 };
      o.emir += 1;
      o.uretilen += e.uretilen;
      o.hurda += e.hurda;
      o.std += std.toplam;
      o.gercek += gercek.toplam;
      m.set(k, o);
    }
    return Array.from(m.values()).sort((a, b) => b.gercek - a.gercek);
  }, [tamamlanan]);

  const malzemeSapmasi = useMemo(() => {
    const m = new Map<string, { ad: string; birim: string; plan: number; gercek: number; fark: number }>();
    for (const { e } of tamamlanan) {
      const kat = e.planMiktar > 0 ? e.uretilen / e.planMiktar : 0;
      for (const t of e.tuketim) {
        const k = t.stokRowId ?? t.ad.toLocaleLowerCase("tr-TR");
        const o = m.get(k) ?? { ad: t.ad, birim: t.birim, plan: 0, gercek: 0, fark: 0 };
        const plan = t.plan * kat;
        o.plan += plan;
        o.gercek += t.gercek;
        o.fark += (t.gercek - plan) * t.birimFiyat;
        m.set(k, o);
      }
    }
    return Array.from(m.values())
      .filter((x) => Math.abs(x.fark) > 0.005)
      .sort((a, b) => Math.abs(b.fark) - Math.abs(a.fark));
  }, [tamamlanan]);

  const doluluk = useMemo(() => {
    const ay = Math.max(1, (new Date(bit).getTime() - new Date(bas).getTime()) / (30.44 * 86400000));
    return baglam.merkezler
      .filter((mz) => mz.aktif)
      .map((mz) => {
        let gercek = 0;
        let plan = 0;
        for (const e of emirler) {
          const tarih = e.durum === "Tamamlandı" ? e.bitis : e.bitis || e.baslangic;
          if (!tarih || tarih < bas || tarih > bit || e.durum === "İptal") continue;
          for (const s of e.sureler) {
            if (s.isMerkeziId !== mz.rowId) continue;
            if (e.durum === "Tamamlandı") gercek += s.gercekSaat;
            else plan += s.planSaat;
          }
        }
        const kapasite = mz.aylikKapasite * ay;
        return { ad: mz.ad, gercek, plan, kapasite, oran: kapasite > 0 ? ((gercek + plan) / kapasite) * 100 : null };
      })
      .filter((x) => x.gercek || x.plan || x.kapasite);
  }, [baglam.merkezler, emirler, bas, bit]);

  const topStd = tamamlanan.reduce((t, x) => t + x.std.toplam, 0);
  const topGercek = tamamlanan.reduce((t, x) => t + x.gercek.toplam, 0);
  const topUretilen = tamamlanan.reduce((t, x) => t + x.e.uretilen, 0);
  const topHurda = tamamlanan.reduce((t, x) => t + x.e.hurda, 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-foreground/70">Başlangıç</span>
          <input type="date" className={inputClass} value={bas} onChange={(e) => setBas(e.target.value)} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-foreground/70">Bitiş</span>
          <input type="date" className={inputClass} value={bit} onChange={(e) => setBit(e.target.value)} />
        </label>
        {urunler.length ? (
          <button
            type="button"
            className={cn(secondaryButtonClass, "ml-auto")}
            onClick={() =>
              csvIndir(`uretim-raporu-${bas}-${bit}.csv`, [
                ["Mamul", "Emir", "Üretilen", "Birim", "Hurda", "Standart maliyet", "Gerçekleşen maliyet", "Sapma %", "Gerçek birim maliyet"],
                ...urunler.map((u) => [
                  u.ad,
                  u.emir,
                  sayiBicim(u.uretilen),
                  u.birim,
                  sayiBicim(u.hurda),
                  u.std.toFixed(2).replace(".", ","),
                  u.gercek.toFixed(2).replace(".", ","),
                  u.std > 0 ? (((u.gercek - u.std) / u.std) * 100).toFixed(1).replace(".", ",") : "",
                  u.uretilen > 0 ? (u.gercek / u.uretilen).toFixed(2).replace(".", ",") : "",
                ]),
              ])
            }
          >
            <Download size={13} /> CSV
          </button>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Tamamlanan iş emri" value={String(tamamlanan.length)} sub={`${sayiBicim(topUretilen)} birim üretildi`} />
        <StatTile label="Gerçekleşen maliyet" value={tl(topGercek)} sub={`Standart ${tl(topStd)}`} tone="primary" />
        <StatTile
          label="Maliyet sapması"
          value={topStd > 0 ? `${topGercek >= topStd ? "+" : ""}${yuzde(((topGercek - topStd) / topStd) * 100)}` : "—"}
          sub={tl(topGercek - topStd)}
          tone={topGercek > topStd ? "destructive" : "success"}
        />
        <StatTile label="Hurda oranı" value={topUretilen + topHurda > 0 ? yuzde((topHurda / (topUretilen + topHurda)) * 100) : "—"} sub={`${sayiBicim(topHurda)} birim hurda`} />
      </div>

      {tamamlanan.length === 0 ? (
        <BosDurum baslik="Bu aralıkta tamamlanan iş emri yok" aciklama="İş emirlerini “Tamamlandı” olarak kaydettiğinizde planlanan ve gerçekleşen maliyet, fire ve verimlilik burada raporlanır." />
      ) : (
        <>
          <Bolum baslik="Ürün bazında maliyet">
            <YatayKaydirma className="rounded-xl border border-border bg-card">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                    <th className="whitespace-nowrap px-4 py-2.5">Mamul</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">Emir</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">Üretilen</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">Hurda</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">Standart</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">Gerçekleşen</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">Sapma</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right">Gerçek birim</th>
                  </tr>
                </thead>
                <tbody>
                  {urunler.map((u) => {
                    const sapma = u.std > 0 ? ((u.gercek - u.std) / u.std) * 100 : null;
                    return (
                      <tr key={u.ad} className="border-t border-border">
                        <td className="whitespace-nowrap px-4 py-2.5 font-medium"><span className="block max-w-[260px] truncate" title={u.ad}>{u.ad}</span></td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{u.emir}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{sayiBicim(u.uretilen)} {u.birim}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{u.hurda ? `${sayiBicim(u.hurda)} (${yuzde((u.hurda / (u.uretilen + u.hurda)) * 100)})` : "—"}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{tl(u.std)}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{tl(u.gercek)}</td>
                        <td className={cn("whitespace-nowrap px-4 py-2.5 text-right text-xs font-semibold", sapma != null && sapma > 2 ? "text-destructive-text" : sapma != null && sapma < -2 ? "text-success-text" : "text-foreground/70")}>
                          {sapma == null ? "—" : `${sapma > 0 ? "+" : ""}${yuzde(sapma)}`}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums">{u.uretilen > 0 ? tl(u.gercek / u.uretilen) : "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </YatayKaydirma>
          </Bolum>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <Bolum baslik="Malzeme kullanım sapması" aciklama="Reçeteye göre olması gerekenden fazla (+) veya az (−) tüketilen malzemeler.">
              {malzemeSapmasi.length === 0 ? (
                <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-xs text-muted-text">Tüketimler reçeteyle birebir uyumlu.</p>
              ) : (
                <YatayKaydirma className="rounded-xl border border-border bg-card">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                        <th className="whitespace-nowrap px-4 py-2">Malzeme</th>
                        <th className="whitespace-nowrap px-4 py-2 text-right">Olması gereken</th>
                        <th className="whitespace-nowrap px-4 py-2 text-right">Gerçek</th>
                        <th className="whitespace-nowrap px-4 py-2 text-right">Etki</th>
                      </tr>
                    </thead>
                    <tbody>
                      {malzemeSapmasi.slice(0, 12).map((x) => (
                        <tr key={x.ad} className="border-t border-border">
                          <td className="whitespace-nowrap px-4 py-2"><span className="block max-w-[200px] truncate" title={x.ad}>{x.ad}</span></td>
                          <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums">{sayiBicim(x.plan)} {x.birim}</td>
                          <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums">{sayiBicim(x.gercek)} {x.birim}</td>
                          <td className={cn("whitespace-nowrap px-4 py-2 text-right font-semibold tabular-nums", x.fark > 0 ? "text-destructive-text" : "text-success-text")}>
                            {x.fark > 0 ? "+" : ""}
                            {tl(x.fark)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </YatayKaydirma>
              )}
            </Bolum>

            <Bolum baslik="İş merkezi doluluğu" aciklama="Tamamlanan (gerçek) + açık emirlerin (plan) saatleri, aylık kapasiteye oranlanır.">
              {doluluk.length === 0 ? (
                <p className="rounded-xl border border-border bg-card px-4 py-6 text-center text-xs text-muted-text">Bu aralıkta iş merkezi kullanımı yok.</p>
              ) : (
                <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
                  {doluluk.map((d) => (
                    <div key={d.ad} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium" title={d.ad}>{d.ad}</span>
                        <span className="shrink-0 text-muted-text">
                          {sayiBicim(d.gercek, 1)} + {sayiBicim(d.plan, 1)} plan / {d.kapasite ? `${sayiBicim(d.kapasite, 0)} saat` : "kapasite girilmemiş"}
                          {d.oran != null ? <b className={cn("ml-1", d.oran > 100 ? "text-destructive-text" : "text-foreground")}>{yuzde(d.oran, 0)}</b> : null}
                        </span>
                      </div>
                      <div className="flex h-2 overflow-hidden rounded-full bg-muted-bg">
                        {d.kapasite > 0 ? (
                          <>
                            <div className="h-full bg-primary" style={{ width: `${Math.min(100, (d.gercek / d.kapasite) * 100)}%` }} />
                            <div className="h-full bg-primary/35" style={{ width: `${Math.min(100 - Math.min(100, (d.gercek / d.kapasite) * 100), (d.plan / d.kapasite) * 100)}%` }} />
                          </>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Bolum>
          </div>
        </>
      )}
    </div>
  );
}

function Bolum({ baslik, aciklama, children }: { baslik: string; aciklama?: string; children: React.ReactNode }) {
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-col">
        <span className="text-sm font-semibold text-foreground">{baslik}</span>
        {aciklama ? <span className="text-xs text-muted-text">{aciklama}</span> : null}
      </div>
      {children}
    </section>
  );
}
