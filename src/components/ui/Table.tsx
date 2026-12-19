"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { StatusBadge } from "./Badge";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

export interface TableColumn {
  key: string;
  label: string;
}

export function DataTable({
  columns,
  rows,
  searchable,
  searchPlaceholder = "Ara...",
  renderRowActions,
  onRowClick,
  activeRowKey,
  rowKey,
  emptyMessage = "Kayıt bulunamadı.",
}: {
  columns: (string | TableColumn)[];
  rows: Record<string, string>[];
  searchable?: boolean;
  searchPlaceholder?: string;
  renderRowActions?: (row: Record<string, string>, index: number) => React.ReactNode;
  onRowClick?: (row: Record<string, string>, index: number) => void;
  activeRowKey?: string;
  rowKey?: (row: Record<string, string>, index: number) => string;
  emptyMessage?: string;
}) {
  const [query, setQuery] = useState("");
  const cols: TableColumn[] = columns.map((c) =>
    typeof c === "string" ? { key: c, label: c } : c,
  );

  const filteredRows = useMemo(() => {
    if (!searchable || !query.trim()) return rows;
    const q = query.trim().toLowerCase();
    return rows.filter((row) =>
      Object.values(row).some((value) => value?.toLowerCase().includes(q)),
    );
  }, [rows, query, searchable]);

  return (
    <div className="flex flex-col gap-3">
      {searchable ? (
        <div className="relative w-full max-w-[320px]">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
      ) : null}
      <YatayKaydirma className="rounded-xl border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted-bg">
              {cols.map((col) => (
                <th
                  key={col.key}
                  className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text"
                >
                  {col.label}
                </th>
              ))}
              {renderRowActions ? (
                <th className="sabit-sag whitespace-nowrap bg-muted-bg px-4 py-2.5 text-right text-xs font-semibold text-muted-text">
                  İşlem
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td
                  colSpan={cols.length + (renderRowActions ? 1 : 0)}
                  className="px-4 py-8 text-center text-sm text-muted-text"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              filteredRows.map((row, i) => {
                const key = rowKey ? rowKey(row, i) : String(i);
                const isActive = activeRowKey != null && activeRowKey === key;
                return (
                  <tr
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row, i) : undefined}
                    className={`group border-t border-border last:rounded-b-xl ${
                      onRowClick ? "cursor-pointer" : ""
                    } ${isActive ? "bg-[#EFF6FF]" : "hover:bg-muted-bg/60"}`}
                  >
                    {cols.map((col) => {
                      const value = row[col.key] ?? "—";
                      const isStatus = /durum/i.test(col.key);
                      return (
                        <td
                          key={col.key}
                          className="whitespace-nowrap px-4 py-2.5 text-foreground"
                        >
                          {isStatus ? (
                            <StatusBadge status={value} />
                          ) : value.length > 34 ? (
                            <span className="block max-w-[260px] truncate" title={value}>
                              {value}
                            </span>
                          ) : (
                            value
                          )}
                        </td>
                      );
                    })}
                    {renderRowActions ? (
                      <td
                        className={`sabit-sag whitespace-nowrap px-4 py-2.5 text-right ${
                          isActive ? "bg-[#EFF6FF]" : "bg-card group-hover:bg-[#f7f9fe]"
                        }`}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          {renderRowActions(row, i)}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </YatayKaydirma>
    </div>
  );
}
