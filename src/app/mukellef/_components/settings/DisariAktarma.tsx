"use client";

import { useMemo, useState } from "react";
import { FileDown, FileText, Package, Plus, Trash2, Users2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import { buildFaturaXml, downloadFaturaPdf, downloadXml, type InvoiceExportRow } from "@/lib/export-utils";
import { genericModuleRows, mukellefler } from "@/lib/mock-data";
import type { CariSecenek } from "@/lib/mukellef-store";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

/* ------------------------------------------------------------------ */
/*  Cari Dışarı Aktarma                                                */
/* ------------------------------------------------------------------ */

const CARI_COLUMNS = [
  { key: "Ünvan", label: "Ünvan" },
  { key: "Vergi No", label: "Vergi No" },
  { key: "Tip", label: "Tip" },
  { key: "Şehir", label: "Şehir" },
  { key: "Telefon", label: "Telefon" },
  { key: "Bakiye", label: "Bakiye" },
];

function buildCariRows(tip: string, demo: boolean, cariler: CariSecenek[]) {
  if (!demo) {
    const gercek = cariler.map((c) => ({
      Ünvan: c.name,
      "Vergi No": c.vkn || "—",
      Şehir: "—",
      Telefon: "—",
      Bakiye: c.bakiye || "—",
      Tip: c.kartTipi.includes("Tedarikçi") && !c.kartTipi.includes("Müşteri") ? "Tedarikçi" : "Müşteri",
    }));
    return tip === "Tümü" ? gercek : gercek.filter((r) => r.Tip === tip);
  }
  const rows = genericModuleRows("disari-aktarma-cari", ["Ünvan", "Vergi No", "Şehir", "Telefon", "Bakiye"], mukellefler.length).map(
    (r, i) => ({
      ...r,
      Ünvan: mukellefler[i]?.name ?? r["Ünvan"],
      Tip: i % 2 === 0 ? "Müşteri" : "Tedarikçi",
    }),
  );
  if (tip === "Tümü") return rows;
  return rows.filter((r) => r.Tip === tip);
}

function CariDisariAktarma() {
  const store = useMukellefStore();
  const [tip, setTip] = useState("Tümü");
  const [format, setFormat] = useState<"Excel" | "CSV">("Excel");

  const demo = store?.demo ?? true;
  const cariler = store?.cariler;
  const rows = useMemo(() => buildCariRows(tip, demo, cariler ?? []), [tip, demo, cariler]);

  const exportNow = () => {
    downloadCsv(`cari-disari-aktarma.${format === "Excel" ? "xlsx.csv" : "csv"}`, rows, CARI_COLUMNS);
    store?.pushToast(`${rows.length} cari kaydı dışa aktarıldı.`, "success");
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
          <Users2 size={16} />
        </div>
        <div className="flex flex-col">
          <h3 className="text-sm font-bold text-foreground">Cari Dışarı Aktarma</h3>
          <p className="text-xs text-muted-text">Müşteri ve tedarikçi kayıtlarınızı Excel/CSV olarak dışa aktarın.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Cari Tipi</span>
          <select
            value={tip}
            onChange={(e) => setTip(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            <option>Tümü</option>
            <option>Müşteri</option>
            <option>Tedarikçi</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Format</span>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as "Excel" | "CSV")}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            <option>Excel</option>
            <option>CSV</option>
          </select>
        </label>
        <span className="pb-2.5 text-xs text-muted-text">{rows.length} kayıt bulundu</span>
        <button
          type="button"
          onClick={exportNow}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <FileDown size={13} />
          Dışarı Aktar
        </button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Stok Dışarı Aktarma                                                */
/* ------------------------------------------------------------------ */

const STOK_COLUMNS = [
  { key: "Ürün Kodu", label: "Ürün Kodu" },
  { key: "Ürün Adı", label: "Ürün Adı" },
  { key: "Depo", label: "Depo" },
  { key: "Stok", label: "Stok" },
  { key: "Tutar", label: "Birim Fiyat" },
];

const DEPO_OPTIONS = ["Tümü", "Merkez Depo", "Şube Depo"];

function buildStokRows(depo: string, demo: boolean) {
  if (!demo) return [];
  const rows = genericModuleRows("disari-aktarma-stok", ["Ürün Kodu", "Ürün Adı", "Stok", "Tutar"], 24).map((r, i) => ({
    ...r,
    Depo: DEPO_OPTIONS[1 + (i % 2)],
  }));
  if (depo === "Tümü") return rows;
  return rows.filter((r) => r.Depo === depo);
}

function StokDisariAktarma() {
  const store = useMukellefStore();
  const [depo, setDepo] = useState("Tümü");
  const [format, setFormat] = useState<"Excel" | "CSV">("Excel");

  const demo = store?.demo ?? true;
  const rows = useMemo(() => buildStokRows(depo, demo), [depo, demo]);

  const exportNow = () => {
    downloadCsv(`stok-disari-aktarma.${format === "Excel" ? "xlsx.csv" : "csv"}`, rows, STOK_COLUMNS);
    store?.pushToast(`${rows.length} stok kaydı dışa aktarıldı.`, "success");
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
          <Package size={16} />
        </div>
        <div className="flex flex-col">
          <h3 className="text-sm font-bold text-foreground">Stok Dışarı Aktarma</h3>
          <p className="text-xs text-muted-text">Ürün/stok envanterinizi Excel/CSV olarak dışa aktarın.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Depo</span>
          <select
            value={depo}
            onChange={(e) => setDepo(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            {DEPO_OPTIONS.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Format</span>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value as "Excel" | "CSV")}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            <option>Excel</option>
            <option>CSV</option>
          </select>
        </label>
        <span className="pb-2.5 text-xs text-muted-text">{rows.length} kayıt bulundu</span>
        <button
          type="button"
          onClick={exportNow}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <FileDown size={13} />
          Dışarı Aktar
        </button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Fatura Dışarı Aktarma (XML / PDF)                                  */
/* ------------------------------------------------------------------ */

const FATURA_TURU_MODULES: Record<string, string> = {
  "Satış Faturası": "gelirler/satis-faturalari",
  "Alış Faturası": "giderler/alis-faturalari",
  "e-Fatura (Gelen)": "e-faturalar/gelen-e-faturalar",
  "e-Fatura (Giden)": "e-faturalar/giden-e-faturalar",
  "e-Arşiv Faturası": "e-arsiv-faturalari/giden-e-arsiv-faturalari",
};

function parseTrDate(value: string | undefined): Date | null {
  if (!value) return null;
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
  if (!m) return null;
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
}

function FaturaDisariAktarma() {
  const store = useMukellefStore();
  const [faturaTuru, setFaturaTuru] = useState("Satış Faturası");
  const [baslangic, setBaslangic] = useState("2026-09-01");
  const [bitis, setBitis] = useState("2026-09-22");
  const [format, setFormat] = useState<"XML" | "PDF">("XML");

  const rows = useMemo<InvoiceExportRow[]>(() => {
    const moduleKey = FATURA_TURU_MODULES[faturaTuru];
    const docRows = store?.getDocumentRows(moduleKey) ?? [];
    const start = baslangic ? new Date(baslangic) : null;
    const end = bitis ? new Date(bitis) : null;
    return docRows
      .filter((r) => {
        const d = parseTrDate(r.tarih);
        if (!d || !start || !end) return true;
        return d >= start && d <= end;
      })
      .map((r) => ({
        belgeNo: r.faturaNo ?? "—",
        taraf: r.musteri ?? r.musteriTedarikci ?? "—",
        tarih: r.tarih ?? "—",
        tutar: r.tutar ?? r.odenecekTutar ?? "—",
        durum: r.durum ?? "—",
      }));
  }, [faturaTuru, baslangic, bitis, store]);

  const exportNow = () => {
    if (rows.length === 0) {
      store?.pushToast("Seçilen aralıkta dışa aktarılacak fatura bulunamadı.", "destructive");
      return;
    }
    if (format === "XML") {
      const xml = buildFaturaXml(rows, faturaTuru, baslangic, bitis);
      downloadXml(`fatura-disari-aktarma-${baslangic}_${bitis}.xml`, xml);
    } else {
      downloadFaturaPdf(rows, faturaTuru, baslangic, bitis, `fatura-disari-aktarma-${baslangic}_${bitis}.pdf`);
    }
    store?.pushToast(`${rows.length} fatura ${format} olarak dışa aktarıldı.`, "success");
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
          <FileText size={16} />
        </div>
        <div className="flex flex-col">
          <h3 className="text-sm font-bold text-foreground">Fatura Dışarı Aktarma</h3>
          <p className="text-xs text-muted-text">Seçtiğiniz tarih aralığındaki faturaları XML veya PDF olarak indirin.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Fatura Türü</span>
          <select
            value={faturaTuru}
            onChange={(e) => setFaturaTuru(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            {Object.keys(FATURA_TURU_MODULES).map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Başlangıç Tarihi</span>
          <input
            type="date"
            value={baslangic}
            onChange={(e) => setBaslangic(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Bitiş Tarihi</span>
          <input
            type="date"
            value={bitis}
            onChange={(e) => setBitis(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <div className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Format</span>
          <div className="flex overflow-hidden rounded-lg border border-border">
            {(["XML", "PDF"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFormat(f)}
                className={`px-4 py-2 text-xs font-semibold transition-colors ${
                  format === f ? "bg-primary text-white" : "bg-card text-foreground/80 hover:bg-muted-bg"
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <span className="pb-2.5 text-xs text-muted-text">{rows.length} fatura bulundu</span>
        <button
          type="button"
          onClick={exportNow}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <FileDown size={13} />
          Dışarı Aktar
        </button>
      </div>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/*  Kayıtlı Şablonlar (toplu e-Belge aktarımı — önceden mevcut)        */
/* ------------------------------------------------------------------ */

interface Sablon {
  id: string;
  ad: string;
  belgeTuru: string;
  format: string;
  olusturmaTarihi: string;
}

const DEFAULT_SABLONLAR: Sablon[] = [
  { id: "s1", ad: "Aylık e-Fatura Dökümü", belgeTuru: "e-Fatura", format: "XML", olusturmaTarihi: "01.09.2026" },
  { id: "s2", ad: "e-Arşiv Mizan Aktarımı", belgeTuru: "e-Arşiv Faturası", format: "Excel", olusturmaTarihi: "15.08.2026" },
];

const BELGE_TURU_OPTIONS = ["e-Fatura", "e-Arşiv Faturası", "e-İrsaliye", "Gelir/Gider Faturaları"];
const FORMAT_OPTIONS = ["XML", "PDF", "Excel", "CSV"];

function KayitliSablonlar() {
  const store = useMukellefStore();
  const sablonlar = store?.disaAktarimSablonlari ?? DEFAULT_SABLONLAR;
  const [createOpen, setCreateOpen] = useState(false);
  const [draft, setDraft] = useState({ ad: "", belgeTuru: BELGE_TURU_OPTIONS[0], format: FORMAT_OPTIONS[0] });

  const removeSablon = (id: string) => {
    store?.deleteDisaAktarimSablonu(id);
    store?.pushToast("Şablon silindi.", "info");
  };

  const submitCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.ad.trim()) return;
    store?.addDisaAktarimSablonu({
      id: `s-${Date.now()}`,
      ad: draft.ad.trim(),
      belgeTuru: draft.belgeTuru,
      format: draft.format,
      olusturmaTarihi: "22.09.2026",
    });
    setCreateOpen(false);
    setDraft({ ad: "", belgeTuru: BELGE_TURU_OPTIONS[0], format: FORMAT_OPTIONS[0] });
    store?.pushToast("Yeni dışa aktarım şablonu oluşturuldu.", "success");
  };

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex items-center justify-between px-5 pt-4">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-bold text-foreground">Kayıtlı Şablonlar</h3>
          <p className="text-xs text-muted-text">Toplu e-Belge aktarımı için tekrar kullanılabilir şablonlar.</p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Plus size={13} />
          Yeni Şablon
        </button>
      </div>
      <YatayKaydirma>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              <th className="px-4 py-2.5">Şablon Adı</th>
              <th className="px-4 py-2.5">Belge Türü</th>
              <th className="px-4 py-2.5">Format</th>
              <th className="px-4 py-2.5">Oluşturma Tarihi</th>
              <th className="px-4 py-2.5 text-right">İşlem</th>
            </tr>
          </thead>
          <tbody>
            {sablonlar.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-text">
                  Kayıtlı şablon yok.
                </td>
              </tr>
            ) : (
              sablonlar.map((s) => (
                <tr key={s.id} className="border-t border-border">
                  <td className="px-4 py-2.5 font-medium text-foreground">{s.ad}</td>
                  <td className="px-4 py-2.5">{s.belgeTuru}</td>
                  <td className="px-4 py-2.5">{s.format}</td>
                  <td className="px-4 py-2.5 text-muted-text">{s.olusturmaTarihi}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => store?.pushToast(`${s.ad} dışa aktarıldı.`, "success")}
                        aria-label={`${s.ad} dışa aktar`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
                      >
                        <FileDown size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSablon(s.id)}
                        aria-label={`${s.ad} sil`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </YatayKaydirma>
      <div className="h-2" />

      {createOpen ? (
        <Modal title="Yeni Şablon" onClose={() => setCreateOpen(false)}>
          <form onSubmit={submitCreate} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Şablon Adı</span>
              <input
                value={draft.ad}
                onChange={(e) => setDraft((p) => ({ ...p, ad: e.target.value }))}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                required
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Belge Türü</span>
              <select
                value={draft.belgeTuru}
                onChange={(e) => setDraft((p) => ({ ...p, belgeTuru: e.target.value }))}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                {BELGE_TURU_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Format</span>
              <select
                value={draft.format}
                onChange={(e) => setDraft((p) => ({ ...p, format: e.target.value }))}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                {FORMAT_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <Plus size={14} />
              Şablonu Kaydet
            </button>
          </form>
        </Modal>
      ) : null}
    </Card>
  );
}

/* ------------------------------------------------------------------ */

export function DisariAktarmaTab() {
  return (
    <div className="flex flex-col gap-4">
      <CariDisariAktarma />
      <StokDisariAktarma />
      <FaturaDisariAktarma />
      <KayitliSablonlar />
    </div>
  );
}
