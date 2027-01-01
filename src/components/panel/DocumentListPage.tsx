"use client";

import { useKaliciDeger, useKaliciSayi } from "@/lib/kalici-tercih";
import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  Columns3,
  ChevronsLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  Eye,
  Trash2,
  Plus,
  FileSpreadsheet,
  FileText,
  FileDown,
  Printer,
  CheckCircle2,
  X,
  Pencil,
  ChevronDown,
} from "lucide-react";
import { PageHeading } from "@/components/ui/Card";
import { SubNavTabs } from "@/components/ui/SubNavTabs";
import { Modal } from "@/components/ui/Modal";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { OdemeHizliMenu } from "./OdemeHizliMenu";
import { BelgeNotHucresi, bagliFirmaCoz, belgeNotu } from "./BelgeNotHucresi";
import { SON_ODEME_HESABI_KEY, odemeHesabiniGeriAl, odemeKayitlariniYansit } from "@/lib/odeme-hesap";
import { STOK_YONU, belgeStokunuGuncelle } from "./belge-stok";
import { GECIKMIS, acikEtiketi, odemeDurumu, odemeEtiketi, odemeFiltreAciklamasi, odemeFiltresineUyar, odemeFiltreSecenekleri, odemeKayitlari, odemeTonu, odemeYonu, type OdemeKaydi, type OdemeKodu } from "@/lib/odeme-durumu";
import { downloadCsv, cn } from "@/lib/utils";
import { useMukellefStore } from "@/lib/mukellef-store";
import { buildDocRows, type DocumentModuleConfig } from "@/lib/document-modules";
import { viewBelgeAsPdf, downloadBelgelerPdf, printBelgelerPdf } from "@/lib/export-utils";
import { GelenFaturaKabulPaneli } from "@/app/mukellef/_components/e-faturalar/GelenFaturaKabulPaneli";
import { GelenIrsaliyeKabulPaneli } from "@/app/mukellef/_components/e-irsaliyeler/GelenIrsaliyeKabulPaneli";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50];
const tlKisa = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function parseDdMmYyyy(value: string): Date | null {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value ?? "");
  if (!m) return null;
  return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
}

function parseSortable(value: string): number | string {
  if (value == null) return "";
  const currency = value.match(/^₺([\d.]+),(\d{2})$/);
  if (currency) {
    return Number(currency[1].replace(/\./g, "")) + Number(currency[2]) / 100;
  }
  const date = parseDdMmYyyy(value);
  if (date) return date.getTime();
  const num = Number(value.replace(/\./g, "").replace(",", "."));
  if (!Number.isNaN(num) && value.trim() !== "" && /^[\d.,₺\s]+$/.test(value)) return num;
  return value.toLowerCase();
}

type ListeDurumu = {
  q: string;
  filtreler: Record<string, string>;
  tarihBas: string;
  tarihBit: string;
  siralama: { key: string; dir: "asc" | "desc" } | null;
  sayfa: number;
};
const BOS_LISTE_DURUMU: ListeDurumu = { q: "", filtreler: {}, tarihBas: "", tarihBit: "", siralama: null, sayfa: 1 };
/** Kayıtlı liste durumunu doğrular; eksik/bozuk alanlar varsayılana döner. */
function listeDurumuDuzelt(ham: unknown): ListeDurumu | null {
  if (!ham || typeof ham !== "object") return null;
  const h = ham as Record<string, unknown>;
  const metin = (v: unknown) => (typeof v === "string" ? v : "");
  const filtreler: Record<string, string> = {};
  if (h.filtreler && typeof h.filtreler === "object")
    for (const [k, v] of Object.entries(h.filtreler as Record<string, unknown>)) if (typeof v === "string" && v) filtreler[k] = v;
  const s = h.siralama as { key?: unknown; dir?: unknown } | null;
  const siralama = s && typeof s.key === "string" && (s.dir === "asc" || s.dir === "desc") ? { key: s.key, dir: s.dir as "asc" | "desc" } : null;
  const sayfa = Number.isInteger(h.sayfa) && (h.sayfa as number) > 0 ? (h.sayfa as number) : 1;
  return { q: metin(h.q), filtreler, tarihBas: metin(h.tarihBas), tarihBit: metin(h.tarihBit), siralama, sayfa };
}

const BOS_SATIRLAR: Record<string, string>[] = [];

/** Bu uzunluğu aşan hücre metni tek satırda kısaltılır; tamamı üzerine gelince görünür. */
const UZUN_METIN = 34;

