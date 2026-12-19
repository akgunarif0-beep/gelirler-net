"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, ClipboardList, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { StatTile } from "@/components/ui/Charts";
import { Modal } from "@/components/ui/Modal";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";
import { cn } from "@/lib/utils";
import {
  EMIR_DURUMLARI,
  IS_EMIRLERI_KEY,
  bagliGiderToplami,
  emirOku,
  emirPlaniOlustur,
  emirYaz,
  gerceklesenMaliyet,
  kartBul,
  maliyetHesapla,
  planiOlcekle,
  receteOku,
  sayiBicim,
  sonrakiEmirNo,
  tl,
  type EmirDurumu,
  type IsEmri,
  type MaliyetOzeti,
} from "@/lib/uretim";
import { uretimStokunuGuncelle } from "@/lib/uretim-stok";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { CARI_LISTESI_STORE_KEY, buildSeedCariRows } from "../cari/CariEkle";
import { Alan, BOS_SATIR, BosDurum, SayiGirdi, useUretimVerisi, yuzde } from "./ortak";

const yeniEmirId = () => `uem-${Date.now().toString(36)}`;

const DURUM_TONU: Record<EmirDurumu, "info" | "warning" | "success" | "muted"> = {
  Planlandı: "info",
  Üretimde: "warning",
  Tamamlandı: "success",
  İptal: "muted",
};

const bugun = () => new Date().toISOString().slice(0, 10);
const trTarih = (iso: string) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("tr-TR") : "—");
const BOS_OZET: MaliyetOzeti = { malzeme: 0, iscilik: 0, makine: 0, ek: 0, gug: 0, toplam: 0 };

