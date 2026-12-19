"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FileDown, MessageCircle, Pencil, Plus, Search, StickyNote, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { sablonDoldur, waAc, waNumara } from "@/lib/whatsapp";
import { useWhatsApp } from "../settings/WhatsAppAyarlari";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import { CARI_LISTESI_STORE_KEY, NOT_SINIRI, buildSeedCariRows, cariDuzenleLinki } from "./CariEkle";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const CARI_LISTESI_COLUMNS = [
  { key: "Cari Kodu", label: "C.Kodu" },
  { key: "Cari Ünvan", label: "Cari Adı" },
  { key: "Bakiye", label: "Bakiye" },
  { key: "İskonto Oranı", label: "İskonto" },
];

const DISA_AKTARIM_COLUMNS = [...CARI_LISTESI_COLUMNS, { key: "Notlar", label: "Notlar" }];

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
        (r["Vergi/TC Kimlik No"] ?? "").toLowerCase().includes(q) ||
        (r.Notlar ?? "").toLowerCase().includes(q)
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

  const [notCari, setNotCari] = useState<Record<string, string> | null>(null);
  const [notTaslak, setNotTaslak] = useState("");
  const notAc = (r: Record<string, string>) => {
    setNotCari(r);
    setNotTaslak(r.Notlar ?? "");
  };
  const notKaydet = () => {
    if (!notCari) return;
    store?.updateExtraRow(CARI_LISTESI_STORE_KEY, notCari.__rowId, { Notlar: notTaslak.trim() }, seed);
    store?.pushToast(notTaslak.trim() ? "Cari notu kaydedildi." : "Cari notu silindi.", "success");
    setNotCari(null);
  };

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
    downloadCsv("cari-listesi.csv", filtered, DISA_AKTARIM_COLUMNS);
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

      <YatayKaydirma>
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
                      {r.Notlar ? (
                        <button
                          type="button"
                          onClick={() => notAc(r)}
                          title={r.Notlar}
                          className="mt-0.5 flex max-w-[280px] items-center gap-1 text-left text-[11px] text-amber-700 hover:underline"
                        >
                          <StickyNote size={11} className="shrink-0" />
                          <span className="truncate">{r.Notlar}</span>
                        </button>
                      ) : null}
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
                        <button
                          type="button"
                          onClick={() => notAc(r)}
                          aria-label="Not"
                          title={r.Notlar ? "Notu görüntüle / düzenle" : "Not ekle"}
                          className={`flex h-7 w-7 items-center justify-center rounded-lg hover:bg-amber-50 hover:text-amber-700 ${r.Notlar ? "text-amber-600" : "text-muted-text"}`}
                        >
                          <StickyNote size={14} />
                        </button>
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
      </YatayKaydirma>
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-4 text-xs text-muted-text">
        <span>Toplam {filtered.length} kayıt.</span>
        <span className="flex flex-wrap gap-3 font-semibold">
          <span className="text-success">TL Alacak: {tl(toplamlar.alacak)} ₺</span>
          <span className="text-destructive-text">TL Borç: {tl(toplamlar.borc)} ₺</span>
        </span>
      </div>
      {notCari ? (
        <Modal title={`Not — ${notCari["Cari Ünvan"]}`} onClose={() => setNotCari(null)}>
          <div className="flex flex-col gap-2">
            <textarea
              value={notTaslak}
              onChange={(e) => setNotTaslak(e.target.value.slice(0, NOT_SINIRI))}
              rows={7}
              placeholder="Cari hakkında notunuz…"
              className={inputClass}
              autoFocus
            />
            <span className="self-end text-[11px] text-muted-text">
              {notTaslak.length} / {NOT_SINIRI}
            </span>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setNotCari(null)} className={secondaryButtonClass}>
                Vazgeç
              </button>
              <button type="button" onClick={notKaydet} className={primaryButtonClass}>
                Kaydet
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </Card>
  );
}
