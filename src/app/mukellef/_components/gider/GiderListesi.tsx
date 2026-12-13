"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FileDown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { KategoriSecici } from "@/components/panel/KategoriSecici";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import { GIDER_LISTESI_STORE_KEY, SEED_GIDERLER, giderDuzenleLinki } from "./GiderEkle";

const GIDER_LISTESI_COLUMNS = [
  { key: "Tarih", label: "Tarih" },
  { key: "Fiş No", label: "Fiş No" },
  { key: "Cari", label: "Cari" },
  { key: "Açıklama", label: "Açıklama" },
  { key: "Ödeme", label: "Ödeme" },
  { key: "Tutar", label: "Tutar" },
  { key: "Bakiye", label: "Bakiye" },
  { key: "Kategori", label: "Kategori" },
];

const DURUM_FILTRELERI = ["Tümü", "Ödenecek", "Gecikmiş", "Ödendi"] as const;

/** "Ödenecek" bir giderin ödeme tarihi geçtiyse "Gecikmiş" sayılır. */
function giderDurumu(r: Record<string, string>): "Ödendi" | "Ödenecek" | "Gecikmiş" {
  if (r.Ödeme === "Ödendi") return "Ödendi";
  const m = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(r["Ödeme Tarihi"] ?? "");
  if (m) {
    const vade = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    const bugun = new Date();
    bugun.setHours(0, 0, 0, 0);
    if (vade < bugun) return "Gecikmiş";
  }
  return "Ödenecek";
}

export function GiderListesi() {
  const store = useMukellefStore();
  const seed = useMemo(() => SEED_GIDERLER, []);
  const rows = store?.getExtraRows(GIDER_LISTESI_STORE_KEY, seed) ?? seed;
  const [query, setQuery] = useState("");
  const [durumFiltre, setDurumFiltre] = useState<(typeof DURUM_FILTRELERI)[number]>("Tümü");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (durumFiltre !== "Tümü" && giderDurumu(r) !== durumFiltre) return false;
      if (!q) return true;
      return (
        (r["Fiş No"] ?? "").toLowerCase().includes(q) ||
        (r["Açıklama"] ?? "").toLowerCase().includes(q) ||
        (r.Cari ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, query, durumFiltre]);

  const sayilar = useMemo(() => {
    const m: Record<string, number> = { Tümü: rows.length, Ödenecek: 0, Gecikmiş: 0, Ödendi: 0 };
    for (const r of rows) m[giderDurumu(r)]++;
    return m;
  }, [rows]);

  /** Ödendi ↔ Ödenecek; bakiye ve ödeme tarihi birlikte güncellenir. */
  const durumDegistir = (r: Record<string, string>) => {
    const odendi = r.Ödeme === "Ödendi";
    store?.updateExtraRow(
      GIDER_LISTESI_STORE_KEY,
      r.__rowId,
      odendi
        ? { Ödeme: "Ödenecek", Bakiye: r.Tutar }
        : { Ödeme: "Ödendi", Bakiye: "0,00 ₺", "Ödeme Tarihi": new Date().toLocaleDateString("tr-TR") },
      seed,
    );
    store?.pushToast(odendi ? "Gider ödenecek olarak işaretlendi." : "Gider ödendi olarak işaretlendi.", "success");
  };

  const sil = (rowId: string) => store?.deleteExtraRow(GIDER_LISTESI_STORE_KEY, rowId, seed);

  const exportNow = () => {
    downloadCsv("gider-listesi.csv", filtered, GIDER_LISTESI_COLUMNS);
    store?.pushToast(`${filtered.length} gider kaydı dışa aktarıldı.`, "success");
  };

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Gider Listesi</h3>
        <Link
          href="/mukellef/gider/gider-ekle"
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Plus size={13} />
          Gider Oluştur
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5">
        <div className="relative flex-1 min-w-[220px] max-w-[420px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Fiş No, cari veya gider açıklaması"
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <button
          type="button"
          onClick={exportNow}
          aria-label="Excel'e aktar"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-success hover:bg-success-bg"
          title="Excel'e aktar"
        >
          <FileDown size={16} />
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 px-5">
        {DURUM_FILTRELERI.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDurumFiltre(d)}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              durumFiltre === d
                ? d === "Gecikmiş"
                  ? "border-destructive bg-destructive-bg text-destructive-text"
                  : "border-primary bg-primary/10 text-primary"
                : "border-border text-muted-text hover:border-primary hover:text-foreground"
            }`}
          >
            {d} <span className="font-normal">({sayilar[d] ?? 0})</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col divide-y divide-border">
        {filtered.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-text">Kayıtlı gider bulunamadı.</p>
        ) : (
          filtered.map((r) => (
            <div key={r.__rowId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-muted-bg/50">
              <div className="flex flex-col gap-0.5">
                <span className="text-[11px] font-semibold text-muted-text">Gider Tarihi: {r.Tarih}</span>
                <span className="text-sm font-medium text-foreground">{r.Cari}</span>
                <span className="text-xs text-muted-text">{r["Açıklama"]}</span>
                <span className="text-[11px] text-muted-text">Fiş No: {r["Fiş No"]}</span>
                <KategoriSecici
                  tur="Gider"
                  value={r.Kategori && r.Kategori !== "—" ? r.Kategori : ""}
                  onChange={(v) => store?.updateExtraRow(GIDER_LISTESI_STORE_KEY, r.__rowId, { Kategori: v || "—" }, seed)}
                  bosEtiket="Kategori atanmamış"
                  className="mt-1 w-56 max-w-full rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground outline-none focus:border-primary"
                />
              </div>
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-end gap-0.5">
                  <span className="text-sm font-bold text-foreground">{r.Tutar}</span>
                  <span className={`text-xs font-semibold ${r.Bakiye === "0,00 ₺" ? "text-success-text" : "text-destructive-text"}`}>
                    Kalan {r.Bakiye}
                  </span>
                  <span className="text-[11px] text-muted-text">Ödeme Tarihi: {r["Ödeme Tarihi"]}</span>
                </div>
                <button
                  type="button"
                  onClick={() => durumDegistir(r)}
                  title={r.Ödeme === "Ödendi" ? "Ödenecek olarak işaretle" : "Ödendi olarak işaretle"}
                >
                  <Badge tone={giderDurumu(r) === "Ödendi" ? "success" : giderDurumu(r) === "Gecikmiş" ? "destructive" : "warning"}>
                    {giderDurumu(r)}
                  </Badge>
                </button>
                <Link
                  href={giderDuzenleLinki(r.__rowId)}
                  aria-label="Düzenle"
                  title="Düzenle"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
                >
                  <Pencil size={14} />
                </Link>
                <button
                  type="button"
                  onClick={() => sil(r.__rowId)}
                  aria-label="Sil"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="h-1" />
    </Card>
  );
}
