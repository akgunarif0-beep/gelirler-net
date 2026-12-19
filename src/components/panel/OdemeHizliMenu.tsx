"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { CheckCircle2, CircleDashed, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { odemeDurumu, odemeEtiketi, type OdemeYonu } from "@/lib/odeme-durumu";
import { HesapSecici, tutarCoz, useOdemeHesaplari, type OdemeSecimi } from "./OdemeDurumuSecici";

const GENISLIK = 300;

/**
 * Listedeki ödeme rozetine tıklanınca açılan küçük menü: faturaya girmeden
 * tek tıkla "Tahsil Edildi / Kısmi / Bekliyor" yapılır, tutar seçilen
 * kasa/banka hesabına yansır.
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
  onKaydet: (s: Required<OdemeSecimi>) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const d = odemeDurumu(satir, yon);
  const { hesaplar, varsayilan } = useOdemeHesaplari();
  const [hesapId, setHesapId] = useState(satir.__odemeHesapId || varsayilan);
  const [tarih, setTarih] = useState(satir.__odemeTarihi || "");
  const [bugun] = useState(() => new Date().toISOString().slice(0, 10));
  const [kismiAcik, setKismiAcik] = useState(d.kod === "kismi");
  const [kismiTutar, setKismiTutar] = useState(d.kod === "kismi" ? String(d.odenen).replace(".", ",") : "");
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
  const kismiGecersiz = kismiAcik && (!(kismiSayi > 0) || (d.toplam > 0 && kismiSayi >= d.toplam));
  const kaydet = (kod: OdemeSecimi["kod"], odenen = "") => onKaydet({ kod, odenen, tarih: tarihDeger, hesapId });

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
      className="fixed z-[95] flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-3 shadow-[0_18px_50px_-16px_rgba(15,23,42,0.35)]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-xs font-bold text-foreground">{satir.faturaNo ?? "Belge"}</span>
          <span className="text-[11px] text-muted-text">
            Toplam {bicim(d.toplam)} {para}
            {d.kod === "kismi" ? ` · kalan ${bicim(d.kalan)}` : ""}
          </span>
        </div>
        <button type="button" onClick={onClose} aria-label="Kapat" className="flex h-6 w-6 items-center justify-center rounded-md text-muted-text hover:bg-muted-bg">
          <X size={13} />
        </button>
      </div>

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
        <button type="button" onClick={() => kaydet("tam")} className={secenek(d.kod === "tam")}>
          <CheckCircle2 size={16} className="text-success-text" />
          <span className="flex-1">{odemeEtiketi("tam", yon)}</span>
          <span className="text-[11px] font-normal text-muted-text">{bicim(d.toplam)} {para}</span>
        </button>
        <button type="button" onClick={() => setKismiAcik((x) => !x)} className={secenek(d.kod === "kismi" || kismiAcik)}>
          <CircleDashed size={16} className="text-primary" />
          <span className="flex-1">{odemeEtiketi("kismi", yon)}…</span>
        </button>
        {kismiAcik ? (
          <div className="flex items-center gap-1.5 pb-1 pl-8">
            <input
              autoFocus
              inputMode="decimal"
              value={kismiTutar}
              onChange={(e) => setKismiTutar(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !kismiGecersiz && kaydet("kismi", kismiTutar)}
              placeholder={`Tutar (${para})`}
              className="min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 py-1.5 text-right text-sm tabular-nums outline-none focus:border-primary"
            />
            <button
              type="button"
              disabled={kismiGecersiz}
              onClick={() => kaydet("kismi", kismiTutar)}
              className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B3696] disabled:opacity-40"
            >
              Kaydet
            </button>
          </div>
        ) : null}
        <button type="button" onClick={() => kaydet("bekliyor")} className={secenek(d.kod === "bekliyor")}>
          <Clock size={16} className="text-warning-text" />
          <span className="flex-1">{odemeEtiketi("bekliyor", yon)}</span>
        </button>
      </div>

      <p className="text-[10.5px] leading-snug text-muted-text">
        {satir.__odemeHesap
          ? `Şu an ${satir.__odemeHesap} hesabına işli. Değiştirirseniz eski kayıt geri alınıp yenisi yazılır.`
          : yon === "tahsilat"
            ? "Tahsil edilen tutar seçtiğiniz hesabın bakiyesine eklenir."
            : "Ödenen tutar seçtiğiniz hesabın bakiyesinden düşülür."}
      </p>
    </div>
  );
}