export function IsEmirleri() {
  const v = useUretimVerisi();
  const { store, emirSatirlari, receteSatirlari, baglam, giderler } = v;
  const [duzenlenen, setDuzenlenen] = useState<IsEmri | null>(null);
  const [silinecek, setSilinecek] = useState<IsEmri | null>(null);
  const [filtre, setFiltre] = useState<"Açık" | "Tümü" | EmirDurumu>("Açık");
  const [mrpAcik, setMrpAcik] = useState(true);

  const emirler = useMemo(
    () =>
      emirSatirlari.map((r) => {
        const e = emirOku(r);
        const bagli = bagliGiderToplami(giderler, e.no);
        const gercek = e.durum === "Tamamlandı" ? gerceklesenMaliyet(e, baglam.merkezler, bagli) : null;
        const std = e.durum === "Tamamlandı" ? planiOlcekle(e) : null;
        const sapma = gercek && std && std.toplam > 0 ? ((gercek.toplam - std.toplam) / std.toplam) * 100 : null;
        return { e, gercek, sapma, bagli };
      }),
    [emirSatirlari, giderler, baglam.merkezler],
  );
  const aktifReceteler = receteSatirlari.map(receteOku).filter((r) => r.durum !== "Pasif");

  const filtreli = emirler
    .filter(({ e }) => (filtre === "Tümü" ? true : filtre === "Açık" ? e.durum === "Planlandı" || e.durum === "Üretimde" : e.durum === filtre))
    .sort((a, b) => (b.e.no > a.e.no ? 1 : -1));

  // MRP: açık emirlerin kalan malzeme ihtiyacı ↔ stok
  const mrp = useMemo(() => {
    const m = new Map<string, { ad: string; birim: string; ihtiyac: number; stok: number; takip: boolean; emirler: Set<string> }>();
    for (const { e } of emirler) {
      if (e.durum !== "Planlandı" && e.durum !== "Üretimde") continue;
      for (const t of e.tuketim) {
        const kart = kartBul(baglam, t.stokRowId, t.ad);
        const anahtar = kart?.r.__rowId ?? t.ad.toLocaleLowerCase("tr-TR");
        const o = m.get(anahtar) ?? {
          ad: kart?.k.ad ?? t.ad,
          birim: t.birim,
          ihtiyac: 0,
          stok: kart?.k.stokMiktari ?? 0,
          takip: !!kart && kart.k.stokTakibi,
          emirler: new Set<string>(),
        };
        o.ihtiyac += t.plan;
        o.emirler.add(e.no);
        m.set(anahtar, o);
      }
    }
    return Array.from(m.values())
      .map((x) => ({ ...x, eksik: Math.max(0, x.ihtiyac - x.stok) }))
      .sort((a, b) => b.eksik - a.eksik || a.ad.localeCompare(b.ad, "tr"));
  }, [emirler, baglam]);
  const eksikSayisi = mrp.filter((x) => x.eksik > 0).length;

  const ayBasi = bugun().slice(0, 7);
  const buAyTamamlanan = emirler.filter(({ e }) => e.durum === "Tamamlandı" && (e.bitis || "").slice(0, 7) === ayBasi);

  const yeniEmir = (receteId?: string) => {
    const rc = aktifReceteler.find((r) => r.rowId === receteId) ?? aktifReceteler.find((r) => r.durum === "Aktif") ?? aktifReceteler[0];
    if (!rc) {
      store?.pushToast("Önce Reçeteler ekranından bir ürün reçetesi oluşturun.", "destructive");
      return;
    }
    const s = maliyetHesapla(rc, baglam);
    const miktar = rc.partiMiktari;
    const p = emirPlaniOlustur(rc, s, miktar);
    setDuzenlenen({
      no: sonrakiEmirNo(emirSatirlari),
      receteId: rc.rowId!,
      mamulRowId: rc.mamulRowId,
      mamulAd: rc.mamulAd,
      birim: rc.birim,
      planMiktar: miktar,
      uretilen: 0,
      hurda: 0,
      durum: "Planlandı",
      baslangic: bugun(),
      bitis: "",
      ilgili: "",
      lot: "",
      notlar: "",
      bagliGiderEkle: true,
      gugYontemi: rc.gugYontemi,
      gugOran: rc.gugOran,
      ...p,
    });
  };

  const kaydet = (e: IsEmri) => {
    if (!store) return;
    if (!(e.planMiktar > 0)) {
      store.pushToast("Üretim miktarı sıfırdan büyük olmalı.", "destructive");
      return;
    }
    if (emirler.some((x) => x.e.rowId !== e.rowId && x.e.no === e.no.trim())) {
      store.pushToast("Bu emir numarası zaten kullanılıyor.", "destructive");
      return;
    }
    const temiz: IsEmri = { ...e, no: e.no.trim() };
    if (temiz.durum === "Tamamlandı" && !temiz.bitis) temiz.bitis = bugun();
    const bagli = bagliGiderToplami(giderler, temiz.no);
    const gercek = temiz.durum === "Tamamlandı" ? gerceklesenMaliyet(temiz, baglam.merkezler, bagli) : null;
    const rowId = temiz.rowId ?? yeniEmirId();
    if (temiz.rowId) store.updateExtraRow(IS_EMIRLERI_KEY, rowId, emirYaz(temiz, gercek), BOS_SATIR);
    else store.addExtraRow(IS_EMIRLERI_KEY, { __rowId: rowId, ...emirYaz(temiz, gercek) }, BOS_SATIR);

    const eksiye = uretimStokunuGuncelle(store, {
      belgeId: rowId,
      belgeNo: temiz.no,
      aciklama: `Üretim — ${temiz.mamulAd}`,
      tarih: trTarih(temiz.bitis || bugun()),
      kalemler:
        temiz.durum === "Tamamlandı"
          ? [
              ...temiz.tuketim.map((t) => ({ stokRowId: t.stokRowId, ad: t.ad, miktar: t.gercek, yon: -1 as const })),
              { stokRowId: temiz.mamulRowId, ad: temiz.mamulAd, miktar: temiz.uretilen, yon: 1 as const, lot: temiz.lot.trim() || undefined },
            ]
          : null,
    });
    store.pushToast(
      temiz.durum === "Tamamlandı"
        ? `${temiz.no} tamamlandı: hammaddeler stoktan düşüldü, ${sayiBicim(temiz.uretilen)} ${temiz.birim} ${temiz.mamulAd} stoğa girdi.`
        : temiz.rowId
          ? `${temiz.no} güncellendi.`
          : `${temiz.no} iş emri oluşturuldu.`,
      "success",
    );
    if (eksiye.length) store.pushToast(`Stok eksiye düştü: ${eksiye.join(", ")}`, "destructive");
    setDuzenlenen(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Açık iş emri" value={String(emirler.filter(({ e }) => e.durum === "Planlandı").length)} sub="Planlandı" />
        <StatTile label="Üretimde" value={String(emirler.filter(({ e }) => e.durum === "Üretimde").length)} tone="primary" />
        <StatTile
          label="Bu ay tamamlanan"
          value={String(buAyTamamlanan.length)}
          sub={`Gerçekleşen maliyet ${tl(buAyTamamlanan.reduce((t, x) => t + (x.gercek?.toplam ?? 0), 0))}`}
          tone="success"
        />
        <StatTile label="Eksik malzeme" value={String(eksikSayisi)} sub="Açık emirlere göre" tone={eksikSayisi ? "destructive" : "muted"} />
      </div>

      {mrp.length ? (
        <div className="rounded-2xl border border-border bg-card">
          <button type="button" onClick={() => setMrpAcik((x) => !x)} className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left">
            <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
              {mrpAcik ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              Malzeme İhtiyaç Planı (MRP)
              {eksikSayisi ? <Badge tone="destructive">{eksikSayisi} eksik</Badge> : <Badge tone="success">Stok yeterli</Badge>}
            </span>
            <span className="hidden text-[11px] text-muted-text sm:block">Planlanan ve üretimdeki emirlerin toplam ihtiyacı, mevcut stokla karşılaştırılır.</span>
          </button>
          {mrpAcik ? (
            <YatayKaydirma className="border-t border-border">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                    <th className="whitespace-nowrap px-4 py-2">Malzeme</th>
                    <th className="whitespace-nowrap px-4 py-2 text-right">Toplam ihtiyaç</th>
                    <th className="whitespace-nowrap px-4 py-2 text-right">Mevcut stok</th>
                    <th className="whitespace-nowrap px-4 py-2 text-right">Eksik (satın alınacak)</th>
                    <th className="whitespace-nowrap px-4 py-2">Emirler</th>
                  </tr>
                </thead>
                <tbody>
                  {mrp.map((x) => (
                    <tr key={x.ad} className={cn("border-t border-border", x.eksik > 0 && "bg-destructive-bg/40")}>
                      <td className="whitespace-nowrap px-4 py-2 font-medium">
                        <span className="block max-w-[260px] truncate" title={x.ad}>{x.ad}</span>
                        {!x.takip ? <span className="text-[10px] text-muted-text">stok takibi kapalı</span> : null}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums">{sayiBicim(x.ihtiyac)} {x.birim}</td>
                      <td className="whitespace-nowrap px-4 py-2 text-right tabular-nums">{x.takip ? `${sayiBicim(x.stok)} ${x.birim}` : "—"}</td>
                      <td className={cn("whitespace-nowrap px-4 py-2 text-right font-semibold tabular-nums", x.eksik > 0 ? "text-destructive-text" : "text-success-text")}>
                        {x.takip ? (x.eksik > 0 ? `${sayiBicim(x.eksik)} ${x.birim}` : "Yeterli") : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-2 text-xs text-muted-text">
                        <span className="block max-w-[220px] truncate">{Array.from(x.emirler).join(", ")}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </YatayKaydirma>
          ) : null}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["Açık", "Tümü", ...EMIR_DURUMLARI] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setFiltre(d)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-semibold",
                filtre === d ? "border-primary bg-primary text-white" : "border-border bg-card text-foreground/70 hover:bg-muted-bg",
              )}
            >
              {d}
            </button>
          ))}
        </div>
        <button type="button" className={primaryButtonClass} onClick={() => yeniEmir()}>
          <Plus size={14} /> Yeni İş Emri
        </button>
      </div>

      {emirler.length === 0 ? (
        <BosDurum
          baslik="Henüz iş emri yok"
          aciklama="İş emri; hangi üründen ne kadar, ne zaman üretileceğini planlar. Tamamladığınızda hammaddeler stoktan otomatik düşer, mamul stoğa girer ve planlanan maliyetle gerçekleşen maliyet karşılaştırılır."
        >
          <button type="button" className={primaryButtonClass} onClick={() => yeniEmir()}>
            <Plus size={14} /> İş emri aç
          </button>
        </BosDurum>
      ) : (
        <YatayKaydirma className="rounded-xl border border-border bg-card">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="whitespace-nowrap px-4 py-2.5">Emir No</th>
                <th className="whitespace-nowrap px-4 py-2.5">Mamul</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Miktar</th>
                <th className="whitespace-nowrap px-4 py-2.5">Başlangıç</th>
                <th className="whitespace-nowrap px-4 py-2.5">Termin / Bitiş</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Planlanan</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Gerçekleşen</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Sapma</th>
                <th className="whitespace-nowrap px-4 py-2.5">Durum</th>
                <th className="sabit-sag whitespace-nowrap bg-muted-bg px-4 py-2.5 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {filtreli.map(({ e, gercek, sapma }) => {
                const gecikti = e.bitis && e.durum !== "Tamamlandı" && e.durum !== "İptal" && e.bitis < bugun();
                return (
                  <tr key={e.rowId} className="group border-t border-border hover:bg-muted-bg/60">
                    <td className="whitespace-nowrap px-4 py-2.5 font-medium">
                      <button type="button" onClick={() => setDuzenlenen(e)} className="hover:text-primary">{e.no}</button>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <span className="block max-w-[240px] truncate" title={e.mamulAd}>{e.mamulAd}</span>
                      {e.ilgili ? <span className="block max-w-[240px] truncate text-[11px] text-muted-text">{e.ilgili}</span> : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                      {e.durum === "Tamamlandı" ? `${sayiBicim(e.uretilen)} / ` : ""}
                      {sayiBicim(e.planMiktar)} {e.birim}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">{trTarih(e.baslangic)}</td>
                    <td className={cn("whitespace-nowrap px-4 py-2.5", gecikti && "font-semibold text-destructive-text")}>
                      {trTarih(e.bitis)}
                      {gecikti ? <span className="ml-1 text-[10px]">gecikti</span> : null}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{tl(e.plan.toplam)}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{gercek ? tl(gercek.toplam) : "—"}</td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      {sapma == null ? (
                        <span className="text-muted-text">—</span>
                      ) : (
                        <span className={cn("text-xs font-semibold", sapma > 2 ? "text-destructive-text" : sapma < -2 ? "text-success-text" : "text-foreground/70")}>
                          {sapma > 0 ? "+" : ""}
                          {yuzde(sapma)}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5"><Badge tone={DURUM_TONU[e.durum]}>{e.durum}</Badge></td>
                    <td className="sabit-sag whitespace-nowrap bg-card px-4 py-2.5 text-right group-hover:bg-[#f7f9fe]">
                      <div className="flex justify-end gap-1">
                        {e.durum !== "Tamamlandı" && e.durum !== "İptal" ? (
                          <button
                            type="button"
                            title="Tamamla"
                            onClick={() => setDuzenlenen({ ...e, durum: "Tamamlandı", uretilen: e.uretilen || e.planMiktar, bitis: e.bitis && e.bitis <= bugun() ? e.bitis : bugun() })}
                            className="flex h-7 items-center gap-1 rounded-lg px-2 text-xs font-semibold text-success-text hover:bg-success-bg"
                          >
                            <CheckCircle2 size={14} /> Tamamla
                          </button>
                        ) : null}
                        <button type="button" aria-label="Düzenle" title="Düzenle" onClick={() => setDuzenlenen(e)} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary">
                          <Pencil size={14} />
                        </button>
                        <button type="button" aria-label="Sil" title="Sil" onClick={() => setSilinecek(e)} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtreli.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-sm text-muted-text">Bu filtrede iş emri yok.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </YatayKaydirma>
      )}

      {duzenlenen ? <EmirModal baslangic={duzenlenen} onClose={() => setDuzenlenen(null)} onKaydet={kaydet} /> : null}

      {silinecek ? (
        <Modal title="İş emrini sil" onClose={() => setSilinecek(null)}>
          <p className="text-sm leading-relaxed text-foreground/80">
            <b>{silinecek.no}</b> silinsin mi?
            {silinecek.durum === "Tamamlandı" ? " Emrin oluşturduğu stok hareketleri geri alınır: hammaddeler stoğa iade edilir, üretilen mamul stoktan düşülür." : ""}
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryButtonClass} onClick={() => setSilinecek(null)}>Vazgeç</button>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg bg-destructive px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
              onClick={() => {
                if (!store || !silinecek.rowId) return;
                uretimStokunuGuncelle(store, { belgeId: silinecek.rowId, belgeNo: silinecek.no, aciklama: "", tarih: "", kalemler: null });
                store.deleteExtraRow(IS_EMIRLERI_KEY, silinecek.rowId, BOS_SATIR);
                setSilinecek(null);
              }}
            >
              <Trash2 size={13} /> Sil
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */

function EmirModal({ baslangic, onClose, onKaydet }: { baslangic: IsEmri; onClose: () => void; onKaydet: (e: IsEmri) => void }) {
  const { store, receteSatirlari, baglam, giderler } = useUretimVerisi();
  const [e, setE] = useState<IsEmri>(baslangic);
  const g = (p: Partial<IsEmri>) => setE((o) => ({ ...o, ...p }));
  const receteler = receteSatirlari.map(receteOku).filter((r) => r.durum !== "Pasif" || r.rowId === e.receteId);
  const cariSeed = useMemo(() => buildSeedCariRows(), []);
  const cariler = [...new Set((store?.getExtraRows(CARI_LISTESI_STORE_KEY, cariSeed) ?? cariSeed).map((c) => c["Cari Ünvan"]).filter(Boolean))];
  const tamam = e.durum === "Tamamlandı";
  const bagli = bagliGiderToplami(giderler, e.no);
  const gercek = tamam ? gerceklesenMaliyet(e, baglam.merkezler, bagli) : BOS_OZET;
  const std = planiOlcekle(tamam ? e : { ...e, uretilen: e.planMiktar });

  /** Reçete veya miktar değişince plan ve tüketim yeniden kurulur (güncel fiyatlarla). */
  const planiYenile = (receteId: string, miktar: number, bildir = false) => {
    const rc = receteler.find((r) => r.rowId === receteId);
    if (!rc) return;
    const s = maliyetHesapla(rc, baglam);
    const p = emirPlaniOlustur(rc, s, miktar > 0 ? miktar : rc.partiMiktari);
    setE((o) => ({
      ...o,
      receteId,
      mamulRowId: rc.mamulRowId,
      mamulAd: rc.mamulAd,
      birim: rc.birim,
      planMiktar: miktar,
      gugYontemi: rc.gugYontemi,
      gugOran: rc.gugOran,
      ...p,
      // Tamamlanmış emirde gerçekleşen tüketim, üretilen miktara göre ölçeklenir
      tuketim: o.durum === "Tamamlandı" && miktar > 0 ? p.tuketim.map((t) => ({ ...t, gercek: Math.round(((t.plan * (o.uretilen || miktar)) / miktar) * 1000) / 1000 })) : p.tuketim,
    }));
    if (bildir) store?.pushToast("Plan güncel reçete ve fiyatlarla yeniden hesaplandı.", "info");
  };

  const uretilenDegisti = (u: number) => {
    setE((o) => ({
      ...o,
      uretilen: u,
      tuketim: o.planMiktar > 0 ? o.tuketim.map((t) => ({ ...t, gercek: Math.round(((t.plan * u) / o.planMiktar) * 1000) / 1000 })) : o.tuketim,
      sureler: o.sureler.map((x) => ({ ...x, gercekSaat: o.planMiktar > 0 ? Math.round(((x.planSaat * u) / o.planMiktar) * 1000) / 1000 : x.gercekSaat })),
      ekGerceklesen: o.planMiktar > 0 ? Math.round(((o.plan.ek * u) / o.planMiktar) * 100) / 100 : o.ekGerceklesen,
    }));
  };

  const durumDegisti = (d: EmirDurumu) => {
    if (d === "Tamamlandı" && e.durum !== "Tamamlandı") {
      setE((o) => ({ ...o, durum: d, bitis: o.bitis && o.bitis <= bugun() ? o.bitis : bugun() }));
      if (!e.uretilen) uretilenDegisti(e.planMiktar);
    } else g({ durum: d });
  };

  const eksikler = e.tuketim
    .map((t) => {
      const kart = kartBul(baglam, t.stokRowId, t.ad);
      return kart && kart.k.stokTakibi ? { ad: t.ad, eksik: t.plan - kart.k.stokMiktari, birim: t.birim } : null;
    })
    .filter((x): x is { ad: string; eksik: number; birim: string } => !!x && x.eksik > 0);

  const kalemler: { ad: string; plan: number; gercek: number }[] = [
    { ad: "Malzeme (710)", plan: std.malzeme, gercek: gercek.malzeme },
    { ad: "İşçilik (720)", plan: std.iscilik, gercek: gercek.iscilik },
    { ad: "Makine", plan: std.makine, gercek: gercek.makine },
    { ad: "Ek giderler", plan: std.ek, gercek: gercek.ek },
    { ad: "GÜG (730)", plan: std.gug, gercek: gercek.gug },
  ];

  return (
    <Modal title={baslangic.rowId ? `İş Emri ${e.no}` : "Yeni İş Emri"} onClose={onClose} maxWidth="max-w-5xl">
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Alan etiket="Emir no">
          <input className={inputClass} value={e.no} onChange={(x) => g({ no: x.target.value })} />
        </Alan>
        <Alan etiket="Reçete (mamul)" className="col-span-2">
          <select className={inputClass} value={e.receteId} onChange={(x) => planiYenile(x.target.value, e.planMiktar)}>
            {!receteler.some((r) => r.rowId === e.receteId) ? <option value={e.receteId}>{e.mamulAd} (reçete silinmiş)</option> : null}
            {receteler.map((r) => (
              <option key={r.rowId} value={r.rowId}>
                {r.mamulAd} — {r.versiyon}
                {r.durum !== "Aktif" ? ` (${r.durum})` : ""}
              </option>
            ))}
          </select>
        </Alan>
        <Alan etiket={`Planlanan miktar (${e.birim})`}>
          <SayiGirdi value={e.planMiktar} onChange={(v) => planiYenile(e.receteId, v)} />
        </Alan>
        <Alan etiket="Başlangıç">
          <input type="date" className={inputClass} value={e.baslangic} onChange={(x) => g({ baslangic: x.target.value })} />
        </Alan>
        <Alan etiket={tamam ? "Bitiş tarihi" : "Termin"}>
          <input type="date" className={inputClass} value={e.bitis} onChange={(x) => g({ bitis: x.target.value })} />
        </Alan>
        <Alan etiket="Durum">
          <select className={inputClass} value={e.durum} onChange={(x) => durumDegisti(x.target.value as EmirDurumu)}>
            {EMIR_DURUMLARI.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </Alan>
        <Alan etiket="Lot / parti no" ipucu="İzlenebilirlik için stok hareketine yazılır">
          <input className={inputClass} value={e.lot} onChange={(x) => g({ lot: x.target.value })} placeholder="Opsiyonel" />
        </Alan>
        <Alan etiket="Müşteri / sipariş" className="col-span-2">
          <input list="uretim-cariler" className={inputClass} value={e.ilgili} onChange={(x) => g({ ilgili: x.target.value })} placeholder="Siparişe üretim ise müşteri veya sipariş no" />
          <datalist id="uretim-cariler">
            {cariler.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Alan>
        <Alan etiket="Not" className="col-span-2">
          <input className={inputClass} value={e.notlar} onChange={(x) => g({ notlar: x.target.value })} placeholder="Opsiyonel" />
        </Alan>
      </section>

      {!tamam && eksikler.length ? (
        <div className="flex gap-2 rounded-xl bg-warning-bg p-3 text-xs text-warning-text">
          <AlertTriangle size={15} className="mt-0.5 shrink-0" />
          <span>
            Stok yetersiz: {eksikler.map((x) => `${x.ad} (${sayiBicim(x.eksik)} ${x.birim} eksik)`).join(", ")}. Üretime başlamadan önce satın alma yapın.
          </span>
        </div>
      ) : null}

      {/* Tüketim */}
      <section className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-foreground">{tamam ? "Malzeme tüketimi (gerçekleşen)" : "Malzeme ihtiyacı"}</span>
          <button type="button" onClick={() => planiYenile(e.receteId, e.planMiktar, true)} className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
            <RefreshCw size={12} /> Planı güncel fiyatlarla yenile
          </button>
        </div>
        <YatayKaydirma className="rounded-xl border border-border">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-[11px] font-semibold text-muted-text">
                <th className="px-3 py-2">Malzeme</th>
                <th className="px-2 py-2 text-right">Plan (fire dahil)</th>
                <th className="px-2 py-2 text-right">Stok</th>
                {tamam ? <th className="w-28 px-2 py-2 text-right">Gerçekleşen</th> : null}
                <th className="w-32 px-2 py-2 text-right">Birim fiyat</th>
                <th className="px-3 py-2 text-right">Tutar</th>
              </tr>
            </thead>
            <tbody>
              {e.tuketim.map((t, i) => {
                const kart = kartBul(baglam, t.stokRowId, t.ad);
                const fark = t.gercek - t.plan;
                return (
                  <tr key={`${t.ad}-${i}`} className="border-t border-border">
                    <td className="px-3 py-1.5"><span className="block max-w-[260px] truncate" title={t.ad}>{t.ad}</span></td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">{sayiBicim(t.plan)} {t.birim}</td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums text-muted-text">{kart?.k.stokTakibi ? sayiBicim(kart.k.stokMiktari) : "—"}</td>
                    {tamam ? (
                      <td className="px-2 py-1.5">
                        <SayiGirdi value={t.gercek} onChange={(val) => setE((o) => ({ ...o, tuketim: o.tuketim.map((x, j) => (j === i ? { ...x, gercek: val } : x)) }))} ariaLabel="Gerçekleşen tüketim" />
                        {Math.abs(fark) > 0.0005 ? (
                          <div className={cn("text-right text-[10px]", fark > 0 ? "text-destructive-text" : "text-success-text")}>
                            {fark > 0 ? "+" : ""}
                            {sayiBicim(fark)} {t.birim}
                          </div>
                        ) : null}
                      </td>
                    ) : null}
                    <td className="px-2 py-1.5">
                      <SayiGirdi value={t.birimFiyat} onChange={(val) => setE((o) => ({ ...o, tuketim: o.tuketim.map((x, j) => (j === i ? { ...x, birimFiyat: val } : x)) }))} sonEk="₺" ariaLabel="Birim fiyat" />
                    </td>
                    <td className="whitespace-nowrap px-3 py-1.5 text-right tabular-nums">{tl((tamam ? t.gercek : t.plan) * t.birimFiyat)}</td>
                  </tr>
                );
              })}
              {e.tuketim.length === 0 ? (
                <tr>
                  <td colSpan={tamam ? 6 : 5} className="px-3 py-4 text-center text-xs text-muted-text">Reçetede malzeme yok.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </YatayKaydirma>
      </section>

      {/* Gerçekleşen */}
      {tamam ? (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Alan etiket={`Üretilen (sağlam) miktar`} ipucu="Stoğa bu miktar girer">
                <SayiGirdi value={e.uretilen} onChange={uretilenDegisti} sonEk={e.birim} />
              </Alan>
              <Alan etiket="Hurda / ıskarta" ipucu="Stoğa girmez; fire raporunda görünür">
                <SayiGirdi value={e.hurda} onChange={(val) => g({ hurda: val })} sonEk={e.birim} />
              </Alan>
            </div>
            {e.sureler.length ? (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-foreground/80">Operasyon süreleri (saat)</span>
                {e.sureler.map((x, i) => (
                  <div key={`${x.ad}-${i}`} className="grid grid-cols-[minmax(0,1fr)_80px_110px] items-center gap-2 text-xs">
                    <span className="truncate text-foreground/80" title={x.ad}>
                      {x.ad || "Operasyon"} <span className="text-muted-text">· {baglam.merkezler.find((m) => m.rowId === x.isMerkeziId)?.ad ?? "—"}</span>
                    </span>
                    <span className="text-right tabular-nums text-muted-text">plan {sayiBicim(x.planSaat, 2)}</span>
                    <SayiGirdi value={x.gercekSaat} onChange={(val) => setE((o) => ({ ...o, sureler: o.sureler.map((y, j) => (j === i ? { ...y, gercekSaat: val } : y)) }))} sonEk="sa" />
                  </div>
                ))}
              </div>
            ) : null}
            <Alan etiket="Ek giderler (gerçekleşen)" ipucu="Reçetedeki ambalaj, fason vb. üretilen miktara göre gelir; bu emre özel ek harcama varsa ekleyin.">
              <SayiGirdi value={e.ekGerceklesen} onChange={(val) => g({ ekGerceklesen: val })} sonEk="₺" />
            </Alan>
            <label className="flex items-start gap-2 text-xs text-foreground/80">
              <input type="checkbox" className="mt-0.5 accent-primary" checked={e.bagliGiderEkle} onChange={(x) => g({ bagliGiderEkle: x.target.checked })} />
              <span>
                Gider kayıtlarında “İş Emri No” alanı <b>{e.no}</b> olan giderleri ekle
                <span className="text-muted-text"> (şu an {tl(bagli)}, KDV hariç)</span>
              </span>
            </label>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-border bg-muted-bg/40 p-4">
            <span className="text-sm font-semibold text-foreground">Planlanan ↔ gerçekleşen</span>
            <span className="text-[11px] text-muted-text">Plan, standart maliyetin üretilen miktara ölçeklenmiş hâlidir.</span>
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-text">
                  <th className="py-1 text-left font-medium" />
                  <th className="py-1 text-right font-medium">Plan</th>
                  <th className="py-1 text-right font-medium">Gerçek</th>
                  <th className="py-1 text-right font-medium">Fark</th>
                </tr>
              </thead>
              <tbody>
                {kalemler.map((k) => {
                  const fark = k.gercek - k.plan;
                  return (
                    <tr key={k.ad} className="border-t border-border">
                      <td className="py-1.5 text-foreground/80">{k.ad}</td>
                      <td className="py-1.5 text-right tabular-nums">{tl(k.plan)}</td>
                      <td className="py-1.5 text-right tabular-nums">{tl(k.gercek)}</td>
                      <td className={cn("py-1.5 text-right tabular-nums", fark > 0.005 ? "text-destructive-text" : fark < -0.005 ? "text-success-text" : "text-muted-text")}>
                        {fark > 0 ? "+" : ""}
                        {tl(fark)}
                      </td>
                    </tr>
                  );
                })}
                <tr className="border-t-2 border-border font-semibold">
                  <td className="py-1.5">Toplam</td>
                  <td className="py-1.5 text-right tabular-nums">{tl(std.toplam)}</td>
                  <td className="py-1.5 text-right tabular-nums">{tl(gercek.toplam)}</td>
                  <td className={cn("py-1.5 text-right tabular-nums", gercek.toplam > std.toplam ? "text-destructive-text" : "text-success-text")}>
                    {std.toplam > 0 ? yuzde(((gercek.toplam - std.toplam) / std.toplam) * 100) : "—"}
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="mt-1 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl bg-card p-2.5">
                <div className="text-muted-text">Gerçek birim maliyet</div>
                <div className="text-base font-bold tabular-nums">{e.uretilen > 0 ? tl(gercek.toplam / e.uretilen) : "—"}</div>
              </div>
              <div className="rounded-xl bg-card p-2.5">
                <div className="text-muted-text">Hurda oranı</div>
                <div className="text-base font-bold tabular-nums">{e.uretilen + e.hurda > 0 ? yuzde((e.hurda / (e.uretilen + e.hurda)) * 100) : "—"}</div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-muted-bg/40 px-4 py-3 text-sm">
          <span className="text-muted-text">
            Planlanan maliyet: <b className="text-foreground">{tl(e.plan.toplam)}</b>
            <span className="ml-2 text-xs">(birim {e.planMiktar > 0 ? tl(e.plan.toplam / e.planMiktar) : "—"})</span>
          </span>
          <span className="flex items-center gap-1.5 text-xs text-muted-text">
            <ClipboardList size={13} /> Durumu “Tamamlandı” yaptığınızda stok hareketleri oluşur.
          </span>
        </div>
      )}

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" className={secondaryButtonClass} onClick={onClose}>Vazgeç</button>
        <button type="button" className={primaryButtonClass} onClick={() => onKaydet(e)}>
          {tamam ? <CheckCircle2 size={13} /> : null}
          {tamam ? "Kaydet ve stoğa işle" : "Kaydet"}
        </button>
      </div>
    </Modal>
  );
}
