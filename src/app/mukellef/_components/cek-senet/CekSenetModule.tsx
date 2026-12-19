"use client";

import { useMemo, useState } from "react";
import { FileDown, Plus, Search, Trash2, X, Pencil } from "lucide-react";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import { CARI_LISTESI_STORE_KEY, buildSeedCariRows } from "../cari/CariEkle";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import {
  BANKA_OPTIONS,
  DURUM_OPTIONS,
  PARA_BIRIMI_OPTIONS,
  formatTl,
  labelFor,
  parseDdMmYyyy,
  type CekSenetKind,
} from "./shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

interface Kayit {
  [key: string]: string;
  __rowId: string;
  Tip: "Giriş" | "Çıkış";
  Numara: string;
  Müşteri: string;
  "Fatura No": string;
  "Grup Kodu": string;
  "Özel Kod": string;
  "İşlem Tarihi": string;
  Tutar: string;
  "Para Birimi": string;
  Banka: string;
  "Vade Tarihi": string;
  "Bordro No": string;
  "Bordro Tarihi": string;
  Açıklama: string;
  Durum: string;
}

const LIST_COLUMNS = [
  { key: "Numara", label: "Numara" },
  { key: "Tip", label: "Tip" },
  { key: "Müşteri", label: "Müşteri/Tedarikçi" },
  { key: "Tutar", label: "Tutar" },
  { key: "Vade Tarihi", label: "Vade Tarihi" },
  { key: "Banka", label: "Banka" },
  { key: "Durum", label: "Durum" },
];

/** Müşteri/Tedarikçi > Cari Listesi'ndeki gerçek cari adları. */
function useCariAdlari() {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedCariRows(), []);
  const satirlar = store?.getExtraRows(CARI_LISTESI_STORE_KEY, seed) ?? seed;
  return useMemo(() => [...new Set(satirlar.map((r) => r["Cari Ünvan"]).filter(Boolean))], [satirlar]);
}

