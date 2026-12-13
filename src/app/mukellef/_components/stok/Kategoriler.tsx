"use client";

import { useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  ImagePlus,
  Maximize2,
  Minimize2,
  Package,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { cn } from "@/lib/utils";
import {
  GELIR_GIDER_KATEGORI_KEY,
  buildSeedGelirGiderKategorileri,
  type KategoriTuru,
} from "@/lib/gelir-gider-kategori";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "./StokKartiEkle";
import { GIDER_LISTESI_STORE_KEY, SEED_GIDERLER } from "../gider/GiderEkle";

export const KATEGORILER_STORE_KEY = "stok/kategoriler";

export function buildSeedKategorilerRows(): Record<string, string>[] {
  return [
    { __rowId: "kat-seed-0", "Kategori Adı": "Elektronik", "Üst Kategori": "—", Görsel: "—", Durum: "Aktif" },
    { __rowId: "kat-seed-1", "Kategori Adı": "Bilgisayar", "Üst Kategori": "Elektronik", Görsel: "—", Durum: "Aktif" },
    { __rowId: "kat-seed-2", "Kategori Adı": "Telefon", "Üst Kategori": "Elektronik", Görsel: "—", Durum: "Aktif" },
    { __rowId: "kat-seed-3", "Kategori Adı": "Ofis Malzemeleri", "Üst Kategori": "—", Görsel: "—", Durum: "Aktif" },
    { __rowId: "kat-seed-4", "Kategori Adı": "Kırtasiye", "Üst Kategori": "Ofis Malzemeleri", Görsel: "—", Durum: "Aktif" },
    { __rowId: "kat-seed-5", "Kategori Adı": "Mobilya", "Üst Kategori": "Ofis Malzemeleri", Görsel: "—", Durum: "Aktif" },
    { __rowId: "kat-seed-6", "Kategori Adı": "Hizmetler", "Üst Kategori": "—", Görsel: "—", Durum: "Aktif" },
  ];
}

/** Gelir/gider kategorisinin işlendiği fatura modülleri (`__kategori` alanı). */
export const KATEGORILI_FATURA_MODULLERI: Record<"Gelir" | "Gider", string[]> = {
  Gelir: ["gelirler/satis-faturalari", "giderler/satis-iade-faturalari"],
  Gider: ["giderler/alis-faturalari", "gelirler/alis-iade-faturalari"],
};

interface TreeNode {
  row: Record<string, string>;
  children: TreeNode[];
}

function buildTree(rows: Record<string, string>[]): TreeNode[] {
  const adlar = new Set(rows.map((r) => r["Kategori Adı"]));
  const byParent = new Map<string, Record<string, string>[]>();
  for (const r of rows) {
    const p = r["Üst Kategori"];
    const parent = p && p !== "—" && adlar.has(p) ? p : "__root__";
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent)!.push(r);
  }
  const gorulen = new Set<string>();
  const build = (parentName: string): TreeNode[] =>
    (byParent.get(parentName) ?? [])
      .filter((row) => !gorulen.has(row.__rowId!) && (gorulen.add(row.__rowId!), true))
      .map((row) => ({ row, children: build(row["Kategori Adı"]) }));
  return build("__root__");
}

/** Bir kategori ve tüm alt kategorilerinin adları (döngüyü engellemek için). */
function altAdlar(rows: Record<string, string>[], ad: string): Set<string> {
  const sonuc = new Set([ad]);
  let degisti = true;
  while (degisti) {
    degisti = false;
    for (const r of rows) {
      if (sonuc.has(r["Üst Kategori"]) && !sonuc.has(r["Kategori Adı"])) {
        sonuc.add(r["Kategori Adı"]);
        degisti = true;
      }
    }
  }
  return sonuc;
}

const TUR_SECENEKLERI: { tur: KategoriTuru; etiket: string; Ikon: typeof Package; aciklama: string }[] = [
  { tur: "Ürün", etiket: "Ürün Kategorileri", Ikon: Package, aciklama: "Ürün ve hizmet kartlarını gruplar." },
  { tur: "Gelir", etiket: "Gelir Kategorileri", Ikon: TrendingUp, aciklama: "Satış faturaları ve diğer gelirler bu kategorilere göre raporlanır." },
  { tur: "Gider", etiket: "Gider Kategorileri", Ikon: TrendingDown, aciklama: "Giderler ve alış faturaları bu kategorilere göre raporlanır." },
];

