"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, Check, RotateCcw, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { StatTile } from "@/components/ui/Charts";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";
import { cn } from "@/lib/utils";
import { STOK_LISTESI_STORE_KEY } from "../stok/StokKartiEkle";
import { SENARYO_YOK, kartBul, maliyetHesapla, receteOku, tl, type Senaryo } from "@/lib/uretim";
import { primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { BosDurum, SayiGirdi, useUretimVerisi, yuzde } from "./ortak";

const HAZIR_SENARYOLAR: { ad: string; s: Partial<Senaryo> }[] = [
  { ad: "Hammadde +%10", s: { malzeme: 10 } },
  { ad: "Kur +%15 (ithal girdi)", s: { malzeme: 15 } },
  { ad: "Asgari ücret +%30", s: { iscilik: 30 } },
  { ad: "Elektrik/doğalgaz +%25", s: { makine: 25, gug: 10 } },
  { ad: "Yıllık enflasyon (%30)", s: { malzeme: 30, iscilik: 30, makine: 30, gug: 30, ek: 30 } },
];

const ALANLAR: { k: keyof Senaryo; ad: string }[] = [
  { k: "malzeme", ad: "Hammadde / malzeme" },
  { k: "iscilik", ad: "İşçilik" },
  { k: "makine", ad: "Makine / enerji" },
  { k: "gug", ad: "Genel üretim gid." },
  { k: "ek", ad: "Ek giderler" },
];

export function MaliyetAnalizi() {
  const { store, receteSatirlari, baglam, stokSeed } = useUretimVerisi();
  const [senaryo, setSenaryo] = useState<Senaryo>(SENARYO_YOK);
  const senaryoVar = Object.values(senaryo).some((x) => x !== 0);

  const satirlar = useMemo(
    () =>
      receteSatirlari
        .map(receteOku)
        .filter((rc) => rc.durum === "Aktif")
        .map((rc) => {
          const simdi = maliyetHesapla(rc, baglam);
          const sen = maliyetHesapla(rc, baglam, senaryo);
          const satis = simdi.mevcutSatis;
          const senMarj = satis > 0 ? ((satis - sen.birim) / satis) * 100 : null;
          return { rc, simdi, sen, satis, senMarj };
        })
        .sort((a, b) => (a.senMarj ?? 999) - (b.senMarj ?? 999)),
    [receteSatirlari, baglam, senaryo],
  );

  // Hangi hammadde maliyetin ne kadarını oluşturuyor?
  const hammaddeler = useMemo(() => {
    const m = new Map<string, { ad: string; recete: number; enYuksekPay: number; toplamPay: number }>();
    for (const { simdi } of satirlar) {
      if (!(simdi.toplam > 0)) continue;
      for (const x of simdi.malzemeler) {
        if (!x.satir.ad.trim()) continue;
        const pay = ((x.netTutar + x.fireTutar) / simdi.toplam) * 100;
        const anahtar = x.satir.ad.trim().toLocaleLowerCase("tr-TR");
        const o = m.get(anahtar) ?? { ad: x.satir.ad.trim(), recete: 0, enYuksekPay: 0, toplamPay: 0 };
        o.recete += 1;
        o.enYuksekPay = Math.max(o.enYuksekPay, pay);
        o.toplamPay += pay;
        m.set(anahtar, o);
      }
    }
    return Array.from(m.values())
      .sort((a, b) => b.enYuksekPay - a.enYuksekPay)
      .slice(0, 8);
  }, [satirlar]);

  if (satirlar.length === 0) {
    return (
      <BosDurum
        baslik="Analiz için aktif reçete gerekiyor"
        aciklama="Maliyet analizi, aktif reçetelerinizin güncel maliyetini, kâr marjını ve fiyat değişimlerinin (hammadde, kur, asgari ücret, enerji) etkisini gösterir."
      >
        <Link href="/mukellef/uretim/receteler" className={primaryButtonClass}>Reçetelere git</Link>
      </BosDurum>
    );
  }

  const marjlar = satirlar.map((x) => (senaryoVar ? x.senMarj : x.simdi.mevcutMarj)).filter((x): x is number => x != null);
  const ortMarj = marjlar.length ? marjlar.reduce((t, x) => t + x, 0) / marjlar.length : null;
  const hedefAlti = satirlar.filter((x) => {
    const mj = senaryoVar ? x.senMarj : x.simdi.mevcutMarj;
    return mj != null && mj < x.rc.hedefMarj;
  }).length;
  const fiyatsiz = satirlar.filter((x) => x.simdi.eksikFiyat.length).length;

  const fiyatUygula = (mamulRowId: string | undefined, mamulAd: string, fiyat: number) => {
    const kart = kartBul(baglam, mamulRowId, mamulAd);
    if (!kart || !store) return;
    const f = Math.round(fiyat * 100) / 100;
    store.updateExtraRow(STOK_LISTESI_STORE_KEY, kart.r.__rowId!, { "Satış Fiyatı": tl(f), "Satış Fiyatı Sayı": String(f) }, stokSeed);
    store.pushToast(`${kart.k.ad} satış fiyatı ${tl(f)} (KDV hariç) olarak güncellendi.`, "success");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Aktif reçete" value={String(satirlar.length)} />
        <StatTile label={senaryoVar ? "Ortalama marj (senaryo)" : "Ortalama marj"} value={yuzde(ortMarj)} tone={ortMarj != null && ortMarj < 0 ? "destructive" : "primary"} />
        <StatTile label="Hedef marjın altında" value={String(hedefAlti)} sub="Fiyat güncellemesi gerekebilir" tone={hedefAlti ? "destructive" : "success"} />
        <StatTile label="Fiyatı eksik reçete" value={String(fiyatsiz)} sub="Malzeme alış fiyatı girilmemiş" tone={fiyatsiz ? "destructive" : "muted"} />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-col">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <Sparkles size={15} className="text-primary" /> Ne olur? (fiyat senaryosu)
            </span>
            <span className="text-xs text-muted-text">Girdi fiyatları değişirse birim maliyetiniz ve marjınız ne olur, satış fiyatınız ne olmalı?</span>
          </div>
          {senaryoVar ? (
            <button type="button" className={secondaryButtonClass} onClick={() => setSenaryo(SENARYO_YOK)}>
              <RotateCcw size={13} /> Sıfırla
            </button>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {HAZIR_SENARYOLAR.map((h) => (
            <button
              key={h.ad}
              type="button"
              onClick={() => setSenaryo({ ...SENARYO_YOK, ...h.s })}
              className="rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-foreground/70 hover:border-primary hover:text-primary"
            >
              {h.ad}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {ALANLAR.map((a) => (
            <label key={a.k} className="flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-foreground/70">{a.ad}</span>
              <SayiGirdi value={senaryo[a.k]} onChange={(v) => setSenaryo((o) => ({ ...o, [a.k]: v }))} sonEk="%" ariaLabel={a.ad} />
            </label>
          ))}
        </div>
      </div>

      <YatayKaydirma className="rounded-xl border border-border bg-card">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              <th className="whitespace-nowrap px-4 py-2.5">Mamul</th>
              <th className="whitespace-nowrap px-4 py-2.5 text-right">Birim maliyet</th>
              {senaryoVar ? <th className="whitespace-nowrap px-4 py-2.5 text-right">Senaryo maliyeti</th> : null}
              <th className="whitespace-nowrap px-4 py-2.5 text-right">Satış fiyatı</th>
              <th className="whitespace-nowrap px-4 py-2.5 text-right">{senaryoVar ? "Senaryo marjı" : "Marj"}</th>
              <th className="whitespace-nowrap px-4 py-2.5 text-right">Hedef</th>
              <th className="whitespace-nowrap px-4 py-2.5 text-right">Önerilen satış</th>
              <th className="sabit-sag whitespace-nowrap bg-muted-bg px-4 py-2.5 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody>
            {satirlar.map(({ rc, simdi, sen, satis, senMarj }) => {
              const marj = senaryoVar ? senMarj : simdi.mevcutMarj;
              const oneri = senaryoVar ? sen.hedefSatis : simdi.hedefSatis;
              const degisim = simdi.birim > 0 ? ((sen.birim - simdi.birim) / simdi.birim) * 100 : 0;
              const yakin = satis > 0 && Math.abs(oneri - satis) / satis < 0.005;
              return (
                <tr key={rc.rowId} className="group border-t border-border hover:bg-muted-bg/60">
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <span className="block max-w-[260px] truncate font-medium" title={rc.mamulAd}>{rc.mamulAd}</span>
                    {simdi.eksikFiyat.length ? (
                      <span className="flex items-center gap-1 text-[11px] text-destructive-text">
                        <AlertTriangle size={11} /> {simdi.eksikFiyat.length} malzemenin fiyatı yok
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-text">{rc.versiyon}</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{tl(simdi.birim)}</td>
                  {senaryoVar ? (
                    <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                      {tl(sen.birim)}
                      <div className={cn("text-[10px]", degisim > 0 ? "text-destructive-text" : "text-success-text")}>
                        {degisim > 0 ? "+" : ""}
                        {yuzde(degisim)}
                      </div>
                    </td>
                  ) : null}
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{satis ? tl(satis) : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                    {marj == null ? (
                      <span className="text-xs text-muted-text">fiyat yok</span>
                    ) : (
                      <Badge tone={marj < 0 ? "destructive" : marj < rc.hedefMarj ? "warning" : "success"}>{yuzde(marj)}</Badge>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-muted-text">{yuzde(rc.hedefMarj)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums text-primary">{tl(oneri)}</td>
                  <td className="sabit-sag whitespace-nowrap bg-card px-4 py-2.5 text-right group-hover:bg-[#f7f9fe]">
                    {yakin ? (
                      <span className="inline-flex items-center gap-1 text-xs text-success-text"><Check size={13} /> Güncel</span>
                    ) : (
                      <button
                        type="button"
                        disabled={!(oneri > 0)}
                        onClick={() => fiyatUygula(rc.mamulRowId, rc.mamulAd, oneri)}
                        title="Stok kartındaki satış fiyatını önerilen fiyatla güncelle"
                        className="rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary disabled:opacity-40"
                      >
                        Fiyatı uygula
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </YatayKaydirma>

      {hammaddeler.length ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">Takip edilmesi gereken hammaddeler</span>
            <span className="text-xs text-muted-text">Ürün maliyetindeki payı en yüksek girdiler — bu fiyatlardaki her artış doğrudan marjınıza yansır.</span>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {hammaddeler.map((h) => (
              <div key={h.ad} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-foreground" title={h.ad}>{h.ad}</span>
                  <span className="shrink-0 text-muted-text">
                    {h.recete} reçete · en fazla <b className="text-foreground">{yuzde(h.enYuksekPay, 0)}</b>
                  </span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted-bg">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, h.enYuksekPay)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
