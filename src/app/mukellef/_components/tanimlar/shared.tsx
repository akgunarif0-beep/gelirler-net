"use client";

/**
 * Shared building blocks for the "Tanımlar" (Definitions) section's 10
 * sub-pages. Kept in one place so the color-coded tag pattern (Filtreler,
 * Proje Tanımları) and the master-detail list pattern (Filtreler, E-Belge
 * Seri No Tanımları) stay visually consistent across pages.
 */

export interface ColorSwatch {
  label: string;
  bg: string;
  fg: string;
}

export const COLOR_PALETTE: ColorSwatch[] = [
  { label: "Mavi", bg: "#DBEAFE", fg: "#1E40AF" },
  { label: "Yeşil", bg: "#D1FAE5", fg: "#047857" },
  { label: "Turuncu", bg: "#FFEDD5", fg: "#C2410C" },
  { label: "Mor", bg: "#EDE9FE", fg: "#7C3AED" },
  { label: "Pembe", bg: "#FCE7F3", fg: "#BE185D" },
  { label: "Kırmızı", bg: "#FEE2E2", fg: "#B91C1C" },
  { label: "Sarı", bg: "#FEF9C3", fg: "#A16207" },
  { label: "Gri", bg: "#F1F5F9", fg: "#475569" },
];

export function ColorSwatchPicker({
  value,
  onChange,
}: {
  value: ColorSwatch;
  onChange: (swatch: ColorSwatch) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {COLOR_PALETTE.map((c) => {
        const active = c.bg === value.bg && c.fg === value.fg;
        return (
          <button
            key={c.label}
            type="button"
            title={c.label}
            onClick={() => onChange(c)}
            style={{ background: c.bg, color: c.fg }}
            className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold transition-shadow ${
              active ? "ring-2 ring-primary ring-offset-2 ring-offset-card" : ""
            }`}
          >
            {c.label[0]}
          </button>
        );
      })}
    </div>
  );
}

export function ColorTagPill({ label, swatch }: { label: string; swatch: ColorSwatch }) {
  return (
    <span
      style={{ background: swatch.bg, color: swatch.fg }}
      className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold"
    >
      {label}
    </span>
  );
}

export interface GibVergiKodu {
  kod: string;
  ad: string;
  oran: number;
}

/** GİB (Gelir İdaresi Başkanlığı) vergi kodu kataloğu — demo amaçlı sabit
 * liste; canlı entegrasyonda GİB'in resmi kod listesinden çekilecektir. */
export const GIB_VERGI_KODLARI: GibVergiKodu[] = [
  { kod: "0015", ad: "KDV %20", oran: 20 },
  { kod: "0059", ad: "KDV %10", oran: 10 },
  { kod: "9077", ad: "KDV %1", oran: 1 },
  { kod: "9015", ad: "KDV %0 (İstisna)", oran: 0 },
  { kod: "4171", ad: "Stopaj %20", oran: 20 },
  { kod: "4147", ad: "Stopaj %15", oran: 15 },
  { kod: "4131", ad: "Stopaj %10", oran: 10 },
  { kod: "4157", ad: "Stopaj %5", oran: 5 },
  { kod: "0021", ad: "Damga Vergisi", oran: 0.948 },
  { kod: "4080", ad: "ÖTV (I Sayılı Liste)", oran: 0 },
  { kod: "4081", ad: "ÖTV (II Sayılı Liste)", oran: 0 },
  { kod: "4082", ad: "ÖTV (III Sayılı Liste)", oran: 0 },
  { kod: "4083", ad: "ÖTV (IV Sayılı Liste)", oran: 0 },
  { kod: "9944", ad: "Konaklama Vergisi %0 (Diplomatik İstisna)", oran: 0 },
  { kod: "9944", ad: "Konaklama Vergisi %1", oran: 1 },
  { kod: "9944", ad: "Konaklama Vergisi %2", oran: 2 },
  { kod: "0072", ad: "BSMV", oran: 5 },
  { kod: "0058", ad: "Kaynak Kullanımını Destekleme Fonu", oran: 3 },
  { kod: "9060", ad: "Özel İletişim Vergisi", oran: 25 },
  { kod: "3067", ad: "Şans Oyunları Vergisi", oran: 20 },
  { kod: "0003", ad: "Belediye Gelirleri", oran: 0 },
  { kod: "9061", ad: "Dijital Hizmet Vergisi", oran: 7.5 },
];

export function avatarColorFor(seed: string): ColorSwatch {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return COLOR_PALETTE[hash % COLOR_PALETTE.length];
}

export const inputClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

export const primaryButtonClass =
  "flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]";

export const secondaryButtonClass =
  "flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted-bg";
