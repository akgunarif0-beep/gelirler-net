import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function formatCurrency(value: number) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("tr-TR").format(value);
}

/** Builds and downloads a real CSV file in the browser from tabular mock
 * data — no backend involved. UTF-8 BOM keeps Turkish characters intact
 * when the file is opened in Excel. */
export function downloadCsv(
  filename: string,
  rows: Record<string, string>[],
  columns: { key: string; label: string }[],
) {
  const escape = (value: string) => `"${(value ?? "").replace(/"/g, '""')}"`;
  const header = columns.map((c) => escape(c.label)).join(",");
  const body = rows
    .map((row) => columns.map((c) => escape(row[c.key] ?? "")).join(","))
    .join("\n");
  const csv = `﻿${header}\n${body}`;
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Downloads a real placeholder text file in the browser for a mock
 * document row (e.g. a shared PDF that has no real backing file yet).
 * Genuine browser download, not a fake/no-op click. */
export function downloadStub(filename: string, title: string, note: string) {
  const stemName = filename.replace(/\.[^.]+$/, "") || filename;
  const content = `${title}\n${"=".repeat(title.length)}\n\n${note}\n`;
  const blob = new Blob([content], { type: "text/plain;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${stemName}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/** Türkçe metni büyük harfe çevirirken küçük noktalı "i" harfinin yanlışlıkla
 * noktasız "I"ya dönüşmesini (JS'in locale'siz toUpperCase() davranışı)
 * önler — örn. "Vergi".toUpperCase() === "VERGI" (hatalı) yerine "VERGİ". */
export function trUpper(value: string) {
  return value.toLocaleUpperCase("tr-TR");
}

export function formatDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}