export function DocumentListPage({
  config,
  title,
  subtitle,
  basePath,
  itemSlug,
  tabs,
}: {
  config: DocumentModuleConfig;
  title: string;
  subtitle?: string;
  basePath: string;
  itemSlug: string;
  tabs: { slug: string; label: string }[];
}) {
  const store = useMukellefStore();
  const odemeYon = odemeYonu(config.key);
  const hamRows = useMemo(
    () => store?.getDocumentRows(config.key) ?? buildDocRows(config.key, config.listColumns),
    [store, config],
  );
  // Ödeme/tahsilat durumu her gösterimde yeniden hesaplanır (vadesi geçenler "Gecikmiş").
  const rows = useMemo<Record<string, string>[]>(
    () => (odemeYon ? hamRows.map((r) => ({ ...r, odemeDurumu: odemeDurumu(r, odemeYon).etiket })) : hamRows),
    [hamRows, odemeYon],
  );
  const listColumns = useMemo(() => {
    if (!odemeYon) return config.listColumns;
    const kolon = { key: "odemeDurumu", label: odemeYon === "tahsilat" ? "Tahsilat Durumu" : "Ödeme Durumu" };
    const i = config.listColumns.findIndex((c) => c.key === "vadeTarihi");
    const kopya = [...config.listColumns];
    kopya.splice(i >= 0 ? i : kopya.length, 0, kolon);
    return kopya;
  }, [config.listColumns, odemeYon]);
  const odemeOzeti = useMemo(() => {
    if (!odemeYon) return null;
    let bekleyen = 0;
    let bekleyenAdet = 0;
    let geciken = 0;
    let gecikenAdet = 0;
    let kismiKalan = 0;
    let kismiOdenen = 0;
    let kismiAdet = 0;
    for (const r of hamRows) {
      const d = odemeDurumu(r, odemeYon);
      // Döviz faturalarında kalan tutar TL karşılığıyla toplanır.
      const kur = r.__doviz && r.__doviz !== "TRY" ? Number(r.__kur) || 1 : 1;
      bekleyen += d.kalan * kur;
      if (d.kalan > 0) bekleyenAdet++;
      if (d.gecikmis) {
        geciken += d.kalan * kur;
        gecikenAdet++;
      }
      if (d.kod === "kismi") {
        kismiKalan += d.kalan * kur;
        kismiOdenen += d.odenen * kur;
        kismiAdet++;
      }
    }
    return { bekleyen, bekleyenAdet, geciken, gecikenAdet, kismiKalan, kismiOdenen, kismiAdet };
  }, [hamRows, odemeYon]);
  // Tahsilat durumu filtresindeki her seçeneğin kaç belgeyi kapsadığı (menüde sağda gösterilir)
  const odemeFiltreSayilari = useMemo(() => {
    const m: Record<string, number> = {};
    if (!odemeYon) return m;
    for (const o of odemeFiltreSecenekleri(odemeYon)) m[o] = hamRows.filter((r) => odemeFiltresineUyar(r, odemeYon, o)).length;
    return m;
  }, [hamRows, odemeYon]);
  const [odemeMenu, setOdemeMenu] = useState<{ satir: Record<string, string>; hedef: HTMLElement } | null>(null);
  const odemeMenuKapat = useCallback(() => setOdemeMenu(null), []);
  /**
   * Belgenin tahsilat/ödeme kayıtlarını (taksitleri) kaydeder: her kayıt kendi hesabına ayrı hareket olarak
   * yansır, eski hareketler geri alınır. Kısmi ödemeler tamamlanana kadar "Kısmi Tahsil" olarak izlenir.
   */
  const odemeKaydet = (satir: Record<string, string>, kayitlar: OdemeKaydi[]) => {
    if (!odemeYon || !store) return;
    const onceki = odemeKayitlari(satir);
    const alanlar = odemeKayitlariniYansit(store, {
      belgeId: satir.__rowId,
      yon: odemeYon,
      toplam: Number(satir.__toplam) || 0,
      kayitlar,
      kur: satir.__doviz && satir.__doviz !== "TRY" ? Number(satir.__kur) || 1 : 1,
      belgeNo: satir.faturaNo ?? "",
      belgeTuru: config.docNoun,
      cari: satir.musteri ?? satir.musteriTedarikci ?? "",
    });
    const kod = alanlar.__odeme as OdemeKodu;
    const guncel = { ...alanlar, odemeDurumu: odemeEtiketi(kod, odemeYon) };
    store.updateDocumentRow(config.key, satir.__rowId, guncel);
    const eklenen = kayitlar.length > onceki.length ? kayitlar[kayitlar.length - 1] : null;
    if (eklenen?.hesapId) store.setOzelVeri(SON_ODEME_HESABI_KEY, () => eklenen.hesapId);
    const d = odemeDurumu({ ...satir, ...guncel }, odemeYon);
    const para = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    store.pushToast(
      `${satir.faturaNo ?? "Belge"}: ${odemeEtiketi(kod, odemeYon)}${kod === "kismi" ? ` · kalan ${para(d.kalan)}` : ""}${eklenen && alanlar.__odemeHesap ? ` · ${alanlar.__odemeHesap} hesabına işlendi` : ""}`,
      "success",
    );
    // Bir kayıt silindiyse menü güncel haliyle açık kalır; ekleme/temizlemede kapanır.
    if (kayitlar.length && kayitlar.length < onceki.length) setOdemeMenu((m) => (m ? { ...m, satir: { ...satir, ...guncel } } : m));
    else setOdemeMenu(null);
  };

  // Cari adının altındaki not satırı: belgenin notu, yoksa carinin bağlı olduğu firma/SMMM (cari kartının notlarından).
  const cariKolonu = config.listColumns.find((c) => c.key === "musteri" || c.key === "musteriTedarikci")?.key;
  const cariListesi = store?.getExtraRows("musteri-tedarikci/cari-listesi", BOS_SATIRLAR);
  const bagliFirma = useMemo(() => {
    const m = new Map<string, string>();
    for (const c of cariListesi ?? []) {
      const f = bagliFirmaCoz(c.Notlar);
      if (f && c["Cari Ünvan"]) m.set(c["Cari Ünvan"], f);
    }
    return m;
  }, [cariListesi]);
  const notKaydet = (satir: Record<string, string>, not: string) => {
    if (!store) return;
    let form = satir.__form;
    if (form) {
      try {
        form = JSON.stringify({ ...JSON.parse(form), notlar: not });
      } catch {
        /* form okunamazsa yalnızca kısa not güncellenir */
      }
    }
    store.updateDocumentRow(config.key, satir.__rowId, { __not: not, ...(form ? { __form: form } : {}) });
  };

  // Arama, filtreler, tarih aralığı, sıralama ve sayfa her liste için ayrı hatırlanır: bir kaydın durumunu
  // değiştirmek, sayfayı yenilemek ya da başka sayfaya gidip dönmek filtreyi sıfırlamaz; kullanıcı kendisi
  // değiştirene ya da "Filtreleri Temizle" diyene kadar kalır (bkz. lib/kalici-tercih.ts).
  const [listeDurumu, setListeDurumu] = useKaliciDeger<ListeDurumu>(`liste-durumu:${config.key}`, BOS_LISTE_DURUMU, listeDurumuDuzelt);
  const { q: query, filtreler: filterValues, tarihBas: dateFrom, tarihBit: dateTo, siralama: sort, sayfa: page } = listeDurumu;
  const setQuery = (q: string) => setListeDurumu((d) => ({ ...d, q }));
  const setFilterValues = (g: Record<string, string> | ((onceki: Record<string, string>) => Record<string, string>)) =>
    setListeDurumu((d) => ({ ...d, filtreler: typeof g === "function" ? g(d.filtreler) : g }));
  const setDateFrom = (tarihBas: string) => setListeDurumu((d) => ({ ...d, tarihBas }));
  const setDateTo = (tarihBit: string) => setListeDurumu((d) => ({ ...d, tarihBit }));
  const setSort = (g: ListeDurumu["siralama"] | ((onceki: ListeDurumu["siralama"]) => ListeDurumu["siralama"])) =>
    setListeDurumu((d) => ({ ...d, siralama: typeof g === "function" ? g(d.siralama) : g }));
  const setPage = (g: number | ((onceki: number) => number)) =>
    setListeDurumu((d) => ({ ...d, sayfa: typeof g === "function" ? g(d.sayfa) : g }));
  const [openPopover, setOpenPopover] = useState<string | null>(null);
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  // Satır sayısı her liste için ayrı hatırlanır (bkz. lib/kalici-tercih.ts)
  const [pageSize, setPageSize] = useKaliciSayi(`sayfa-boyutu:${config.key}`, 5, PAGE_SIZE_OPTIONS);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [viewRow, setViewRow] = useState<Record<string, string> | null>(null);

  const visibleColumns = listColumns.filter((c) => !hiddenCols.has(c.key));
  const dateFilter = config.filters.find((f) => f.type === "date-range");
  const selectFilters = useMemo(() => {
    const liste = config.filters
      .filter((f) => f.type === "select")
      .map((f) =>
        // Cari filtresi örnek isimler yerine listedeki gerçek cari adlarından oluşur.
        f.key === "musteri" || f.key === "musteriTedarikci"
          ? { ...f, options: [...new Set(hamRows.map((r) => r[f.key]).filter((v) => v && v !== "—"))].sort((a, b) => a.localeCompare(b, "tr")) }
          : f,
      );
    if (odemeYon) {
      liste.unshift({
        key: "odemeDurumu",
        label: odemeYon === "tahsilat" ? "Tahsilat Durumu" : "Ödeme Durumu",
        type: "select",
        options: odemeFiltreSecenekleri(odemeYon),
      });
    }
    return liste;
  }, [config.filters, hamRows, odemeYon]);

  const baglantiAktif = store?.eFaturaEntegrator?.aktif ?? false;
  const baglantiSaglayici = store?.eFaturaEntegrator?.saglayici ?? "";

  const filtered = useMemo(() => {
    let result = rows;
    if (query.trim()) {
      const q = query.trim().toLocaleLowerCase("tr-TR");
      // Fatura no'nun yanında cari adı ve not da aranır (ör. SMMM adına göre bulmak için)
      result = result.filter((r) =>
        [r[config.searchKey], cariKolonu ? r[cariKolonu] : "", belgeNotu(r), cariKolonu ? bagliFirma.get(r[cariKolonu] ?? "") : ""]
          .some((v) => (v ?? "").toLocaleLowerCase("tr-TR").includes(q)),
      );
    }
    for (const f of selectFilters) {
      const val = filterValues[f.key];
      if (!val) continue;
      if (f.key === "odemeDurumu" && odemeYon) result = result.filter((r) => odemeFiltresineUyar(r, odemeYon, val));
      else result = result.filter((r) => r[f.key] === val);
    }
    if (dateFilter && (dateFrom || dateTo)) {
      const from = dateFrom ? new Date(dateFrom) : null;
      const to = dateTo ? new Date(dateTo) : null;
      result = result.filter((r) => {
        const d = parseDdMmYyyy(r[dateFilter.key] ?? "");
        if (!d) return true;
        if (from && d < from) return false;
        if (to && d > to) return false;
        return true;
      });
    }
    return result;
  }, [rows, query, filterValues, dateFrom, dateTo, config, selectFilters, dateFilter, cariKolonu, bagliFirma, odemeYon]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = parseSortable(a[sort.key] ?? "");
      const bv = parseSortable(b[sort.key] ?? "");
      if (av < bv) return sort.dir === "asc" ? -1 : 1;
      if (av > bv) return sort.dir === "asc" ? 1 : -1;
      return 0;
    });
    return copy;
  }, [filtered, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageRows = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const activeFilterCount =
    Object.values(filterValues).filter(Boolean).length + (dateFrom || dateTo ? 1 : 0);

  const toggleSort = (key: string) => {
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, dir: "asc" };
      if (prev.dir === "asc") return { key, dir: "desc" };
      return null;
    });
  };

  const toggleSelectAll = () => {
    if (selected.size === pageRows.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(pageRows.map((r) => r.__rowId)));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const patchViewRow = (patch: Record<string, string>) => {
    if (!viewRow) return;
    store?.updateDocumentRow(config.key, viewRow.__rowId, patch);
    setViewRow((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  /** Silinen faturanın stok hareketleri geri alınır. */
  const stokGeriAl = (rowId: string) => {
    if (!store || !STOK_YONU[config.key]) return;
    const r = hamRows.find((x) => x.__rowId === rowId);
    if (!r) return;
    const no = r.faturaNo && r.faturaNo !== "—" ? r.faturaNo : "";
    belgeStokunuGuncelle(store, {
      moduleKey: config.key,
      docNoun: config.docNoun,
      belgeId: rowId,
      eskiNo: no || undefined,
      yeniNo: no,
      cari: r.musteri ?? "",
      kalemler: null,
    });
  };

  const [silinecek, setSilinecek] = useState<string | null>(null);
  const deleteRow = (rowId: string) => {
    stokGeriAl(rowId);
    if (store && odemeYon) odemeHesabiniGeriAl(store, rowId);
    setSilinecek(null);
    store?.deleteDocumentRow(config.key, rowId);
    setSelected((prev) => {
      const next = new Set(prev);
      next.delete(rowId);
      return next;
    });
  };

  const deleteSelected = () => {
    const count = selected.size;
    selected.forEach((id) => {
      stokGeriAl(id);
      if (store && odemeYon) odemeHesabiniGeriAl(store, id);
      store?.deleteDocumentRow(config.key, id);
    });
    setSelected(new Set());
    store?.pushToast(`${count} kayıt silindi.`, "info");
  };

  const selectedRows = useMemo(
    () => rows.filter((r) => selected.has(r.__rowId)),
    [rows, selected],
  );

  const topluIndir = () => {
    if (selectedRows.length === 0) return;
    downloadBelgelerPdf(
      selectedRows,
      listColumns,
      `${config.docNoun} — Toplu İndirme`,
      `${itemSlug}-toplu-${Date.now()}.pdf`,
    );
    store?.pushToast(`${selectedRows.length} belge PDF olarak indirildi.`, "success");
  };

  const topluYazdir = () => {
    if (selectedRows.length === 0) return;
    printBelgelerPdf(selectedRows, listColumns, `${config.docNoun} — Toplu Yazdırma`);
    store?.pushToast(`${selectedRows.length} belge yazdırmaya gönderildi.`, "info");
  };

  const exportCsv = () => {
    downloadCsv(`${itemSlug}.csv`, sorted, visibleColumns);
    store?.pushToast("CSV dosyası indirildi.", "success");
  };

  const clearFilters = () => {
    setListeDurumu((d) => ({ ...BOS_LISTE_DURUMU, siralama: d.siralama }));
  };

  const countLabel = config.countBadgeLabel
    ? `${sorted.length} ${config.countBadgeLabel}`
    : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading title={title} subtitle={subtitle} />
        <div className="flex flex-wrap items-center gap-2">
          {countLabel ? (
            <span className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80">
              {countLabel}
            </span>
          ) : null}
          {config.showExcelImport ? (
            <button
              type="button"
              onClick={exportCsv}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <FileSpreadsheet size={13} />
              Excel&apos;e Aktar
            </button>
          ) : null}
          {config.createButtonLabel ? (
            <Link
              href={`${basePath}/${itemSlug}/yeni`}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <Plus size={13} />
              {config.createButtonLabel}
            </Link>
          ) : null}
        </div>
      </div>

      {tabs.length > 1 ? <SubNavTabs basePath={basePath} items={tabs} /> : null}

      {config.connectionAware ? (
        baglantiAktif ? (
          <p className="flex items-start gap-2 rounded-lg bg-success-bg px-3 py-2 text-xs font-medium text-success-text">
            <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
            <span>
              <strong>{baglantiSaglayici}</strong> entegratör bağlantınız aktif — bu ekrandaki {config.docNoun.toLowerCase()} kayıtları
              Luca, GİB e-Belge Portalı veya seçtiğiniz entegratör üzerinden sorgulanıyormuş gibi gösterilir (demo).
            </span>
          </p>
        ) : (
          <p className="rounded-lg bg-warning-bg-strong px-3 py-2 text-xs font-medium text-warning-text">
            Henüz bir e-Fatura/e-Arşiv entegratör bağlantınız yok — bu ekran örnek/mock veriyle çalışıyor. Luca veya GİB e-Belge
            Portalı üzerinden sorgulayabilmek için{" "}
            <Link href="/mukellef/ayarlar/e-fatura-entegrator-ayarlari" className="font-semibold underline hover:text-warning-text/80">
              Ayarlar &gt; E-Fatura Entegratör Ayarları
            </Link>
            &apos;ndan bağlantı kurun.
          </p>
        )
      ) : config.integrationNote ? (
        <p className="rounded-lg bg-warning-bg-strong px-3 py-2 text-xs font-medium text-warning-text">
          {config.integrationNote}
        </p>
      ) : null}

      {odemeOzeti && odemeYon && hamRows.length ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setFilterValues((p) => ({ ...p, odemeDurumu: acikEtiketi(odemeYon) }));
              setPage(1);
            }}
            title="Tamamı ödenmemiş belgeleri (bekleyen + kısmi) listele"
            className={cn(
              "rounded-lg border bg-card px-3 py-1.5 text-left hover:border-primary",
              filterValues.odemeDurumu?.startsWith(acikEtiketi(odemeYon)) ? "border-primary ring-2 ring-primary/15" : "border-border",
            )}
          >
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-text">
              {odemeYon === "tahsilat" ? "Tahsil edilecek" : "Ödenecek"} ({odemeOzeti.bekleyenAdet})
            </span>
            <span className="font-bold tabular-nums text-foreground">₺{tlKisa(odemeOzeti.bekleyen)}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterValues((p) => ({ ...p, odemeDurumu: odemeEtiketi("kismi", odemeYon) }));
              setPage(1);
            }}
            title={odemeYon === "tahsilat" ? "Kısmi tahsil edilen, tamamlanmayı bekleyen faturalar" : "Kısmi ödenen, tamamlanmayı bekleyen faturalar"}
            className={cn(
              "rounded-lg border bg-card px-3 py-1.5 text-left hover:border-primary",
              filterValues.odemeDurumu === odemeEtiketi("kismi", odemeYon)
                ? "border-primary ring-2 ring-primary/15"
                : odemeOzeti.kismiAdet
                  ? "border-primary/40"
                  : "border-border",
            )}
          >
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-text">
              {odemeYon === "tahsilat" ? "Kısmi tahsil" : "Kısmi ödenen"} ({odemeOzeti.kismiAdet})
            </span>
            <span className={cn("font-bold tabular-nums", odemeOzeti.kismiAdet ? "text-primary" : "text-foreground")}>
              kalan ₺{tlKisa(odemeOzeti.kismiKalan)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterValues((p) => ({ ...p, odemeDurumu: GECIKMIS }));
              setPage(1);
            }}
            className={cn(
              "rounded-lg border bg-card px-3 py-1.5 text-left",
              odemeOzeti.gecikenAdet ? "border-destructive/40 hover:border-destructive" : "border-border hover:border-primary",
              filterValues.odemeDurumu === GECIKMIS && "ring-2 ring-destructive/15",
            )}
          >
            <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-text">Gecikmiş ({odemeOzeti.gecikenAdet})</span>
            <span className={cn("font-bold tabular-nums", odemeOzeti.gecikenAdet ? "text-destructive-text" : "text-foreground")}>
              ₺{tlKisa(odemeOzeti.geciken)}
            </span>
          </button>
          <span className="text-[11px] text-muted-text">Durumu değiştirmek için listedeki rozete tıklayın.</span>
        </div>
      ) : null}

      {/* Search + filter chips + column picker */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full max-w-[240px]">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text"
            />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder={cariKolonu ? "Fatura no, cari veya not" : config.searchPlaceholder}
              className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
            />
          </div>

          {selectFilters.map((f) => (
            <div key={f.key} className="relative">
              <button
                type="button"
                data-testid={`filter-chip-${f.key}`}
                onClick={() => setOpenPopover((prev) => (prev === f.key ? null : f.key))}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                  filterValues[f.key]
                    ? "border-primary bg-[#EFF6FF] text-primary"
                    : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary",
                )}
              >
                <Filter size={12} />
                {f.key === "odemeDurumu" && odemeYon && filterValues[f.key]?.startsWith(acikEtiketi(odemeYon))
                  ? acikEtiketi(odemeYon)
                  : filterValues[f.key] || f.label}
              </button>
              {openPopover === f.key ? (
                <>
                  <div className="fixed inset-0 z-[95]" onClick={() => setOpenPopover(null)} />
                  {f.key === "odemeDurumu" && odemeYon ? (
                    <OdemeFiltreMenusu
                      secenekler={f.options ?? []}
                      secili={filterValues[f.key] ?? ""}
                      sayilar={odemeFiltreSayilari}
                      aciklama={(o) => odemeFiltreAciklamasi(o, odemeYon)}
                      onSec={(opt) => {
                        setFilterValues((prev) => ({ ...prev, [f.key]: opt }));
                        setOpenPopover(null);
                        setPage(1);
                      }}
                    />
                  ) : (
                  <div className="absolute left-0 top-[calc(100%+6px)] z-[96] w-[220px] rounded-xl border border-border bg-card p-2 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
                    <button
                      type="button"
                      onClick={() => {
                        setFilterValues((prev) => ({ ...prev, [f.key]: "" }));
                        setOpenPopover(null);
                        setPage(1);
                      }}
                      className="mb-1 w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-muted-text hover:bg-muted-bg"
                    >
                      Tümü
                    </button>
                    {f.options?.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setFilterValues((prev) => ({ ...prev, [f.key]: opt }));
                          setOpenPopover(null);
                          setPage(1);
                        }}
                        className={cn(
                          "w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium hover:bg-muted-bg",
                          filterValues[f.key] === opt ? "bg-[#EFF6FF] text-primary" : "text-foreground",
                        )}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  )}
                </>
              ) : null}
            </div>
          ))}

          {dateFilter ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenPopover((prev) => (prev === "tarih" ? null : "tarih"))}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                  dateFrom || dateTo
                    ? "border-primary bg-[#EFF6FF] text-primary"
                    : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary",
                )}
              >
                {dateFilter.label}
              </button>
              {openPopover === "tarih" ? (
                <>
                  <div className="fixed inset-0 z-[95]" onClick={() => setOpenPopover(null)} />
                  <div className="absolute left-0 top-[calc(100%+6px)] z-[96] flex w-[240px] flex-col gap-2 rounded-xl border border-border bg-card p-3 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
                    <label className="flex flex-col gap-1 text-xs font-medium text-muted-text">
                      Başlangıç
                      <input
                        type="date"
                        value={dateFrom}
                        onChange={(e) => {
                          setDateFrom(e.target.value);
                          setPage(1);
                        }}
                        className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs font-medium text-muted-text">
                      Bitiş
                      <input
                        type="date"
                        value={dateTo}
                        onChange={(e) => {
                          setDateTo(e.target.value);
                          setPage(1);
                        }}
                        className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      />
                    </label>
                  </div>
                </>
              ) : null}
            </div>
          ) : null}

          {activeFilterCount > 0 ? (
            <button
              type="button"
              onClick={clearFilters}
              className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-semibold text-muted-text hover:text-destructive-text"
            >
              <X size={12} />
              Filtreleri Temizle
            </button>
          ) : null}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenPopover((prev) => (prev === "sutun" ? null : "sutun"))}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
          >
            <Columns3 size={13} />
            Sütun
          </button>
          {openPopover === "sutun" ? (
            <>
              <div className="fixed inset-0 z-[95]" onClick={() => setOpenPopover(null)} />
              <div className="absolute right-0 top-[calc(100%+6px)] z-[96] max-h-[280px] w-[220px] overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
                {listColumns.map((c) => (
                  <label
                    key={c.key}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted-bg"
                  >
                    <input
                      type="checkbox"
                      checked={!hiddenCols.has(c.key)}
                      onChange={() =>
                        setHiddenCols((prev) => {
                          const next = new Set(prev);
                          if (next.has(c.key)) next.delete(c.key);
                          else next.add(c.key);
                          return next;
                        })
                      }
                      className="accent-primary"
                    />
                    {c.label}
                  </label>
                ))}
              </div>
            </>
          ) : null}
        </div>
      </div>

      {selected.size > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#EFF6FF] px-3.5 py-2 text-xs font-semibold text-primary">
          <span>{selected.size} kayıt seçildi</span>
          <div className="flex flex-wrap items-center gap-2">
            {config.pdfViewable ? (
              <>
                <button
                  type="button"
                  onClick={topluIndir}
                  className="flex items-center gap-1.5 rounded-lg border border-primary bg-card px-3 py-1.5 text-xs font-semibold text-primary hover:bg-[#EFF6FF]"
                >
                  <FileDown size={12} />
                  Toplu İndir
                </button>
                <button
                  type="button"
                  onClick={topluYazdir}
                  className="flex items-center gap-1.5 rounded-lg border border-primary bg-card px-3 py-1.5 text-xs font-semibold text-primary hover:bg-[#EFF6FF]"
                >
                  <Printer size={12} />
                  Toplu Yazdır
                </button>
              </>
            ) : null}
            <button
              type="button"
              onClick={deleteSelected}
              className="flex items-center gap-1.5 rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C]"
            >
              <Trash2 size={12} />
              Seçilenleri Sil
            </button>
          </div>
        </div>
      ) : null}

      {/* Table */}
      <YatayKaydirma className="rounded-xl border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted-bg">
              <th className="whitespace-nowrap px-3 py-2.5 text-left">
                <input
                  type="checkbox"
                  aria-label="Tümünü seç"
                  checked={pageRows.length > 0 && selected.size === pageRows.length}
                  onChange={toggleSelectAll}
                  className="accent-primary"
                />
              </th>
              {visibleColumns.map((col) => {
                const isSorted = sort?.key === col.key;
                const Icon = isSorted ? (sort!.dir === "asc" ? ArrowUp : ArrowDown) : ArrowUpDown;
                return (
                  <th
                    key={col.key}
                    className="whitespace-nowrap px-4 py-2.5 text-left text-xs font-semibold text-muted-text"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className={cn(
                        "flex items-center gap-1 hover:text-foreground",
                        isSorted && "text-primary",
                      )}
                    >
                      {col.label}
                      <Icon size={11} />
                    </button>
                  </th>
                );
              })}
              <th className="sabit-sag whitespace-nowrap bg-muted-bg px-4 py-2.5 text-right text-xs font-semibold text-muted-text">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleColumns.length + 2}
                  className="px-4 py-8 text-center text-sm text-muted-text"
                >
                  Sonuç bulunamadı.
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  key={row.__rowId}
                  className={cn(
                    "group border-t border-border hover:bg-muted-bg/60",
                    selected.has(row.__rowId) && "bg-[#EFF6FF]",
                  )}
                >
                  <td className="whitespace-nowrap px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={selected.has(row.__rowId)}
                      onChange={() => toggleSelectRow(row.__rowId)}
                      className="accent-primary"
                    />
                  </td>
                  {visibleColumns.map((col) => {
                    const value = row[col.key] ?? "—";
                    const isStatus = /durum$/i.test(col.key) && col.key !== "muhasebelesmeDurumu";
                    if (col.key === "odemeDurumu" && odemeYon) {
                      const d = odemeDurumu(row, odemeYon);
                      return (
                        <td key={col.key} className="whitespace-nowrap px-4 py-2.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              const hedef = e.currentTarget;
                              setOdemeMenu((o) => (o?.satir.__rowId === row.__rowId ? null : { satir: row, hedef }));
                            }}
                            title={odemeYon === "tahsilat" ? "Tahsilat durumunu değiştir" : "Ödeme durumunu değiştir"}
                            aria-haspopup="dialog"
                            className="group/odeme flex flex-col items-start gap-0.5 text-left"
                          >
                            <Badge tone={odemeTonu(d)} className="transition-shadow group-hover/odeme:ring-2 group-hover/odeme:ring-primary/20">
                              {d.etiket}
                              <ChevronDown size={11} className="opacity-60" />
                            </Badge>
                            {row.__odemeHesap && d.kod === "tam" ? (
                              <span className="max-w-[150px] truncate text-[10px] text-muted-text" title={row.__odemeHesap}>{row.__odemeHesap}</span>
                            ) : null}
                            {d.gecikmis ? (
                              <span className="text-[10px] text-destructive-text">
                                {d.gecikmeGun} gün{d.kod === "kismi" ? " gecikti" : ` · kalan ${tlKisa(d.kalan)}`}
                              </span>
                            ) : null}
                            {d.kod === "kismi" ? (
                              <span className="flex w-[150px] flex-col gap-0.5" title={`${odemeKayitlari(row).length} ${odemeYon === "tahsilat" ? "tahsilat" : "ödeme"} · ödenen ${tlKisa(d.odenen)} / ${tlKisa(d.toplam)}`}>
                                <span className="h-1 overflow-hidden rounded-full bg-muted-bg">
                                  <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.round((d.odenen / (d.toplam || 1)) * 100))}%` }} />
                                </span>
                                <span className="text-[10px] tabular-nums text-muted-text">
                                  {tlKisa(d.odenen)} / {tlKisa(d.toplam)} · <span className="font-semibold text-primary">kalan {tlKisa(d.kalan)}</span>
                                </span>
                              </span>
                            ) : null}
                          </button>
                        </td>
                      );
                    }
                    if (col.key === cariKolonu && store) {
                      return (
                        <td key={col.key} className="whitespace-nowrap px-4 py-2 text-foreground">
                          <BelgeNotHucresi
                            ad={value}
                            not={belgeNotu(row)}
                            yedek={bagliFirma.get(value) ?? ""}
                            onKaydet={(n) => notKaydet(row, n)}
                          />
                        </td>
                      );
                    }
                    return (
                      <td key={col.key} className="whitespace-nowrap px-4 py-2.5 text-foreground">
                        {isStatus ? (
                          <StatusBadge status={value} />
                        ) : value.length > UZUN_METIN ? (
                          <span className="block max-w-[260px] truncate" title={value}>
                            {value}
                          </span>
                        ) : (
                          value
                        )}
                      </td>
                    );
                  })}
                  <td
                    className={cn(
                      "sabit-sag whitespace-nowrap px-4 py-2.5 text-right",
                      selected.has(row.__rowId) ? "bg-[#EFF6FF]" : "bg-card group-hover:bg-[#f7f9fe]",
                    )}
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewRow(row)}
                        aria-label="Görüntüle"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
                      >
                        <Eye size={14} />
                      </button>
                      {config.createForm ? (
                        <Link
                          href={`${basePath}/${itemSlug}/duzenle/${row.__rowId}`}
                          aria-label="Düzenle"
                          title="Düzenle"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
                        >
                          <Pencil size={14} />
                        </Link>
                      ) : null}
                      {silinecek === row.__rowId ? (
                        <button
                          type="button"
                          onClick={() => deleteRow(row.__rowId)}
                          onBlur={() => setSilinecek(null)}
                          autoFocus
                          className="h-7 rounded-lg bg-destructive px-2 text-[11px] font-semibold text-white"
                        >
                          Sil?
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setSilinecek(row.__rowId)}
                          aria-label="Sil"
                          title="Sil"
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </YatayKaydirma>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-text">
        <div className="flex items-center gap-2">
          <span>Satır Sayısı</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
            className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-3">
          <span>
            Sayfa {currentPage} / {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPage(1)}
              disabled={currentPage <= 1}
              aria-label="İlk sayfa"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-foreground/70 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronsLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              aria-label="Önceki sayfa"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-foreground/70 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={13} />
            </button>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              aria-label="Sonraki sayfa"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-foreground/70 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={13} />
            </button>
            <button
              type="button"
              onClick={() => setPage(totalPages)}
              disabled={currentPage >= totalPages}
              aria-label="Son sayfa"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-border text-foreground/70 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronsRight size={13} />
            </button>
          </div>
        </div>
      </div>

      {odemeMenu && odemeYon ? (
        <OdemeHizliMenu
          key={odemeMenu.satir.__rowId}
          satir={hamRows.find((r) => r.__rowId === odemeMenu.satir.__rowId) ?? odemeMenu.satir}
          yon={odemeYon}
          hedef={odemeMenu.hedef}
          onClose={odemeMenuKapat}
          onKaydet={(secim) => odemeKaydet(odemeMenu.satir, secim)}
        />
      ) : null}

      {viewRow ? (
        <Modal
          title="Kayıt Detayı"
          onClose={() => setViewRow(null)}
          maxWidth={config.incomingInvoiceWorkflow || config.receiptAdviceWorkflow ? "max-w-lg" : "max-w-md"}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2.5">
              {listColumns.map((col) => (
                <div
                  key={col.key}
                  className="flex items-center justify-between gap-4 border-b border-border pb-2 text-sm last:border-0"
                >
                  <span className="text-muted-text">{col.label}</span>
                  <span className="font-semibold text-foreground">{viewRow[col.key] ?? "—"}</span>
                </div>
              ))}
            </div>
            {config.pdfViewable ? (
              <button
                type="button"
                onClick={() => {
                  viewBelgeAsPdf(viewRow, listColumns, `${config.docNoun} — ${viewRow.faturaNo ?? viewRow.__rowId}`);
                  store?.pushToast("PDF yeni sekmede açıldı.", "info");
                }}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
              >
                <FileText size={13} />
                PDF Olarak Görüntüle
              </button>
            ) : null}
            {config.createForm ? (
              <Link
                href={`${basePath}/${itemSlug}/duzenle/${viewRow.__rowId}`}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
              >
                <Pencil size={13} />
                Düzenle
              </Link>
            ) : null}
            {config.incomingInvoiceWorkflow ? (
              <GelenFaturaKabulPaneli row={viewRow} onRowPatched={patchViewRow} />
            ) : null}
            {config.receiptAdviceWorkflow ? (
              <GelenIrsaliyeKabulPaneli row={viewRow} onRowPatched={patchViewRow} />
            ) : null}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

/** Tahsilat/ödeme durumu filtresi: her seçenekte renkli nokta, kısa açıklama ve belge sayısı. */
function OdemeFiltreMenusu({
  secenekler,
  secili,
  sayilar,
  aciklama,
  onSec,
}: {
  secenekler: string[];
  secili: string;
  sayilar: Record<string, number>;
  aciklama: (o: string) => { aciklama: string; renk: string };
  onSec: (o: string) => void;
}) {
  const satir = (o: string, i: number) => {
    const a = aciklama(o);
    const aktif = secili === o || (i === 0 && secili.startsWith(o) && secili !== "");
    return (
      <button
        key={o}
        type="button"
        onClick={() => onSec(o)}
        className={cn("flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors", aktif ? "bg-[#EFF6FF]" : "hover:bg-muted-bg")}
      >
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full" style={{ background: a.renk }} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cn("whitespace-nowrap text-xs font-semibold", aktif ? "text-primary" : "text-foreground")}>{o}</span>
          <span className="whitespace-nowrap text-[10.5px] text-muted-text">{a.aciklama}</span>
        </span>
        <span className={cn("mt-0.5 shrink-0 rounded-full px-1.5 py-px text-[10.5px] font-semibold tabular-nums", aktif ? "bg-primary text-white" : "bg-muted-bg text-muted-text")}>
          {sayilar[o] ?? 0}
        </span>
      </button>
    );
  };
  return (
    <div className="absolute left-0 top-[calc(100%+6px)] z-[96] w-[270px] rounded-xl border border-border bg-card p-1.5 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
      <button
        type="button"
        onClick={() => onSec("")}
        className={cn("w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium hover:bg-muted-bg", secili ? "text-muted-text" : "bg-[#EFF6FF] text-primary")}
      >
        Tümü
      </button>
      {secenekler.length ? satir(secenekler[0], 0) : null}
      <div className="mx-2.5 my-1 border-t border-border" />
      {secenekler.slice(1).map((o, i) => satir(o, i + 1))}
    </div>
  );
}
