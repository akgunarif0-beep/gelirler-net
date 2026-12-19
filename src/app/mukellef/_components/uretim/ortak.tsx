"use client";

import { useMemo, useState } from "react";
import { useMukellefStore } from "@/lib/mukellef-store";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "../stok/StokKartiEkle";
import { GIDER_LISTESI_STORE_KEY, SEED_GIDERLER } from "../gider/GiderEkle";
import {
  ALIS_FATURALARI_KEY,
  IS_EMIRLERI_KEY,
  IS_MERKEZLERI_KEY,
  RECETELER_KEY,
  baglamOlustur,
} from "@/lib/uretim";
import { cn } from "@/lib/utils";
import { kartaYaz, sonrakiStokKodu, type UrunKarti } from "@/lib/urun-karti";
import type { MukellefStoreValue } from "@/lib/mukellef-store";

export const BOS_SATIR: Record<string, string>[] = [];

/** Üretim ekranlarının ortak verisi: stok kartları, iş merkezleri, reçeteler,
 * iş emirleri, alış faturaları ve giderler — hepsi canlı panel verisinden. */
export function useUretimVerisi() {
  const store = useMukellefStore();
  const stokSeed = useMemo(() => buildSeedStokRows(), []);
  const stok = store?.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed) ?? stokSeed;
  const merkezSatirlari = store?.getExtraRows(IS_MERKEZLERI_KEY, BOS_SATIR) ?? BOS_SATIR;
  const receteSatirlari = store?.getExtraRows(RECETELER_KEY, BOS_SATIR) ?? BOS_SATIR;
  const emirSatirlari = store?.getExtraRows(IS_EMIRLERI_KEY, BOS_SATIR) ?? BOS_SATIR;
  const alis = store?.getDocumentRows(ALIS_FATURALARI_KEY) ?? BOS_SATIR;
  const giderler = store?.getExtraRows(GIDER_LISTESI_STORE_KEY, SEED_GIDERLER) ?? BOS_SATIR;
  const baglam = useMemo(
    () => baglamOlustur(stok, merkezSatirlari, receteSatirlari, alis),
    [stok, merkezSatirlari, receteSatirlari, alis],
  );
  return { store, stokSeed, stok, merkezSatirlari, receteSatirlari, emirSatirlari, giderler, baglam };
}

let kartSayac = 0;
/** Reçetede adı yazılan ama stok kartı olmayan bir hammadde / mamul için
 * stok takibi açık, fiyatı sonradan girilecek bir kart açar. */
export function hizliKartOlustur(
  store: MukellefStoreValue,
  stok: Record<string, string>[],
  stokSeed: Record<string, string>[],
  ad: string,
  birim: string,
  alisFiyati = 0,
): string {
  const kart: UrunKarti = {
    tur: "Ürün",
    kod: sonrakiStokKodu(stok, "Ürün"),
    ad: ad.trim(),
    barkod: "",
    kategori: "",
    marka: "",
    birim: birim || "Adet",
    gtip: "",
    alisFiyati,
    alisKdv: 20,
    satisFiyati: 0,
    satisKdv: 20,
    maliyetKalemleri: [],
    stokTakibi: true,
    stokMiktari: 0,
    kritikStok: 0,
    depo: "Merkez Depo",
    aktif: true,
    notlar: "Üretim reçetesinden oluşturuldu.",
  };
  const rowId = `stok-${Date.now()}-${++kartSayac}`;
  store.addExtraRow(STOK_LISTESI_STORE_KEY, { __rowId: rowId, ...kartaYaz(kart) }, stokSeed);
  return rowId;
}

const sayiCozGirdi = (t: string) => {
  const s = t.replace(/\s/g, "");
  if (!s) return 0;
  const v = s.includes(",") ? Number(s.replace(/\./g, "").replace(",", ".")) : Number(s);
  return Number.isFinite(v) ? v : 0;
};
const sayiYazGirdi = (v: number) => (v ? String(Math.round(v * 10000) / 10000).replace(".", ",") : "");

/** Türkçe ondalık (virgül) kabul eden sayı kutusu. */
export function SayiGirdi({
  value,
  onChange,
  className,
  placeholder = "0",
  sonEk,
  ariaLabel,
}: {
  value: number;
  onChange: (v: number) => void;
  className?: string;
  placeholder?: string;
  sonEk?: string;
  ariaLabel?: string;
}) {
  const [metin, setMetin] = useState(() => sayiYazGirdi(value));
  const [son, setSon] = useState(value);
  if (value !== son) {
    setSon(value);
    if (sayiCozGirdi(metin) !== value) setMetin(sayiYazGirdi(value));
  }
  return (
    <div className={cn("relative", className)}>
      <input
        inputMode="decimal"
        aria-label={ariaLabel}
        value={metin}
        placeholder={placeholder}
        onChange={(e) => {
          const t = e.target.value.replace(/[^\d.,-]/g, "");
          setMetin(t);
          const v = sayiCozGirdi(t);
          setSon(v);
          onChange(v);
        }}
        className={cn(
          "w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-right text-sm tabular-nums outline-none focus:border-primary",
          sonEk && "pr-9",
        )}
      />
      {sonEk ? (
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-muted-text">{sonEk}</span>
      ) : null}
    </div>
  );
}

export function Alan({
  etiket,
  ipucu,
  children,
  className,
}: {
  etiket: string;
  ipucu?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1", className)}>
      <span className="text-xs font-semibold text-foreground/80">{etiket}</span>
      {children}
      {ipucu ? <span className="text-[11px] leading-snug text-muted-text">{ipucu}</span> : null}
    </label>
  );
}

export function BosDurum({ baslik, aciklama, children }: { baslik: string; aciklama: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card px-6 py-10 text-center">
      <span className="text-sm font-semibold text-foreground">{baslik}</span>
      <span className="max-w-md text-xs leading-relaxed text-muted-text">{aciklama}</span>
      {children ? <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div> : null}
    </div>
  );
}

/** Maliyet dağılımını yatay yığılmış çubukla gösterir. */
export const MALIYET_RENKLERI = {
  malzeme: "#2563EB",
  fire: "#93C5FD",
  iscilik: "#059669",
  makine: "#D97706",
  ek: "#7C3AED",
  gug: "#64748B",
} as const;

export function DagilimCubugu({ parcalar }: { parcalar: { ad: string; deger: number; renk: string }[] }) {
  const toplam = parcalar.reduce((t, p) => t + Math.max(0, p.deger), 0);
  if (!(toplam > 0)) return <div className="h-2.5 w-full rounded-full bg-muted-bg" />;
  return (
    <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted-bg">
      {parcalar
        .filter((p) => p.deger > 0)
        .map((p) => (
          <div
            key={p.ad}
            title={`${p.ad}: %${((p.deger / toplam) * 100).toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`}
            style={{ width: `${(p.deger / toplam) * 100}%`, background: p.renk }}
          />
        ))}
    </div>
  );
}

export const yuzde = (v: number | null, b = 1) =>
  v == null || !Number.isFinite(v)
    ? "—"
    : `${v < 0 ? "-" : ""}%${Math.abs(v).toLocaleString("tr-TR", { maximumFractionDigits: b, minimumFractionDigits: 0 })}`;
