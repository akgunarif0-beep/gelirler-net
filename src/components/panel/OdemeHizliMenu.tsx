"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CheckCircle2, CircleDashed, Clock, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { odemeDurumu, odemeEtiketi, odemeKayitlari, type OdemeKaydi, type OdemeYonu } from "@/lib/odeme-durumu";
import { HesapSecici, tutarCoz, useOdemeHesaplari } from "./OdemeDurumuSecici";

const GENISLIK = 300;
let kayitSayaci = 0;
const yeniId = () => `k${Date.now().toString(36)}${(++kayitSayaci).toString(36)}`;

/**
 * Listedeki ödeme rozetine tıklanınca açılan küçük menü: faturaya girmeden
 * tek tıkla "Tahsil Edildi / Kısmi / Bekliyor" yapılır, tutar seçilen
 * kasa/banka hesabına yansır. Kısmi tahsilatlar taksit taksit eklenir
 * (her biri kendi tarihi ve hesabıyla); geçmiş menüde listelenir ve tek tek silinebilir.
 */
export function OdemeHizliMenu({
  satir,
  yon,
  hedef,
  onClose,
  onKaydet,
}: {
  satir: Record<string, string>;
  yon: OdemeYonu;
  /** Menünün altında açılacağı rozet */
  hedef: HTMLElement;
  onClose: () => void;
  /** Belgenin güncel tahsilat/ödeme kayıtlarının tamamı */
  onKaydet: (kayitlar: OdemeKaydi[]) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const d = odemeDurumu(satir, yon);
  const { hesaplar, varsayilan } = useOdemeHesaplari();
  const [hesapId, setHesapId] = useState(satir.__odemeHesapId || varsayilan);
  const [tarih, setTarih] = useState(satir.__odemeTarihi || "");
  const [bugun] = useState(() => new Date().toISOString().slice(0, 10));
  const kayitlar = odemeKayitlari(satir);
  const [kismiAcik, setKismiAcik] = useState(d.kod === "kismi");
  const [kismiTutar, setKismiTutar] = useState("");
  const [konum, setKonum] = useState<{ top: number; left: number } | null>(null);
  const para = satir.__doviz && satir.__doviz !== "TRY" ? satir.__doviz : "₺";
  const bicim = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const tarihDeger = tarih && tarih <= bugun ? tarih : bugun;

  useLayoutEffect(() => {
    const yerlestir = () => {
      const r = hedef.getBoundingClientRect();
      const yukseklik = ref.current?.offsetHeight ?? 320;
      const asagiSigar = r.bottom + 6 + yukseklik < window.innerHeight - 8;
      setKonum({
        top: asagiSigar ? r.bottom + 6 : Math.max(8, r.top - 6 - yukseklik),
        left: Math.min(Math.max(8, r.left), window.innerWidth - GENISLIK - 8),
      });
    };
    yerlestir();
    // Sayfa veya tablo kaydırılırsa menü rozeti takip eder
    const kaydir = (e: Event) => {
      if (ref.current && e.target instanceof Node && ref.current.contains(e.target)) return;
      yerlestir();
    };
    window.addEventListener("resize", yerlestir);
    window.addEventListener("scroll", kaydir, true);
    return () => {
      window.removeEventListener("resize", yerlestir);
      window.removeEventListener("scroll", kaydir, true);
    };
  }, [hedef, kismiAcik]);

  useEffect(() => {
    const disari = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !hedef.contains(e.target as Node)) onClose();
    };
    const tus = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("mousedown", disari);
    document.addEventListener("keydown", tus);
    return () => {
      document.removeEventListener("mousedown", disari);
      document.removeEventListener("keydown", tus);
    };
  }, [hedef, onClose]);

  const kismiSayi = tutarCoz(kismiTutar);
  const kismiGecersiz = kismiAcik && (!(kismiSayi > 0) || (d.kalan > 0 && kismiSayi > d.kalan + 0.005));
  const yuv = (n: number) => Math.round(n * 100) / 100;
  /** Yeni bir tahsilat ekler (tutar kalanı kapatırsa belge "Tahsil Edildi" olur). */
  const ekle = (tutar: number) => onKaydet([...kayitlar, { id: yeniId(), tarih: tarihDeger, tutar: yuv(tutar), hesapId }]);
  const hesapAdi = (id: string) => hesaplar.find((h) => h.rowId === id)?.ad ?? "Hesaba yansımadı";
  const trTarih = (iso: string) => (iso ? iso.slice(0, 10).split("-").reverse().join(".") : "—");
  const oran = d.toplam > 0 ? Math.min(100, Math.round((d.odenen / d.toplam) * 100)) : 0;

  const secenek = (aktif: boolean) =>
    cn(
      "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm font-semibold transition-colors",
      aktif ? "bg-muted-bg text-foreground" : "text-foreground/80 hover:bg-muted-bg",
    );

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={yon === "tahsilat" ? "Tahsilat durumu" : "Ödeme durumu"}
      style={{ top: konum?.top ?? -9999, left: konum?.left ?? -9999, width: GENISLIK }}
      className="fixed z-[95] flex max-h-[85vh] flex-col gap-2.5 overflow-y-auto rounded-2xl border border-border bg-card p-3 shadow-[0_18px_50px_-16px_rgba(15,23,42,0.35)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-xs font-bold text-foreground">{satir.faturaNo ?? "Belge"}</span>
          <span className="text-[11px] text-muted-text">
            Toplam {bicim(d.toplam)} {para}
          </span>
        </div>
        <button type="button" onClick={onClose} aria-label="Kapat" className="flex h-6 w-6 items-center justify-center rounded-md text-muted-text hover:bg-muted-bg">
          <X size={13} />
        </button>
      </div>

      {kayitlar.length ? (
        <div className="flex flex-col gap-1.5 rounded-xl border border-border bg-background p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold text-foreground">
              {yon === "tahsilat" ? "Tahsil edilen" : "Ödenen"} {bicim(d.odenen)} {para}
            </span>
            <span className={cn("font-semibold", d.kalan > 0 ? "text-warning-text" : "text-success-text")}>
              {d.kalan > 0 ? `Kalan ${bicim(d.kalan)} ${para}` : "Tamamlandı"}
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted-bg">
            <div className={cn("h-full rounded-full", d.kalan > 0 ? "bg-primary" : "bg-success")} style={{ width: `${oran}%` }} />
          </div>
          <ul className="mt-0.5 flex flex-col">
            {kayitlar.map((k, i) => (
              <li key={k.id} className="group/k flex items-center gap-2 border-t border-border/60 py-1 text-[11px] first:border-t-0">
                <span className="w-4 shrink-0 text-muted-text">{i + 1}.</span>
                <span className="w-[66px] shrink-0 tabular-nums text-foreground/80">{trTarih(k.tarih)}</span>
                <span className="min-w-0 flex-1 truncate text-muted-text" title={hesapAdi(k.hesapId)}>
                  {hesapAdi(k.hesapId)}
                </span>
                <span className="shrink-0 font-semibold tabular-nums text-foreground">{bicim(k.tutar)}</span>
                <button
                  type="button"
                  onClick={() => onKaydet(kayitlar.filter((x) => x.id !== k.id))}
                  aria-label="Bu tahsilatı sil"
                  title="Bu kaydı sil (hesaptan da geri alınır)"
                  className="shrink-0 rounded p-0.5 text-muted-text opacity-60 hover:bg-destructive-bg hover:text-destructive-text group-hover/k:opacity-100"
                >
                  <Trash2 size={11} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {d.kalan > 0 ? (
        <>
          <div className="grid grid-cols-[minmax(0,1fr)_118px] gap-1.5">
            <HesapSecici hesaplar={hesaplar} value={hesapId} onChange={setHesapId} yon={yon} />
            <input
              type="date"
              value={tarihDeger}
              max={bugun}
              onChange={(e) => setTarih(e.target.value)}
              aria-label={yon === "tahsilat" ? "Tahsilat tarihi" : "Ödeme tarihi"}
              className="rounded-lg border border-border bg-background px-2 py-2 text-xs outline-none focus:border-primary"
            />
          </div>

          <div className="flex flex-col gap-0.5">
            <button type="button" onClick={() => ekle(d.kalan)} className={secenek(false)}>
              <CheckCircle2 size={16} className="text-success-text" />
              <span className="flex-1">
                {kayitlar.length ? (yon === "tahsilat" ? "Kalanı tahsil et" : "Kalanı öde") : odemeEtiketi("tam", yon)}
              </span>
              <span className="text-[11px] font-normal text-muted-text">
                {bicim(d.kalan)} {para}
              </span>
            </button>
            <button type="button" onClick={() => setKismiAcik((x) => !x)} className={secenek(kismiAcik)}>
              <CircleDashed size={16} className="text-primary" />
              <span className="flex-1">{yon === "tahsilat" ? "Kısmi tahsilat ekle…" : "Kısmi ödeme ekle…"}</span>
            </button>
            {kismiAcik ? (
              <div className="flex flex-col gap-1 pb-1 pl-8">
                <div className="flex items-center gap-1.5">
                  <input
                    autoFocus
                    inputMode="decimal"
                    value={kismiTutar}
                    onChange={(e) => setKismiTutar(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && !kismiGecersiz && ekle(kismiSayi)}
                    placeholder={`Bu ${yon === "tahsilat" ? "tahsilat" : "ödeme"} (${para})`}
                    className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-right text-sm tabular-nums outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    disabled={kismiGecersiz}
                    onClick={() => ekle(kismiSayi)}
                    className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B3696] disabled:opacity-40"
                  >
                    Ekle
                  </button>
                </div>
                <span className={cn("text-[10.5px]", kismiSayi > d.kalan + 0.005 ? "text-destructive-text" : "text-muted-text")}>
                  {kismiSayi > d.kalan + 0.005 ? `Kalan tutarı (${bicim(d.kalan)}) aşamaz.` : `Kalan: ${bicim(d.kalan)} ${para}`}
                </span>
              </div>
            ) : null}
          </div>
        </>
      ) : null}

      {kayitlar.length ? (
        <button type="button" onClick={() => onKaydet([])} className={secenek(false)}>
          <Clock size={16} className="text-warning-text" />
          <span className="flex-1">{odemeEtiketi("bekliyor", yon)}</span>
          <span className="text-[10.5px] font-normal text-muted-text">tümünü geri al</span>
        </button>
      ) : null}

      <p className="text-[10.5px] leading-snug text-muted-text">
        {yon === "tahsilat"
          ? "Her tahsilat seçtiğiniz hesaba ayrı bir hareket olarak işlenir; silinen kayıt hesaptan da geri alınır."
          : "Her ödeme seçtiğiniz hesaptan ayrı bir hareket olarak düşülür; silinen kayıt hesaba geri eklenir."}
      </p>
    </div>
  );
}
