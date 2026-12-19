"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CircleCheck, CircleX, Download, Palette, Pencil, FileDown, FileCheck, FileText, Mail, MessageCircle, Plus, Search, Trash2 } from "lucide-react";
import { sablonDoldur, waAc } from "@/lib/whatsapp";
import { useWhatsApp } from "../settings/WhatsAppAyarlari";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { CARI_STORE_KEY, useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import { TEKLIF_LISTESI_STORE_KEY } from "./TeklifOlustur";
import { teklifPdfAc, useTeklifTasarim } from "./teklif-ortak";
import { TeklifTasarimModal } from "./TeklifTasarimi";
import type { TeklifVerisi } from "@/lib/teklif";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

function teklifVerisi(row: Record<string, string>): TeklifVerisi | null {
  if (!row.Veri) return null;
  try {
    return JSON.parse(row.Veri) as TeklifVerisi;
  } catch {
    return null;
  }
}

/** Robom.com incelemesinde görülen "Teklif ve Proforma" e-posta onay akışının
 * gerçekçi simülasyonu: bu demo ortamında gerçek bir e-posta gönderilmez /
 * müşteri tarafında gerçek bir onay sayfası yoktur. "Onay Linki Gönder"
 * tıklandığında, müşterinin e-postasındaki onay sayfasını temsil eden bir
 * önizleme modalı açılır; buradaki Onayla/Reddet butonları müşterinin
 * vereceği yanıtı simüle eder ve Teklif Listesi'ndeki Durum alanını günceller. */
const TEKLIF_ONAY_AKISI_NOTU =
  "Demo/Simülasyon: Bu ortamda gerçek bir e-posta gönderilmez. Aşağıdaki önizleme, müşterinizin e-postasında göreceği onay sayfasını temsil eder — Onayla/Reddet seçimini müşteri adına siz yapıyorsunuz.";

const TEKLIF_LISTESI_COLUMNS = [
  { key: "Tarih", label: "Tarih" },
  { key: "Teklif No", label: "Teklif No" },
  { key: "Cari Hesap", label: "Cari Hesap" },
  { key: "Vade Tarihi Görünen", label: "Vade Tarihi" },
  { key: "Tutar", label: "Tutar" },
  { key: "Durum", label: "Durum" },
];

function vadeDurumu(iso: string): { text: string; destructive: boolean } | null {
  if (!iso || iso === "—") return null;
  const vade = new Date(iso);
  if (Number.isNaN(vade.getTime())) return null;
  const now = new Date();
  const diffMs = vade.getTime() - now.getTime();
  const diffGun = Math.round(diffMs / (1000 * 60 * 60 * 24));
  if (diffGun < 0) return { text: `Teklif vade süresi ${Math.abs(diffGun)} gün geçti.`, destructive: true };
  if (diffGun === 0) return { text: "Teklif bugün vadesi doluyor.", destructive: true };
  return { text: `Vade tarihine ${diffGun} gün var.`, destructive: false };
}

function parseTutar(tutar: string): number {
  const cleaned = (tutar ?? "").replace(/[^0-9.,]/g, "").replace(/\./g, "").replace(",", ".");
  const n = parseFloat(cleaned);
  return Number.isNaN(n) ? 0 : n;
}

export function TeklifListesi() {
  const store = useMukellefStore();
  const [tasarim] = useTeklifTasarim();
  const seed = useMemo(() => [], []);
  const rows = store?.getExtraRows(TEKLIF_LISTESI_STORE_KEY, seed) ?? seed;
  const [query, setQuery] = useState("");
  const [onayModalRowId, setOnayModalRowId] = useState<string | null>(null);
  const [tasarimAcik, setTasarimAcik] = useState(false);

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (r["Teklif No"] ?? "").toLowerCase().includes(q) ||
        (r["Cari Hesap"] ?? "").toLowerCase().includes(q),
    );
  }, [rows, query]);

  const toplamTutar = useMemo(() => filtered.reduce((sum, r) => sum + parseTutar(r.Tutar ?? ""), 0), [filtered]);

  const sil = (rowId: string) => store?.deleteExtraRow(TEKLIF_LISTESI_STORE_KEY, rowId, seed);

  const { ayar: waAyar, firma: waFirma } = useWhatsApp();
  /** Teklifi müşterinin cep telefonuna WhatsApp mesajı olarak hazırlar. */
  const whatsappGonder = (r: Record<string, string>, veri: TeklifVerisi) => {
    const cari = (store?.getExtraRows(CARI_STORE_KEY, []) ?? []).find((c) => c["Cari Ünvan"] === veri.musteri.unvan);
    const gsm = [cari?.GSM, veri.musteri.telefon, cari?.Telefon].find((t) => t && t !== "—") ?? "";
    const vade = new Date(veri.vadeTarihi);
    waAc(
      gsm,
      sablonDoldur(waAyar.teklifSablonu, {
        cari: veri.musteri.yetkili || veri.musteri.unvan,
        firma: veri.veren?.unvan || waFirma,
        teklifNo: veri.teklifNo,
        tutar: r.Tutar,
        gecerlilik: Number.isNaN(vade.getTime()) ? "" : vade.toLocaleDateString("tr-TR"),
      }),
    );
    if (!gsm) store?.pushToast("Müşterinin telefonu kayıtlı değil; WhatsApp'ta kişiyi siz seçin.", "info");
  };

  const onayModalRow = rows.find((r) => r.__rowId === onayModalRowId) ?? null;

  const musteriYanitla = (rowId: string, durum: "Onaylandı" | "Reddedildi") => {
    store?.updateExtraRow(TEKLIF_LISTESI_STORE_KEY, rowId, { Durum: durum }, seed);
    const row = rows.find((r) => r.__rowId === rowId);
    store?.pushToast(
      durum === "Onaylandı"
        ? `${row?.["Cari Hesap"] ?? "Müşteri"} teklifi onayladı — proforma/faturaya dönüştürebilirsiniz.`
        : `${row?.["Cari Hesap"] ?? "Müşteri"} teklifi reddetti.`,
      durum === "Onaylandı" ? "success" : "destructive",
    );
    setOnayModalRowId(null);
  };

  const faturayaDonustur = (rowId: string) => {
    store?.updateExtraRow(TEKLIF_LISTESI_STORE_KEY, rowId, { Durum: "Faturalandı" }, seed);
    store?.pushToast(
      "Teklif faturalandı olarak işaretlendi (demo ortamında ayrı bir satış faturası kaydı oluşturulmaz).",
      "success",
    );
  };

  const exportNow = () => {
    downloadCsv("teklif-listesi.csv", filtered, TEKLIF_LISTESI_COLUMNS);
    store?.pushToast(`${filtered.length} teklif kaydı dışa aktarıldı.`, "success");
  };

  return (
    <>
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Teklif Listesi</h3>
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
          <button
            type="button"
            onClick={() => setTasarimAcik(true)}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <Palette size={13} />
            Teklif Tasarımı / Logo
          </button>
          <Link
            href="/mukellef/teklif/teklif-olustur"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            <Plus size={13} />
            Teklif Oluştur
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5">
        <div className="relative flex-1 min-w-[260px] max-w-[460px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari Kodu, Ünvan veya Yetkili Adı"
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
      </div>

      <YatayKaydirma>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              {TEKLIF_LISTESI_COLUMNS.map((c) => (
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
                <td colSpan={TEKLIF_LISTESI_COLUMNS.length + 1} className="px-4 py-10 text-center text-sm text-muted-text">
                  Teklif Kaydı Bulunamadı!
                </td>
              </tr>
            ) : (
              filtered.map((r) => {
                const durum = vadeDurumu(r["Vade Tarihi"] ?? "");
                return (
                  <tr key={r.__rowId} className="border-t border-border">
                    <td className="px-4 py-2.5 text-muted-text">{r.Tarih}</td>
                    <td className="px-4 py-2.5 font-medium text-foreground">{r["Teklif No"]}</td>
                    <td className="max-w-[220px] truncate px-4 py-2.5 text-foreground">{r["Cari Hesap"]}</td>
                    <td className="px-4 py-2.5 text-muted-text">
                      <div>{r["Vade Tarihi Görünen"]}</div>
                      {durum ? (
                        <div className={`mt-0.5 flex items-center gap-1 text-[11px] ${durum.destructive ? "text-destructive-text" : "text-success"}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${durum.destructive ? "bg-destructive-text" : "bg-success"}`} />
                          {durum.text}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-2.5 text-foreground">{r.Tutar}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={r.Durum ?? "Onay Bekliyor"} />
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {(r.Durum ?? "Onay Bekliyor") === "Onay Bekliyor" ? (
                          <button
                            type="button"
                            onClick={() => setOnayModalRowId(r.__rowId!)}
                            className="flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#1B3696]"
                          >
                            <Mail size={12} />
                            Onay Linki Gönder
                          </button>
                        ) : null}
                        {r.Durum === "Onaylandı" ? (
                          <button
                            type="button"
                            onClick={() => faturayaDonustur(r.__rowId!)}
                            className="flex items-center gap-1 rounded-lg bg-success px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#047857]"
                          >
                            <FileCheck size={12} />
                            Faturaya Dönüştür
                          </button>
                        ) : null}
                        {(() => {
                          const veri = teklifVerisi(r);
                          if (!veri) return null;
                          return (
                            <>
                              <Link
                                href={`/mukellef/teklif/teklif-olustur?duzenle=${encodeURIComponent(r.__rowId!)}`}
                                title="Teklifi düzenle"
                                className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                              >
                                <Pencil size={12} />
                                Düzenle
                              </Link>
                              <button
                                type="button"
                                onClick={() => void teklifPdfAc(veri, tasarim, store)}
                                title="Teklifi PDF olarak görüntüle / yazdır"
                                className="flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
                              >
                                <FileText size={12} />
                                PDF
                              </button>
                              <button
                                type="button"
                                onClick={() => whatsappGonder(r, veri)}
                                aria-label="WhatsApp ile gönder"
                                title="WhatsApp ile gönder (PDF'i indirip sohbete ekleyebilirsiniz)"
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#15803D] hover:bg-[#DCFCE7]"
                              >
                                <MessageCircle size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void teklifPdfAc(veri, tasarim, store, true)}
                                aria-label="PDF indir"
                                title="PDF indir"
                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-foreground"
                              >
                                <Download size={14} />
                              </button>
                            </>
                          );
                        })()}
                        <button
                          type="button"
                          onClick={() => sil(r.__rowId)}
                          aria-label="Sil"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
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
      <div className="flex items-center justify-between px-5 pb-4 text-xs text-muted-text">
        <span>Toplam {filtered.length} kayıt.</span>
        {filtered.length > 0 ? (
          <span className="font-semibold text-foreground">
            Toplam: {toplamTutar.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
          </span>
        ) : null}
      </div>
    </Card>

    {tasarimAcik ? <TeklifTasarimModal onClose={() => setTasarimAcik(false)} /> : null}
    {onayModalRow ? (
      <Modal
        title="Müşteri Onay Sayfası (Demo Önizleme)"
        onClose={() => setOnayModalRowId(null)}
      >
        <div className="flex flex-col gap-3.5">
          <p className="text-xs text-muted-text">{TEKLIF_ONAY_AKISI_NOTU}</p>
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-muted-bg/60 p-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-text">Teklif No</span>
              <span className="font-semibold text-foreground">{onayModalRow["Teklif No"]}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-text">Müşteri</span>
              <span className="font-semibold text-foreground">{onayModalRow["Cari Hesap"]}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-text">Vade Tarihi</span>
              <span className="font-semibold text-foreground">{onayModalRow["Vade Tarihi Görünen"]}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-2">
              <span className="font-bold text-foreground">Toplam</span>
              <span className="font-bold text-primary">{onayModalRow.Tutar}</span>
            </div>
          </div>
          <p className="text-xs text-muted-text">
            Müşteriniz e-postasındaki bu teklifi inceleyip aşağıdaki seçeneklerden birini tıklıyor:
          </p>
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={() => musteriYanitla(onayModalRow.__rowId!, "Onaylandı")}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-success px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857]"
            >
              <CircleCheck size={14} />
              Teklifi Onayla
            </button>
            <button
              type="button"
              onClick={() => musteriYanitla(onayModalRow.__rowId!, "Reddedildi")}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-destructive px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C]"
            >
              <CircleX size={14} />
              Teklifi Reddet
            </button>
          </div>
        </div>
      </Modal>
    ) : null}
    </>
  );
}