export function CekSenetModule({ kind }: { kind: CekSenetKind }) {
  const labels = labelFor(kind);
  const store = useMukellefStore();
  const seed = useMemo<Kayit[]>(() => [], []);
  const rows = useMemo(
    () => (store?.getExtraRows(labels.storeKey, seed) ?? seed) as Kayit[],
    [store, labels.storeKey, seed],
  );

  const [showForm, setShowForm] = useState(false);
  const cariAdlari = useCariAdlari();
  const musteriSecenekleri = useMemo(
    () =>
      [...new Set(rows.map((r) => r.Müşteri).filter((m) => m && m !== "—"))].sort((a, b) => a.localeCompare(b, "tr")),
    [rows],
  );

  const [query, setQuery] = useState("");
  const [musteriFilter, setMusteriFilter] = useState("");
  const [tipFilter, setTipFilter] = useState("");
  const [durumFilter, setDurumFilter] = useState("");
  const [vadeFrom, setVadeFrom] = useState("");
  const [vadeTo, setVadeTo] = useState("");
  const [islemFrom, setIslemFrom] = useState("");
  const [islemTo, setIslemTo] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const vadeFromDate = vadeFrom ? new Date(vadeFrom) : null;
    const vadeToDate = vadeTo ? new Date(vadeTo) : null;
    const islemFromDate = islemFrom ? new Date(islemFrom) : null;
    const islemToDate = islemTo ? new Date(islemTo) : null;

    return rows.filter((r) => {
      if (
        q &&
        !(
          r.Numara.toLowerCase().includes(q) ||
          r.Müşteri.toLowerCase().includes(q) ||
          r["Fatura No"].toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      if (musteriFilter && r.Müşteri !== musteriFilter) return false;
      if (tipFilter && r.Tip !== tipFilter) return false;
      if (durumFilter && r.Durum !== durumFilter) return false;

      const vade = parseDdMmYyyy(r["Vade Tarihi"]);
      if (vadeFromDate && vade && vade < vadeFromDate) return false;
      if (vadeToDate && vade && vade > vadeToDate) return false;

      const islem = parseDdMmYyyy(r["İşlem Tarihi"]);
      if (islemFromDate && islem && islem < islemFromDate) return false;
      if (islemToDate && islem && islem > islemToDate) return false;

      return true;
    });
  }, [rows, query, musteriFilter, tipFilter, durumFilter, vadeFrom, vadeTo, islemFrom, islemTo]);

  const clearFilters = () => {
    setQuery("");
    setMusteriFilter("");
    setTipFilter("");
    setDurumFilter("");
    setVadeFrom("");
    setVadeTo("");
    setIslemFrom("");
    setIslemTo("");
  };

  const activeFilterCount =
    [musteriFilter, tipFilter, durumFilter].filter(Boolean).length +
    (vadeFrom || vadeTo ? 1 : 0) +
    (islemFrom || islemTo ? 1 : 0);

  const sil = (rowId: string) => store?.deleteExtraRow(labels.storeKey, rowId, seed);
  const [duzenlenen, setDuzenlenen] = useState<Kayit | null>(null);
  const duzenlemeyiKaydet = (patch: Record<string, string>) => {
    if (!duzenlenen || !store) return;
    store.updateExtraRow(labels.storeKey, duzenlenen.__rowId, patch, seed);
    store.pushToast("Kayıt güncellendi.", "success");
    setDuzenlenen(null);
  };

  const exportNow = () => {
    downloadCsv(`${labels.storeKey.split("/")[1]}.csv`, filtered, LIST_COLUMNS);
    store?.pushToast(`${filtered.length} kayıt dışa aktarıldı.`, "success");
  };

  if (showForm) {
    return <CekSenetForm kind={kind} onCancel={() => setShowForm(false)} onSaved={() => setShowForm(false)} />;
  }

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">{labels.baslik}</h3>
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
          <button type="button" onClick={() => setShowForm(true)} className={primaryButtonClass}>
            <Plus size={13} />
            Yeni Ekle
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 px-5">
        <div className="relative w-full max-w-[240px]">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Numara, müşteri veya fatura no ara..."
            className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <select
          value={musteriFilter}
          onChange={(e) => setMusteriFilter(e.target.value)}
          className={`${inputClass} w-auto`}
        >
          <option value="">Müşteri (Tümü)</option>
          {musteriSecenekleri.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select value={tipFilter} onChange={(e) => setTipFilter(e.target.value)} className={`${inputClass} w-auto`}>
          <option value="">Tip (Tümü)</option>
          <option>Giriş</option>
          <option>Çıkış</option>
        </select>
        <select value={durumFilter} onChange={(e) => setDurumFilter(e.target.value)} className={`${inputClass} w-auto`}>
          <option value="">Durum (Tümü)</option>
          {DURUM_OPTIONS.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-xs text-muted-text">
          Vade
          <input
            type="date"
            value={vadeFrom}
            onChange={(e) => setVadeFrom(e.target.value)}
            className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
          />
          <span>–</span>
          <input
            type="date"
            value={vadeTo}
            onChange={(e) => setVadeTo(e.target.value)}
            className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
          />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-muted-text">
          İşlem
          <input
            type="date"
            value={islemFrom}
            onChange={(e) => setIslemFrom(e.target.value)}
            className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
          />
          <span>–</span>
          <input
            type="date"
            value={islemTo}
            onChange={(e) => setIslemTo(e.target.value)}
            className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
          />
        </label>
        {activeFilterCount > 0 || query ? (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-muted-text hover:text-destructive-text"
          >
            <X size={12} />
            Temizle
          </button>
        ) : null}
      </div>

      <YatayKaydirma>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              {LIST_COLUMNS.map((c) => (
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
                <td colSpan={LIST_COLUMNS.length + 1} className="px-4 py-10 text-center text-sm text-muted-text">
                  {rows.length === 0
                    ? `Henüz kayıtlı ${labels.tekil.toLowerCase()} yok.`
                    : "Filtrelere uyan kayıt bulunamadı."}
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.__rowId} className="border-t border-border">
                  <td className="px-4 py-2.5 font-medium text-foreground">{r.Numara}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r.Tip === "Giriş" ? "bg-success-bg text-success-text" : "bg-destructive-bg text-destructive-text"}`}
                    >
                      {r.Tip}
                    </span>
                  </td>
                  <td className="max-w-[220px] truncate px-4 py-2.5 text-foreground">{r.Müşteri}</td>
                  <td className="px-4 py-2.5 text-foreground">{r.Tutar}</td>
                  <td className="px-4 py-2.5 text-muted-text">{r["Vade Tarihi"]}</td>
                  <td className="px-4 py-2.5 text-muted-text">{r.Banka}</td>
                  <td className="px-4 py-2.5">
                    <span className="rounded-full bg-muted-bg px-2.5 py-1 text-xs font-semibold text-foreground/80">
                      {r.Durum}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setDuzenlenen(r)}
                        aria-label="Düzenle"
                        title="Düzenle"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
                      >
                        <Pencil size={14} />
                      </button>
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
              ))
            )}
          </tbody>
        </table>
      </YatayKaydirma>
      <div className="px-5 pb-4 text-xs text-muted-text">Toplam {filtered.length} kayıt.</div>
      {duzenlenen ? (
        <SatirDuzenleModal
          baslik="Kaydı Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Numara", label: labels.numaraLabel, zorunlu: true },
            { key: "Tip", label: "Tip", tur: "secim", secenekler: ["Giriş", "Çıkış"], zorunlu: true },
            { key: "Müşteri", label: "Müşteri/Tedarikçi", tur: "secim", secenekler: cariAdlari, zorunlu: true },
            { key: "Fatura No", label: "Fatura No" },
            { key: "İşlem Tarihi", label: "İşlem Tarihi", tur: "tarih", zorunlu: true },
            { key: "Vade Tarihi", label: "Vade Tarihi", tur: "tarih", zorunlu: true },
            { key: "Tutar", label: "Tutar", placeholder: "Ör. 12.500,00 ₺", zorunlu: true },
            { key: "Banka", label: "Banka", tur: "secim", secenekler: BANKA_OPTIONS },
            { key: "Durum", label: "Durum", tur: "secim", secenekler: DURUM_OPTIONS, zorunlu: true },
            { key: "Bordro No", label: "Bordro No" },
            { key: "Açıklama", label: "Açıklama", tur: "uzun" },
          ]}
          onKaydet={duzenlemeyiKaydet}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </Card>
  );
}

function CekSenetForm({ kind, onCancel, onSaved }: { kind: CekSenetKind; onCancel: () => void; onSaved: () => void }) {
  const labels = labelFor(kind);
  const store = useMukellefStore();
  const [tab, setTab] = useState<"Giriş" | "Çıkış">("Giriş");

  const [sirali, setSirali] = useState(false);
  const [devir, setDevir] = useState(false);
  const [muhasebelesebilir, setMuhasebelesebilir] = useState(true);

  const [numara, setNumara] = useState("");
  const cariAdlari = useCariAdlari();
  const [musteri, setMusteri] = useState("");
  const [faturaNo, setFaturaNo] = useState("");
  const [grupKodu, setGrupKodu] = useState("");
  const [ozelKod, setOzelKod] = useState("");
  const [islemTarihi, setIslemTarihi] = useState("2026-09-23");
  const [tutar, setTutar] = useState("");
  const [paraBirimi, setParaBirimi] = useState(PARA_BIRIMI_OPTIONS[0]);
  const [banka, setBanka] = useState(BANKA_OPTIONS[0]);
  const [vadeTarihi, setVadeTarihi] = useState("2026-10-23");
  const [bordroNo, setBordroNo] = useState("");
  const [bordroTarihi, setBordroTarihi] = useState("");
  const [aciklama, setAciklama] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const tutarSayi = Number(tutar);
    if (!numara.trim()) {
      store?.pushToast(`Lütfen ${labels.numaraLabel.toLowerCase()} girin.`, "destructive");
      return;
    }
    if (!tutarSayi || tutarSayi <= 0) {
      store?.pushToast("Lütfen geçerli bir tutar girin.", "destructive");
      return;
    }
    if (!musteri) {
      store?.pushToast("Lütfen müşteri/tedarikçi seçin.", "destructive");
      return;
    }
    store?.addExtraRow(
      labels.storeKey,
      {
        __rowId: `${kind}-${Date.now()}`,
        Tip: tab,
        Numara: numara.trim(),
        Müşteri: musteri,
        "Fatura No": faturaNo.trim() || "—",
        "Grup Kodu": grupKodu.trim() || "—",
        "Özel Kod": ozelKod.trim() || "—",
        "İşlem Tarihi": new Date(islemTarihi).toLocaleDateString("tr-TR"),
        Tutar:
          paraBirimi === "TRY"
            ? formatTl(tutarSayi)
            : `${tutarSayi.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ${paraBirimi}`,
        "Para Birimi": paraBirimi,
        Banka: banka,
        "Vade Tarihi": new Date(vadeTarihi).toLocaleDateString("tr-TR"),
        "Bordro No": bordroNo.trim() || "—",
        "Bordro Tarihi": bordroTarihi ? new Date(bordroTarihi).toLocaleDateString("tr-TR") : "—",
        Açıklama: aciklama.trim(),
        Durum: "Portföyde",
      },
      [],
    );
    store?.pushToast(`${labels.tekil} kaydı oluşturuldu.`, "success");
    onSaved();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-4 p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border px-5 pt-4">
          <h3 className="pb-3 text-sm font-bold text-foreground">{labels.yeniBaslik}</h3>
          <div className="flex gap-1 pb-2">
            {(["Giriş", "Çıkış"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === t ? "bg-primary text-white" : "bg-muted-bg text-muted-text hover:text-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-6 px-5">
          <div className="flex items-center gap-2.5">
            <Toggle checked={sirali} onChange={() => setSirali((v) => !v)} label={labels.siraliBaslik} />
            <span className="text-xs font-medium text-foreground">{labels.siraliBaslik}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Toggle checked={devir} onChange={() => setDevir((v) => !v)} label={labels.devirBaslik} />
            <span className="text-xs font-medium text-foreground">{labels.devirBaslik}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <Toggle
              checked={muhasebelesebilir}
              onChange={() => setMuhasebelesebilir((v) => !v)}
              label="Muhasebeleşebilir mi"
            />
            <span className="text-xs font-medium text-foreground">Muhasebeleşebilir mi</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 px-5 pb-5 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">
              {labels.numaraLabel} <span className="text-destructive-text">*</span>
            </span>
            <input value={numara} onChange={(e) => setNumara(e.target.value)} required className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Müşteri/Tedarikçi</span>
            <select value={musteri} onChange={(e) => setMusteri(e.target.value)} className={inputClass}>
              <option value="">{cariAdlari.length ? "Cari seçin" : "Önce Müşteri/Tedarikçi ekleyin"}</option>
              {cariAdlari.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Fatura No</span>
            <input value={faturaNo} onChange={(e) => setFaturaNo(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Grup Kodu</span>
            <input value={grupKodu} onChange={(e) => setGrupKodu(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Özel Kod</span>
            <input value={ozelKod} onChange={(e) => setOzelKod(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">İşlem Tarihi</span>
            <input
              type="date"
              value={islemTarihi}
              onChange={(e) => setIslemTarihi(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">
              Tutar <span className="text-destructive-text">*</span>
            </span>
            <input
              type="number"
              min={0}
              step={0.01}
              value={tutar}
              onChange={(e) => setTutar(e.target.value)}
              required
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Para Birimi</span>
            <select value={paraBirimi} onChange={(e) => setParaBirimi(e.target.value)} className={inputClass}>
              {PARA_BIRIMI_OPTIONS.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Banka</span>
            <select value={banka} onChange={(e) => setBanka(e.target.value)} className={inputClass}>
              {BANKA_OPTIONS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Vade Tarihi</span>
            <input
              type="date"
              value={vadeTarihi}
              onChange={(e) => setVadeTarihi(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Bordro Numarası</span>
            <input value={bordroNo} onChange={(e) => setBordroNo(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Bordro Tarihi</span>
            <input
              type="date"
              value={bordroTarihi}
              onChange={(e) => setBordroTarihi(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-2 lg:col-span-3">
            <span className="font-medium text-foreground">Açıklama</span>
            <input value={aciklama} onChange={(e) => setAciklama(e.target.value)} className={inputClass} />
          </label>
        </div>
      </Card>

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className={secondaryButtonClass}>
          Vazgeç
        </button>
        <button type="submit" className={primaryButtonClass}>
          Kaydet
        </button>
      </div>
    </form>
  );
}
