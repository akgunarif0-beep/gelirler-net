"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, ImagePlus, Maximize2, Minimize2, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";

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

interface TreeNode {
  row: Record<string, string>;
  children: TreeNode[];
}

function buildTree(rows: Record<string, string>[]): TreeNode[] {
  const byParent = new Map<string, Record<string, string>[]>();
  for (const r of rows) {
    const parent = r["Üst Kategori"] && r["Üst Kategori"] !== "—" ? r["Üst Kategori"] : "__root__";
    if (!byParent.has(parent)) byParent.set(parent, []);
    byParent.get(parent)!.push(r);
  }
  const build = (parentName: string): TreeNode[] =>
    (byParent.get(parentName) ?? []).map((row) => ({
      row,
      children: build(row["Kategori Adı"]),
    }));
  return build("__root__");
}

export function Kategoriler() {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedKategorilerRows(), []);
  const rows = store?.getExtraRows(KATEGORILER_STORE_KEY, seed) ?? seed;
  const tree = useMemo(() => buildTree(rows), [rows]);

  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(rows.filter((r) => r["Üst Kategori"] === "—").map((r) => r.__rowId!)),
  );
  const [allExpanded, setAllExpanded] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [ad, setAd] = useState("");
  const [ustKategori, setUstKategori] = useState("—");
  const [durumAktif, setDurumAktif] = useState(true);
  const [gorselAdi, setGorselAdi] = useState<string | null>(null);
  const [gorselPreview, setGorselPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const ustKategoriOptions = useMemo(() => ["—", ...rows.map((r) => r["Kategori Adı"])], [rows]);

  const toggleExpand = (rowId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(rowId)) next.delete(rowId);
      else next.add(rowId);
      return next;
    });
  };

  const toggleAll = () => {
    if (allExpanded) {
      setExpanded(new Set());
      setAllExpanded(false);
    } else {
      setExpanded(new Set(rows.map((r) => r.__rowId!)));
      setAllExpanded(true);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGorselAdi(file.name);
    setGorselPreview(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setAd("");
    setUstKategori("—");
    setDurumAktif(true);
    setGorselAdi(null);
    setGorselPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const kaydet = () => {
    if (!ad.trim()) {
      store?.pushToast("Lütfen kategori adı giriniz.", "destructive");
      return;
    }
    store?.addExtraRow(
      KATEGORILER_STORE_KEY,
      {
        __rowId: `kat-${Date.now()}`,
        "Kategori Adı": ad.trim(),
        "Üst Kategori": ustKategori,
        Görsel: gorselAdi ?? "—",
        Durum: durumAktif ? "Aktif" : "Pasif",
      },
      seed,
    );
    store?.pushToast("Kategori eklendi.", "success");
    resetForm();
    setModalOpen(false);
  };

  const sil = (rowId: string) => store?.deleteExtraRow(KATEGORILER_STORE_KEY, rowId, seed);

  const renderNode = (node: TreeNode, depth: number): React.ReactNode => {
    const hasChildren = node.children.length > 0;
    const isOpen = expanded.has(node.row.__rowId!);
    return (
      <div key={node.row.__rowId}>
        <div
          className="flex items-center justify-between gap-2 border-t border-border px-4 py-2.5 hover:bg-muted-bg/50"
          style={{ paddingLeft: 16 + depth * 22 }}
        >
          <div className="flex items-center gap-2">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleExpand(node.row.__rowId!)}
                className="flex h-5 w-5 items-center justify-center rounded text-muted-text hover:bg-muted-bg"
              >
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </button>
            ) : (
              <span className="inline-block w-5" />
            )}
            <span className="text-sm font-medium text-foreground">{node.row["Kategori Adı"]}</span>
            {hasChildren ? (
              <span className="text-xs text-muted-text">({node.children.length} alt kategori)</span>
            ) : null}
          </div>
          <div className="flex items-center gap-3">
            <Badge tone={node.row.Durum === "Aktif" ? "success" : "muted"}>{node.row.Durum}</Badge>
            {node.row.__rowId?.startsWith("kat-seed-") ? null : (
              <button
                type="button"
                onClick={() => sil(node.row.__rowId!)}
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Kategori Ağacı</h3>
        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleAll} className={secondaryButtonClass}>
            {allExpanded ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            {allExpanded ? "Kategorileri Daralt" : "Kategorileri Genişlet"}
          </button>
          <button type="button" onClick={() => setModalOpen(true)} className={primaryButtonClass}>
            <Plus size={14} />
            Kategori Ekle
          </button>
        </div>
      </div>

      <Card className="p-0">
        {tree.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-text">Kategori Kaydı Bulunamadı.</p>
        ) : (
          <div className="flex flex-col">{tree.map((n) => renderNode(n, 0))}</div>
        )}
      </Card>

      {modalOpen ? (
        <Modal title="Kategori Ekle" onClose={() => setModalOpen(false)}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-4">
              {gorselPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={gorselPreview} alt="Kategori görseli önizleme" className="h-20 w-20 rounded-lg object-cover" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-muted-bg text-muted-text">
                  <ImagePlus size={22} />
                </div>
              )}
              <label className={`${secondaryButtonClass} cursor-pointer`}>
                Görsel Yükle
                <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
              </label>
              {gorselAdi ? <span className="text-xs text-muted-text">{gorselAdi}</span> : null}
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Kategori Adı
              <input value={ad} onChange={(e) => setAd(e.target.value)} placeholder="Örn. Yazıcılar" className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Üst Kategori
              <select value={ustKategori} onChange={(e) => setUstKategori(e.target.value)} className={inputClass}>
                {ustKategoriOptions.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <span className="text-xs font-semibold text-muted-text">Durum (Aktif)</span>
              <Toggle checked={durumAktif} onChange={() => setDurumAktif((v) => !v)} label="Durum" />
            </div>
            <div className="mt-2 flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className={secondaryButtonClass}>
                Vazgeç
              </button>
              <button type="button" onClick={kaydet} className={primaryButtonClass}>
                Kaydet
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