interface FormDurumu {
  rowId: string | null;
  ad: string;
  ust: string;
  kod: string;
  aktif: boolean;
  gorselAdi: string | null;
  gorselPreview: string | null;
}

const BOS_FORM: FormDurumu = { rowId: null, ad: "", ust: "—", kod: "", aktif: true, gorselAdi: null, gorselPreview: null };

export function Kategoriler({ varsayilanTur = "Ürün" }: { varsayilanTur?: KategoriTuru }) {
  const store = useMukellefStore();
  const [tur, setTur] = useState<KategoriTuru>(varsayilanTur);
  const urunMu = tur === "Ürün";
  const anahtar = urunMu ? KATEGORILER_STORE_KEY : GELIR_GIDER_KATEGORI_KEY;
  const urunSeed = useMemo(() => buildSeedKategorilerRows(), []);
  const ggSeed = useMemo(() => buildSeedGelirGiderKategorileri(), []);
  const seed = urunMu ? urunSeed : ggSeed;
  const tumSatirlar = store?.getExtraRows(anahtar, seed) ?? seed;
  const rows = useMemo(
    () => (urunMu ? tumSatirlar : tumSatirlar.filter((r) => r.Tür === tur)),
    [tumSatirlar, urunMu, tur],
  );
  const tree = useMemo(() => buildTree(rows), [rows]);

  const [kapali, setKapali] = useState<Set<string>>(() => new Set());
  const [form, setForm] = useState<FormDurumu | null>(null);
  const [silinecek, setSilinecek] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const duzenlenenId = form?.rowId ?? null;
  const ustSecenekleri = useMemo(() => {
    const haric = duzenlenenId ? altAdlar(rows, rows.find((r) => r.__rowId === duzenlenenId)?.["Kategori Adı"] ?? "") : new Set<string>();
    return ["—", ...rows.map((r) => r["Kategori Adı"]).filter((a) => !haric.has(a))];
  }, [rows, duzenlenenId]);

  const hepsiKapali = rows.length > 0 && rows.every((r) => kapali.has(r.__rowId!));
  const toggleExpand = (rowId: string) =>
    setKapali((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  const toggleAll = () => setKapali(hepsiKapali ? new Set() : new Set(rows.map((r) => r.__rowId!)));

  const yeniAc = (ust = "—") => setForm({ ...BOS_FORM, ust, kod: ust !== "—" ? rows.find((r) => r["Kategori Adı"] === ust)?.["Hesap Kodu"] ?? "" : "" });
  const duzenleAc = (r: Record<string, string>) =>
    setForm({
      rowId: r.__rowId!,
      ad: r["Kategori Adı"],
      ust: r["Üst Kategori"] || "—",
      kod: r["Hesap Kodu"] && r["Hesap Kodu"] !== "—" ? r["Hesap Kodu"] : "",
      aktif: r.Durum !== "Pasif",
      gorselAdi: r.Görsel && r.Görsel !== "—" ? r.Görsel : null,
      gorselPreview: null,
    });

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !form) return;
    setForm({ ...form, gorselAdi: file.name, gorselPreview: URL.createObjectURL(file) });
  };

  /** Ad değişince alt kategorileri ve bu kategoriyi kullanan kayıtları günceller. */
  const adiYay = (eski: string, yeni: string) => {
    if (!store || eski === yeni) return 0;
    let sayac = 0;
    for (const r of rows) {
      if (r["Üst Kategori"] === eski) store.updateExtraRow(anahtar, r.__rowId!, { "Üst Kategori": yeni }, seed);
    }
    if (urunMu) {
      const stokSeed = buildSeedStokRows();
      for (const r of store.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed)) {
        if (r.Kategori === eski) {
          store.updateExtraRow(STOK_LISTESI_STORE_KEY, r.__rowId!, { Kategori: yeni }, stokSeed);
          sayac++;
        }
      }
      return sayac;
    }
    if (tur === "Gider") {
      for (const r of store.getExtraRows(GIDER_LISTESI_STORE_KEY, SEED_GIDERLER)) {
        if (r.Kategori === eski) {
          store.updateExtraRow(GIDER_LISTESI_STORE_KEY, r.__rowId!, { Kategori: yeni }, SEED_GIDERLER);
          sayac++;
        }
      }
    }
    for (const modul of KATEGORILI_FATURA_MODULLERI[tur as "Gelir" | "Gider"]) {
      for (const r of store.getDocumentRows(modul)) {
        if (r.__kategori === eski) {
          store.updateDocumentRow(modul, r.__rowId, { __kategori: yeni });
          sayac++;
        }
      }
    }
    return sayac;
  };

  const kaydet = () => {
    if (!form || !store) return;
    const ad = form.ad.trim();
    if (!ad) {
      store.pushToast("Lütfen kategori adı giriniz.", "destructive");
      return;
    }
    const ayniAd = rows.find((r) => r["Kategori Adı"].toLocaleLowerCase("tr-TR") === ad.toLocaleLowerCase("tr-TR") && r.__rowId !== form.rowId);
    if (ayniAd) {
      store.pushToast(`"${ad}" adında bir kategori zaten var.`, "destructive");
      return;
    }
    const veri: Record<string, string> = {
      "Kategori Adı": ad,
      "Üst Kategori": form.ust,
      Görsel: form.gorselAdi ?? "—",
      Durum: form.aktif ? "Aktif" : "Pasif",
      ...(urunMu ? {} : { Tür: tur, "Hesap Kodu": form.kod.trim() || "—" }),
    };
    if (form.rowId) {
      const eski = rows.find((r) => r.__rowId === form.rowId)?.["Kategori Adı"] ?? ad;
      store.updateExtraRow(anahtar, form.rowId, veri, seed);
      const n = adiYay(eski, ad);
      store.pushToast(n ? `Kategori güncellendi; ${n} kayıttaki kategori adı da değiştirildi.` : "Kategori güncellendi.", "success");
    } else {
      store.addExtraRow(anahtar, { __rowId: `kat-${Date.now()}`, ...veri }, seed);
      store.pushToast(`"${ad}" kategorisi eklendi.`, "success");
    }
    setForm(null);
  };

  const sil = (r: Record<string, string>) => {
    if (rows.some((x) => x["Üst Kategori"] === r["Kategori Adı"])) {
      store?.pushToast("Alt kategorisi olan bir kategori silinemez. Önce alt kategorileri silin veya taşıyın.", "destructive");
      setSilinecek(null);
      return;
    }
    store?.deleteExtraRow(anahtar, r.__rowId!, seed);
    setSilinecek(null);
  };

  const renderNode = (node: TreeNode, depth: number): React.ReactNode => {
    const hasChildren = node.children.length > 0;
    const isOpen = !kapali.has(node.row.__rowId!);
    const kod = node.row["Hesap Kodu"];
    return (
      <div key={node.row.__rowId}>
        <div
          className="flex items-center justify-between gap-2 border-t border-border py-2 pr-3 hover:bg-muted-bg/50 sm:pr-4"
          style={{ paddingLeft: 12 + depth * 22 }}
        >
          <div className="flex min-w-0 items-center gap-2">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpand(node.row.__rowId!)}
                aria-label={isOpen ? "Daralt" : "Genişlet"}
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-text hover:bg-muted-bg"
              >
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              <span className="inline-block w-5 shrink-0" />
            )}
            <button
              type="button"
              onClick={() => duzenleAc(node.row)}
              className={cn("truncate text-left text-sm hover:text-primary", depth === 0 ? "font-semibold text-foreground" : "text-foreground/90")}
            >
              {node.row["Kategori Adı"]}
            </button>
            {kod && kod !== "—" ? (
              <span className="shrink-0 rounded bg-muted-bg px-1.5 py-0.5 font-mono text-[10px] text-muted-text">{kod}</span>
            ) : null}
            {hasChildren ? <span className="hidden shrink-0 text-xs text-muted-text sm:inline">({node.children.length})</span> : null}
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {node.row.Durum === "Pasif" ? <Badge tone="muted">Pasif</Badge> : null}
            <button
              type="button"
              onClick={() => yeniAc(node.row["Kategori Adı"])}
              title="Alt kategori ekle"
              aria-label="Alt kategori ekle"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
            >
              <Plus size={14} />
            </button>
            <button
              type="button"
              onClick={() => duzenleAc(node.row)}
              title="Düzenle"
              aria-label="Düzenle"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
            >
              <Pencil size={14} />
            </button>
            {silinecek === node.row.__rowId ? (
              <button type="button" onClick={() => sil(node.row)} className="h-7 rounded-lg bg-destructive px-2 text-[11px] font-semibold text-white">
                Sil?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSilinecek(node.row.__rowId!)}
                title="Sil"
                aria-label="Sil"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>
        {hasChildren && isOpen ? node.children.map((c) => renderNode(c, depth + 1)) : null}
      </div>
    );
  };

  const secili = TUR_SECENEKLERI.find((t) => t.tur === tur)!;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted-bg p-1">
        {TUR_SECENEKLERI.map(({ tur: t, etiket, Ikon }) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTur(t);
              setSilinecek(null);
            }}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors sm:text-sm",
              tur === t ? "bg-card text-primary shadow-sm" : "text-muted-text hover:text-foreground",
            )}
          >
            <Ikon size={15} className={t === "Gelir" ? "text-success" : t === "Gider" ? "text-destructive-text" : undefined} />
            <span className="hidden sm:inline">{etiket}</span>
            <span className="sm:hidden">{t}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Kategori Ağacı — {secili.etiket}</h3>
          <p className="text-xs text-muted-text">{secili.aciklama} Kategori adına tıklayarak düzenleyebilirsiniz.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleAll} className={secondaryButtonClass}>
            {hepsiKapali ? <Maximize2 size={13} /> : <Minimize2 size={13} />}
            {hepsiKapali ? "Genişlet" : "Daralt"}
          </button>
          <button type="button" onClick={() => yeniAc()} className={primaryButtonClass}>
            <Plus size={14} />
            Kategori Ekle
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {tree.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-text">
            Henüz kategori yok. &quot;Kategori Ekle&quot; ile ilk kategorinizi oluşturun.
          </p>
        ) : (
          <div className="-mt-px flex flex-col">{tree.map((n) => renderNode(n, 0))}</div>
        )}
      </div>

      {form ? (
        <Modal title={form.rowId ? "Kategoriyi Düzenle" : `${tur} Kategorisi Ekle`} onClose={() => setForm(null)}>
          <div className="flex flex-col gap-3">
            {urunMu ? (
              <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-4">
                {form.gorselPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={form.gorselPreview} alt="Kategori görseli önizleme" className="h-20 w-20 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-muted-bg text-muted-text">
                    <ImagePlus size={22} />
                  </div>
                )}
                <label className={`${secondaryButtonClass} cursor-pointer`}>
                  Görsel Yükle
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
                </label>
                {form.gorselAdi ? <span className="text-xs text-muted-text">{form.gorselAdi}</span> : null}
              </div>
            ) : null}
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Kategori Adı
              <input
                value={form.ad}
                onChange={(e) => setForm({ ...form, ad: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && kaydet()}
                placeholder={urunMu ? "Örn. Yazıcılar" : tur === "Gelir" ? "Örn. Danışmanlık Gelirleri" : "Örn. Kira"}
                className={inputClass}
                autoFocus
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Üst Kategori
              <select value={form.ust} onChange={(e) => setForm({ ...form, ust: e.target.value })} className={inputClass}>
                {ustSecenekleri.map((k) => (
                  <option key={k} value={k}>
                    {k === "—" ? "— (Ana kategori)" : k}
                  </option>
                ))}
              </select>
            </label>
            {!urunMu ? (
              <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
                Hesap Kodu (isteğe bağlı)
                <input value={form.kod} onChange={(e) => setForm({ ...form, kod: e.target.value })} placeholder={tur === "Gelir" ? "Örn. 600" : "Örn. 770"} className={inputClass} />
                <span className="font-normal">Tek Düzen Hesap Planı kodu; mali müşavirinize aktarımı kolaylaştırır.</span>
              </label>
            ) : null}
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <span className="text-xs font-semibold text-muted-text">Durum (Aktif)</span>
              <Toggle checked={form.aktif} onChange={() => setForm({ ...form, aktif: !form.aktif })} label="Durum" />
            </div>
            {form.rowId ? (
              <p className="text-[11px] text-muted-text">
                Ad değişikliği alt kategorilere ve bu kategoriyi kullanan kayıtlara da uygulanır.
              </p>
            ) : null}
            <div className="mt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setForm(null)} className={secondaryButtonClass}>
                Vazgeç
              </button>
              <button type="button" onClick={kaydet} className={primaryButtonClass}>
                {form.rowId ? "Değişiklikleri Kaydet" : "Kaydet"}
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
