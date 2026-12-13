"use client";

import { CheckCircle2, CircleDashed, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { odemeEtiketi, type OdemeKodu, type OdemeYonu } from "@/lib/odeme-durumu";

export interface OdemeSecimi {
  kod: OdemeKodu;
  /** Kısmi ödemede ödenen/tahsil edilen tutar (metin, virgüllü olabilir) */
  odenen: string;
  /** YYYY-MM-DD */
  tarih: string;
}

const SECENEKLER: { kod: OdemeKodu; Ikon: typeof Clock; renk: string }[] = [
  { kod: "bekliyor", Ikon: Clock, renk: "text-warning-text" },
  { kod: "kismi", Ikon: CircleDashed, renk: "text-primary" },
  { kod: "tam", Ikon: CheckCircle2, renk: "text-success-text" },
];

export const tutarCoz = (s: string) => {
  const t = s.replace(/\s/g, "");
  if (!t) return 0;
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t);
  return Number.isFinite(n) ? n : 0;
};

/** Ödeme/tahsilat durumu seçimi: Bekliyor · Kısmi · Tamamı. Kısmide tutar, ödenmişte tarih sorulur. */
export function OdemeDurumuSecici({
  yon,
  deger,
  onChange,
  toplam,
  paraBirimi = "TRY",
}: {
  yon: OdemeYonu;
  deger: OdemeSecimi;
  onChange: (d: OdemeSecimi) => void;
  toplam: number;
  paraBirimi?: string;
}) {
  const odenen = tutarCoz(deger.odenen);
  const fazla = deger.kod === "kismi" && toplam > 0 && odenen >= toplam;
  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-muted-bg p-1" role="radiogroup" aria-label={yon === "tahsilat" ? "Tahsilat durumu" : "Ödeme durumu"}>
        {SECENEKLER.map(({ kod, Ikon, renk }) => (
          <button
            key={kod}
            type="button"
            role="radio"
            aria-checked={deger.kod === kod}
            onClick={() => onChange({ ...deger, kod })}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors",
              deger.kod === kod ? "bg-card text-foreground shadow-sm" : "text-muted-text hover:text-foreground",
            )}
          >
            <Ikon size={13} className={deger.kod === kod ? renk : undefined} />
            <span className="truncate">{odemeEtiketi(kod, yon)}</span>
          </button>
        ))}
      </div>
      {deger.kod !== "bekliyor" ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {deger.kod === "kismi" ? (
            <label className="flex flex-col gap-1 text-xs font-medium text-foreground">
              {yon === "tahsilat" ? "Tahsil edilen tutar" : "Ödenen tutar"} ({paraBirimi})
              <input
                inputMode="decimal"
                value={deger.odenen}
                onChange={(e) => onChange({ ...deger, odenen: e.target.value })}
                placeholder="0,00"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              {toplam > 0 ? (
                <span className={cn("text-[11px] font-normal", fazla ? "text-destructive-text" : "text-muted-text")}>
                  {fazla
                    ? "Tutar belge toplamına eşit ya da büyük; tamamı seçeneğini kullanın."
                    : `Kalan: ${(toplam - odenen).toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${paraBirimi}`}
                </span>
              ) : null}
            </label>
          ) : null}
          <label className="flex flex-col gap-1 text-xs font-medium text-foreground">
            {yon === "tahsilat" ? "Tahsilat tarihi" : "Ödeme tarihi"}
            <input
              type="date"
              value={deger.tarih}
              onChange={(e) => onChange({ ...deger, tarih: e.target.value })}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
        </div>
      ) : null}
    </div>
  );
}
