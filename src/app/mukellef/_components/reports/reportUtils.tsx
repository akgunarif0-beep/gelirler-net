"use client";

import { useKaliciSayi } from "@/lib/kalici-tercih";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Download } from "lucide-react";
import { downloadCsv } from "@/lib/utils";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

export function seededRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
}

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50];

/** Paginated data table with an Excel/CSV export button — shared by every
 * Raporlar page so pagination/export behaves identically across reports. */
export function ReportTable({
  columns,
  rows,
  fileBaseName,
  pageSize = 10,
}: {
  columns: { key: string; label: string }[];
  rows: Record<string, string>[];
  fileBaseName: string;
  pageSize?: number;
}) {
  const [page, setPage] = useState(1);
  const [size, setSize] = useKaliciSayi(`sayfa-boyutu:rapor:${fileBaseName}`, pageSize, PAGE_SIZE_OPTIONS);

  const totalPages = Math.max(1, Math.ceil(rows.length / size));
  const pageRows = useMemo(() => {
    const start = (page - 1) * size;
    return rows.slice(start, start + size);
  }, [rows, page, size]);

  const goto = (p: number) => setPage(Math.min(Math.max(1, p), totalPages));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-text">{rows.length} kayıt</span>
        <button
          type="button"
          onClick={() => downloadCsv(`${fileBaseName}.csv`, rows, columns)}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
        >
          <Download size={13} />
          Excel&apos;e Aktar
        </button>
      </div>
      <YatayKaydirma className="rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              {columns.map((c) => (
                <th key={c.key} className="whitespace-nowrap px-4 py-2.5">
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center text-muted-text">
                  Kayıt bulunamadı.
                </td>
              </tr>
            ) : (
              pageRows.map((row, i) => (
                <tr key={i} className="border-t border-border">
                  {columns.map((c) => (
                    <td key={c.key} className="whitespace-nowrap px-4 py-2.5 text-foreground">
                      {row[c.key] ?? "—"}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </YatayKaydirma>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs text-muted-text">
          Sayfa boyutu
          <select
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-border bg-background px-2 py-1 text-xs outline-none focus:border-primary"
          >
            {PAGE_SIZE_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => goto(1)} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg" aria-label="İlk sayfa">
            <ChevronsLeft size={14} />
          </button>
          <button type="button" onClick={() => goto(page - 1)} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg" aria-label="Önceki sayfa">
            <ChevronLeft size={14} />
          </button>
          <span className="px-2 text-xs font-medium text-foreground">
            Sayfa {page} / {totalPages}
          </span>
          <button type="button" onClick={() => goto(page + 1)} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg" aria-label="Sonraki sayfa">
            <ChevronRight size={14} />
          </button>
          <button type="button" onClick={() => goto(totalPages)} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg" aria-label="Son sayfa">
            <ChevronsRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
