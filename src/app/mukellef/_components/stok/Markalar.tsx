"use client";

import { useMemo, useRef, useState } from "react";
import { ImagePlus, Plus, Search, Tag, Trash2, Pencil } from "lucide-react";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "./StokKartiEkle";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";

export const MARKALAR_STORE_KEY = "stok/markalar";

/** Referans ekranda olduğu gibi marka listesi varsayılan olarak boştur —
 * kullanıcı ilk markasını "Marka Ekle" ile kendisi tanımlar. */
export function buildSeedMarkalarRows(): Record<string, string>[] {
  return [];
}

export function Markalar() {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedMarkalarRows(), []);
  const rows = store?.getExtraRows(MARKALAR_STORE_KEY, seed) ?? seed;
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) return rows;
    const q = query.trim().toLowerCase();
    return rows.filter((r) => (r["Marka Adı"] ?? "").toLowerCase().includes(q));
  }, [rows, query]);

  const [modalOpen, setModalOpen] = useState(false);
  const [ad, setAd] = useState("");
  const [aciklama, setAciklama] = useState("");
  const [durumAktif, setDurumAktif] = useState(true);
  const [gorselAdi, setGorselAdi] = useState<string | null>(null);
  const [gorselPreview, setGorselPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGorselAdi(file.name);
    setGorselPreview(URL.createObjectURL(file));
  };

  const resetForm = () => {
    setAd("");
    setAciklama("");
    setDurumAktif(true);
    setGorselAdi(null);
    setGorselPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const kaydet = () => {
    if (!ad.trim()) {
      store?.pushToast("Lütfen marka adı giriniz.", "destructive");
      return;
    }
    store?.addExtraRow(
      MARKALAR_STORE_KEY,
      {
        __rowId: `marka-${Date.now()}`,
        "Marka Adı": ad.trim(),
        Açıklama: aciklama.trim() || "—",
        Görsel: gorselAdi ?? "—",
        GörselUrl: gorselPreview ?? "",
        Durum: durumAktif ? "Aktif" : "Pasif",
      },
      seed,
    );
    store?.pushToast("Marka eklendi.", "success");
    resetForm();
    setModalOpen(false);
  };

  const sil = (rowId: string) => store?.deleteExtraRow(MARKALAR_STORE_KEY, rowId, seed);
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);
  const duzenlemeyiKaydet = (patch: Record<string, string>) => {
    if (!duzenlenen || !store) return;
    store.updateExtraRow(MARKALAR_STORE_KEY, duzenlenen.__rowId!, patch, seed);
    const eskiAd = duzenlenen["Marka Adı"];
    const yeniAd = patch["Marka Adı"];
    if (yeniAd && yeniAd !== eskiAd) {
      // Ad değişince bu markaı kullanan stok kartları da güncellenir.
      const stokSeed = buildSeedStokRows();
      for (const k of store.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed)) {
        if (k["Marka"] === eskiAd)
          store.updateExtraRow(STOK_LISTESI_STORE_KEY, k.__rowId!, { Marka: yeniAd }, stokSeed);
      }
    }
    store.pushToast("Kayıt güncellendi.", "success");
    setDuzenlenen(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Marka Listesi</h3>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryButtonClass}>
          <Plus size={14} />
          Marka Ekle
        </button>
      </div>

      <div className="relative w-full max-w-[320px]">
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Marka ara..."
          className="w-full rounded-lg border border-border bg-background py-2 pl-8 pr-3 text-sm outline-none focus:border-primary"
        />
      </div>

      {filtered.length === 0 ? (
        <Card className="flex flex-col items-center gap-2 py-12 text-center">
          <Tag size={26} className="text-muted-text" />
          <p className="text-sm font-medium text-muted-text">Marka Bulunamadı</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((r) => (
            <Card key={r.__rowId} className="flex items-center gap-3">
              {r.GörselUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.GörselUrl} alt={r["Marka Adı"]} className="h-12 w-12 shrink-0 rounded-lg object-cover" />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-muted-bg text-muted-text">
                  <ImagePlus size={18} />
                </div>
              )}
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-sm font-semibold text-foreground">{r["Marka Adı"]}</span>
                <span className="text-xs text-muted-text">{r["Açıklama"]}</span>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Badge tone={r.Durum === "Aktif" ? "success" : "muted"}>{r.Durum}</Badge>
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
                    onClick={() => sil(r.__rowId!)}
                    aria-label="Sil"
                    className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {modalOpen ? (
        <Modal title="Marka Ekle" onClose={() => setModalOpen(false)}>
          <div className="flex flex-col gap-3">
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-4">
              {gorselPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={gorselPreview} alt="Marka logosu önizleme" className="h-20 w-20 rounded-lg object-cover" />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-muted-bg text-muted-text">
                  <ImagePlus size={22} />
                </div>
              )}
              <label className={`${secondaryButtonClass} cursor-pointer`}>
                Logo Yükle
                <input ref={fileInputRef} type="file" accept="image/*" onChange={onFileChange} className="hidden" />
              </label>
              {gorselAdi ? <span className="text-xs text-muted-text">{gorselAdi}</span> : null}
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Marka Adı
              <input
                value={ad}
                onChange={(e) => setAd(e.target.value)}
                placeholder="Örn. Acme"
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Açıklama
              <input value={aciklama} onChange={(e) => setAciklama(e.target.value)} className={inputClass} />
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
      {duzenlenen ? (
        <SatirDuzenleModal
          baslik="Markayı Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Marka Adı", label: "Marka Adı", zorunlu: true, genis: true },
            { key: "Açıklama", label: "Açıklama", tur: "uzun" },
            { key: "Durum", label: "Durum", tur: "secim", secenekler: ["Aktif", "Pasif"], zorunlu: true },
          ]}
          onKaydet={duzenlemeyiKaydet}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </div>
  );
}
