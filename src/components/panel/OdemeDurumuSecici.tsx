"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Banknote, CheckCircle2, CircleDashed, Clock, Landmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { odemeEtiketi, type OdemeKodu, type OdemeYonu } from "@/lib/odeme-durumu";
import { useKaliciDurum, useMukellefStore } from "@/lib/mukellef-store";
import { KASA_BANKA_KEY, SON_ODEME_HESABI_KEY, odemeHesaplari, type OdemeHesabi } from "@/lib/odeme-hesap";

const BOS_HESAP: Record<string, string>[] = [];

/** Kasa/banka hesapları ve en son kullanılan hesap (bir sonraki tahsilatta varsayılan olur). */
export function useOdemeHesaplari() {
  const store = useMukellefStore();
  const satirlar = store?.getExtraRows(KASA_BANKA_KEY, BOS_HESAP) ?? BOS_HESAP;
  const hesaplar = useMemo(() => odemeHesaplari(satirlar), [satirlar]);
  const [son, setSon] = useKaliciDurum<string>(SON_ODEME_HESABI_KEY, "", "");
  const varsayilan = hesaplar.some((h) => h.rowId === son) ? son : (hesaplar[0]?.rowId ?? "");
  return { hesaplar, varsayilan, sonuKaydet: setSon };
}

/** Kasa / banka hesabı seçimi (tahsilatın veya ödemenin yansıyacağı hesap). */
export function HesapSecici({
  hesaplar,
  value,
  onChange,
  yon,
  className,
}: {
  hesaplar: OdemeHesabi[];
  value: string;
  onChange: (id: string) => void;
  yon: OdemeYonu;
  className?: string;
}) {
  if (hesaplar.length === 0) {
    return (
      <span className={cn("text-[11px] text-muted-text", className)}>
        Tutarın bir hesaba yansıması için{" "}
        <Link href="/mukellef/nakit/kasa-ve-bankalar" className="font-semibold text-primary hover:underline">
          kasa veya banka hesabı tanımlayın
        </Link>
        .
      </span>
    );
  }
  const secili = hesaplar.find((h) => h.rowId === value);
  const Ikon = secili?.kasaMi ? Banknote : Landmark;
  return (
    <div className={cn("relative", className)}>
      <Ikon size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-text" />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={yon === "tahsilat" ? "Tahsilatın yatacağı hesap" : "Ödemenin çıkacağı hesap"}
        className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
      >
        <option value="">Hesaba yansıtma</option>
        {hesaplar.map((h) => (
          <option key={h.rowId} value={h.rowId}>
            {h.ad} ({h.kasaMi ? "Kasa" : "Banka"})
          </option>
        ))}
      </select>
    </div>
  );
}

export interface OdemeSecimi {
  kod: OdemeKodu;
  /** Kısmi ödemede ödenen/tahsil edilen tutar (metin, virgüllü olabilir) */
  odenen: string;
  /** YYYY-MM-DD */
  tarih: string;
  /** Tutarın yansıyacağı kasa/banka hesabı (satır kimliği). undefined → varsayılan hesap */
  hesapId?: string;
}

const SECENEKLER: { kod: OdemeKodu; Ikon: typeof Clock; renk: string }[] = [
  { kod: "bekliyor", Ikon: Clock, renk: "text-warning-text" },
  { kod: "kismi", Ikon: CircleDashed, renk: "text-primary" },
  { kod: "tam", Ikon: CheckCircle2, renk: "text-success-text" },
];

/** "1.250,50" · "1250,5" · "1250.5" · "1.000" (binlik) → sayı */
export const tutarCoz = (s: string) => {
  const t = s.replace(/[^\d.,-]/g, "");
  if (!t) return 0;
  let n: number;
  if (t.includes(",")) n = Number(t.replace(/\./g, "").replace(",", "."));
  else if ((t.match(/\./g) ?? []).length > 1 || /^\d{1,3}\.\d{3}$/.test(t)) n = Number(t.replace(/\./g, ""));
  else n = Number(t);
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
  const { hesaplar, varsayilan } = useOdemeHesaplari();
  const hesapId = deger.hesapId ?? varsayilan;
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
          <label className="col-span-full flex flex-col gap-1 text-xs font-medium text-foreground">
            {yon === "tahsilat" ? "Tahsilatın yatacağı hesap" : "Ödemenin çıkacağı hesap"}
            <HesapSecici hesaplar={hesaplar} value={hesapId} onChange={(id) => onChange({ ...deger, hesapId: id })} yon={yon} />
          </label>
        </div>
      ) : null}
    </div>
  );
}
