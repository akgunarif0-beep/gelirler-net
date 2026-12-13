"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FileDown, MessageCircle, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { sablonDoldur, waAc, waNumara } from "@/lib/whatsapp";
import { useWhatsApp } from "../settings/WhatsAppAyarlari";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import { CARI_LISTESI_STORE_KEY, buildSeedCariRows, cariDuzenleLinki } from "./CariEkle";

const CARI_LISTESI_COLUMNS = [
  { key: "Cari Kodu", label: "C.Kodu" },
  { key: "Cari Ünvan", label: "Cari Adı" },
  { key: "Bakiye", label: "Bakiye" },
  { key: "İskonto Oranı", label: "İskonto" },
];

export function CariListesi({ activeSlug = "musteriler" }: { activeSlug?: "musteriler" | "tedarikciler" }) {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedCariRows(), []);
  const rows = store?.getExtraRows(CARI_LISTESI_STORE_KEY, seed) ?? seed;
  const [query, setQuery] = useState("");

  const tipFiltre = activeSlug === "tedarikciler" ? "Tedarikçi" : "Müşteri";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      const kartTipiUyar = (r["Kart Tipi"] ?? "").includes(tipFiltre);
      if (!kartTipiUyar) return false;
      if (!q) return true;
      return (
        (r["Cari Kodu"] ?? "").toLowerCase().includes(q) ||
        (r["Cari Ünvan"] ?? "").toLowerCase().includes(q) ||
        (r.Yetkili ?? "").toLowerCase().includes(q) ||
        (r["Vergi/TC Kimlik No"] ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, query, tipFiltre]);

  const toplamlar = useMemo(() => {
    let alacak = 0;
    let borc = 0;
    for (const r of filtered) {
      const tutar = Number(r["Bakiye Sayi"] ?? 0) || 0;
      if (r["Bakiye Durum"] === "Alacağı Var") alacak += tutar;
      else if (r["Bakiye Durum"] === "Borcu Var") borc += tutar;
    }
    return { alacak, borc };
  }, [filtered]);

  const sil = (rowId: string) => store?.deleteExtraRow(CARI_LISTESI_STORE_KEY, rowId, seed);

  const { ayar: waAyar, firma: waFirma } = useWhatsApp();
  const cariTelefonu = (r: Record<string, string>) =>
    [r.GSM, r.Telefon].find((t) => t && t !== "—" && waNumara(t)) ?? "";
  /** Borçlu cariye ödeme hatırlatması, diğerlerine genel mesaj hazırlar. */
  const whatsappYaz = (r: Record<string, string>) => {
    const borclu = r["Bakiye Durum"] === "Borcu Var";
    waAc(
      cariTelefonu(r),
      sablonDoldur(borclu ? waAyar.hatirlatmaSablonu : waAyar.genelSablon, {
        cari: r.Yetkili && r.Yetkili !== "—" ? r.Yetkili : r["Cari Ünvan"],
        firma: waFirma,
        bakiye: (r.Bakiye ?? "").replace(/^\([AB]\)\s*-?/, ""),
      }),
    );
  };

  const exportNow = () => {
    downloadCsv("cari-listesi.csv", filtered, CARI_LISTESI_COLUMNS);
    store?.pushToast(`${filtered.length} cari kaydı dışa aktarıldı.`, "success");
  };

  const tl = (n: number) =>
    n.toLocaleString("tr-TR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Cari Liste</h3>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportNow}
            aria-label="Excel'e aktar"
            className="flex h-9 w-9 items-center justify-center rounded-lg text-success hover:bg-success-bg"
            title="Excel'e aktar"
          >
            <FileDown size={16} />
          </button>
          <Link
            href="/mukellef/musteri-tedarikci/cari-ekle"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            <Plus size={13} />
            Cari Ekle
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5">
        <div className="relative flex-1 min-w-[260px] max-w-[460px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari Kodu, Ünvan, Yetkili Adı, Vergi veya TC Kimlik No"
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              {CARI_LISTESI_COLUMNS.map((c) => (
                <th key={c.key} className="px-4 py-2.5">
                  {c.label}
                </th>
              ))}
              <th className="px-4 py-2.5 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td
                  colSpan={CARI_LISTESI_COLUMNS.length + 1}
                  className="px-4 py-10 text-center text-sm text-muted-text"
                >
                  Cari Kaydı Bulunamadı!
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const bakiyeTone =
                  r["Bakiye Durum"] === "Borcu Var"
                    ? "text-destructive-text"
                    : r["Bakiye Durum"] === "Alacağı Var"
                      ? "text-success"
                      : "text-muted-text";
                return (
                  <tr key={r.__rowId} className="border-t border-border">
                    <td className="px-4 py-2.5 font-medium text-foreground">{r["Cari Kodu"]}</td>
                    <td className="px-4 py-2.5">
                      <Link
                        href={cariDuzenleLinki(r.__rowId)}
                        className="block max-w-[280px] truncate font-medium text-foreground hover:text-primary hover:underline"
                      >
                        {r["Cari Ünvan"]}
                      </Link>
                      <div className="text-xs text-muted-text">{r.Yetkili}</div>
                    </td>
                    <td className={`px-4 py-2.5 font-semibold ${bakiyeTone}`}>{r.Bakiye}</td>
                    <td className="px-4 py-2.5 text-muted-text">{r["İskonto Oranı"] ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center justify-end gap-1">
                        {cariTelefonu(r) ? (
                          <button
                            type="button"
                            onClick={() => whatsappYaz(r)}
                            aria-label="WhatsApp'tan yaz"
                            title={r["Bakiye Durum"] === "Borcu Var" ? "WhatsApp ile ödeme hatırlatması" : "WhatsApp'tan yaz"}
                            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#15803D] hover:bg-[#DCFCE7]"
                          >
                            <MessageCircle size={14} />
                          </button>
                        ) : null}
                        <Link
                          href={cariDuzenleLinki(r.__rowId)}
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
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4 text-xs text-muted-text">
        <span>Toplam {filtered.length} kayıt.</span>
        <span className="flex flex-wrap gap-3 font-semibold">
          <span className="text-success">TL Alacak: {tl(toplamlar.alacak)} ₺</span>
          <span className="text-destructive-text">TL Borç: {tl(toplamlar.borc)} ₺</span>
        </span>
      </div>
    </Card>
  );
}
