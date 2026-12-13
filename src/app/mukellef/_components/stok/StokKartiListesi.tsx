"use client";

import { useMemo, useState } from "react";
import { ArrowDownAZ, ArrowUpAZ, Minus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "./StokKartiEkle";
import { UrunKartiModal } from "./UrunKartiFormu";
import { STOK_HAREKETLERI_STORE_KEY } from "./DepoHareketleri";

const STOK_COLUMNS = [
  { key: "Stok Kodu", label: "Stok Kodu" },
  { key: "Stok Adı", label: "Stok Adı" },
  { key: "Kategori", label: "Kategori" },
  { key: "Birim", label: "Birim" },
  { key: "Stok Miktarı", label: "Stok Miktarı" },
  { key: "Satış Fiyatı", label: "Satış Fiyatı" },
];

type SortKey = "ad" | "miktar";

function yeniHareketId() {
  return `stok-hareket-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
}

export function StokKartiListesi() {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedStokRows(), []);
  const rows = store?.getExtraRows(STOK_LISTESI_STORE_KEY, seed) ?? seed;

  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("ad");
  const [sortAsc, setSortAsc] = useState(true);
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);

  const filtered = useMemo(() => {
    let list = rows;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      list = list.filter(
        (r) =>
          (r["Stok Adı"] ?? "").toLowerCase().includes(q) ||
          (r["Stok Kodu"] ?? "").toLowerCase().includes(q) ||
          (r["Barkod"] ?? "").toLowerCase().includes(q),
      );
    }
    const sorted = [...list].sort((a, b) => {
      if (sortKey === "miktar") {
        return (Number(a["Stok Miktarı"]) || 0) - (Number(b["Stok Miktarı"]) || 0);
      }
      return (a["Stok Adı"] ?? "").localeCompare(b["Stok Adı"] ?? "", "tr");
    });
    return sortAsc ? sorted : sorted.reverse();
  }, [rows, query, sortKey, sortAsc]);

  const adjustMiktar = (row: Record<string, string>, delta: number) => {
    if (row["Stok Takibi"] === "Hayır") return;
    const current = Number(row["Stok Miktarı"]) || 0;
    const next = Math.max(0, current + delta);
    if (next === current) return;
    store?.updateExtraRow(STOK_LISTESI_STORE_KEY, row.__rowId!, { "Stok Miktarı": String(next) }, seed);
    // Her miktar değişikliği depo hareketi olarak kaydedilir (iz sürülebilirlik)
    store?.addExtraRow(
      STOK_HAREKETLERI_STORE_KEY,
      {
        __rowId: yeniHareketId(),
        Tarih: new Date().toLocaleDateString("tr-TR"),
        "Hareket Türü": next > current ? "Giriş" : "Çıkış",
        Depo: row.Depo ?? "—",
        "Ürün Adı": row["Stok Adı"] ?? "—",
        Miktar: String(Math.abs(next - current)),
        "Belge No": "—",
        Açıklama: "Stok listesinden hızlı düzeltme",
      },
      [],
    );
  };

  const sil = (rowId: string) => store?.deleteExtraRow(STOK_LISTESI_STORE_KEY, rowId, seed);

  const exportNow = () => {
    downloadCsv("stok-karti-listesi.csv", filtered, STOK_COLUMNS);
    store?.pushToast(`${filtered.length} stok kartı dışa aktarıldı.`, "success");
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Stok Kartı Listesi</h3>
        <span className="text-xs text-muted-text">Toplam {filtered.length} kayıt.</span>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5">
        <div className="relative flex-1 min-w-[220px] max-w-[420px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Stok adı, kodu veya barkod ara..."
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <button
          type="button"
          onClick={() => toggleSort("ad")}
          className={`flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold ${
            sortKey === "ad" ? "border-primary text-primary" : "text-muted-text hover:bg-muted-bg"
          }`}
        >
          {sortAsc && sortKey === "ad" ? <ArrowDownAZ size={13} /> : <ArrowUpAZ size={13} />}
          Ada Göre
        </button>
        <button
          type="button"
          onClick={() => toggleSort("miktar")}
          className={`flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold ${
            sortKey === "miktar" ? "border-primary text-primary" : "text-muted-text hover:bg-muted-bg"
          }`}
        >
          {sortAsc && sortKey === "miktar" ? <ArrowDownAZ size={13} /> : <ArrowUpAZ size={13} />}
          Miktara Göre
        </button>
        <button
          type="button"
          onClick={exportNow}
          className="ml-auto rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-muted-text hover:bg-muted-bg"
        >
          Excel&apos;e Aktar
        </button>
      </div>

      <div className="flex flex-col divide-y divide-border">
        {filtered.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-text">Stok Kartı Bulunamadı.</p>
        ) : (
          filtered.map((r) => {
            const miktar = Number(r["Stok Miktarı"]) || 0;
            const kritik = Number(r["Kritik Stok"]) || 0;
            const dusuk = miktar <= kritik;
            return (
              <div key={r.__rowId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-muted-bg/50">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-semibold text-foreground">{r["Stok Adı"]}</span>
                  <span className="text-xs text-muted-text">
                    {r["Stok Kodu"]} · {r["Kategori"]}
                    {r["Marka"] && r["Marka"] !== "—" ? ` · ${r["Marka"]}` : ""}
                  </span>
                  <span className="text-xs text-muted-text">Satış: {r["Satış Fiyatı"]} · Alış: {r["Alış Fiyatı"]}</span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1.5 rounded-full border border-border bg-background px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => adjustMiktar(r, -1)}
                        aria-label="Miktarı azalt"
                        className="flex h-6 w-6 items-center justify-center rounded-full text-muted-text hover:bg-muted-bg"
                      >
                        <Minus size={13} />
                      </button>
                      <span className="w-8 text-center text-sm font-bold text-foreground">{miktar}</span>
                      <button
                        type="button"
                        onClick={() => adjustMiktar(r, 1)}
                        aria-label="Miktarı artır"
                        className="flex h-6 w-6 items-center justify-center rounded-full text-muted-text hover:bg-muted-bg"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                    <span className="text-[11px] text-muted-text">{r["Birim"]}</span>
                  </div>

                  {dusuk ? <Badge tone="warning">Kritik Stok</Badge> : <Badge tone="success">Yeterli</Badge>}
                  <button
                    type="button"
                    onClick={() => setDuzenlenen(r)}
                    aria-label="Düzenle"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => sil(r.__rowId!)}
                    aria-label="Sil"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
      <div className="h-1" />
      {duzenlenen ? <UrunKartiModal duzenlenen={duzenlenen} onClose={() => setDuzenlenen(null)} /> : null}
    </Card>
  );
}
