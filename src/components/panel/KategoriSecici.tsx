"use client";

import { useMemo } from "react";
import { useMukellefStore } from "@/lib/mukellef-store";
import {
  GELIR_GIDER_KATEGORI_KEY,
  buildSeedGelirGiderKategorileri,
  kategoriSecenekleri,
} from "@/lib/gelir-gider-kategori";

/** Gelir veya gider kategori ağacından girintili seçim kutusu. */
export function KategoriSecici({
  tur,
  value,
  onChange,
  className,
  bosEtiket = "Kategori seçin",
}: {
  tur: "Gelir" | "Gider";
  value: string;
  onChange: (v: string) => void;
  className?: string;
  bosEtiket?: string;
}) {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedGelirGiderKategorileri(), []);
  const rows = store?.getExtraRows(GELIR_GIDER_KATEGORI_KEY, seed) ?? seed;
  const secenekler = useMemo(() => kategoriSecenekleri(rows, tur), [rows, tur]);
  const listede = !value || secenekler.some((s) => s.ad === value);
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={className}>
      <option value="">{bosEtiket}</option>
      {!listede ? <option value={value}>{value}</option> : null}
      {secenekler.map((s) => (
        <option key={s.yol} value={s.ad}>
          {`${"   ".repeat(s.derinlik)}${s.derinlik ? "└ " : ""}${s.ad}${s.kod ? ` (${s.kod})` : ""}`}
        </option>
      ))}
    </select>
  );
}
