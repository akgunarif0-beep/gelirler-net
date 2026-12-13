"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, Warehouse, Pencil } from "lucide-react";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "./StokKartiEkle";
import { DataTable } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { CITY_OPTIONS } from "@/lib/document-modules";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";

export const DEPOLAR_STOK_STORE_KEY = "stok/depolar";

export function buildSeedDepolarRows(): Record<string, string>[] {
  return [
    {
      __rowId: "depo-seed-0",
      "Depo Kodu": "DPO0001",
      "Depo Adı": "Merkez Depo",
      Şehir: "İstanbul",
      İlçe: "Kadıköy",
      Yetkili: "Ahmet Yılmaz",
      Telefon: "0216 555 10 10",
      Durum: "Aktif",
    },
    {
      __rowId: "depo-seed-1",
      "Depo Kodu": "DPO0002",
      "Depo Adı": "Şube Deposu",
      Şehir: "Ankara",
      İlçe: "Çankaya",
      Yetkili: "Elif Kaya",
      Telefon: "0312 555 20 20",
      Durum: "Aktif",
    },
  ];
}

const DEPOLAR_COLUMNS = [
  { key: "Depo Kodu", label: "Depo Kodu" },
  { key: "Depo Adı", label: "Depo Adı" },
  { key: "Şehir", label: "Şehir" },
  { key: "İlçe", label: "İlçe" },
  { key: "Yetkili", label: "Yetkili" },
  { key: "Telefon", label: "Telefon" },
  { key: "Durum", label: "Durum" },
];

export function Depolar() {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedDepolarRows(), []);
  const rows = store?.getExtraRows(DEPOLAR_STOK_STORE_KEY, seed) ?? seed;

  const [modalOpen, setModalOpen] = useState(false);
  const [ad, setAd] = useState("");
  const [sehir, setSehir] = useState(CITY_OPTIONS[0]);
  const [ilce, setIlce] = useState("");
  const [yetkili, setYetkili] = useState("");
  const [telefon, setTelefon] = useState("");
  const [durumAktif, setDurumAktif] = useState(true);

  const depoKodu = useMemo(() => `DPO${String(1 + rows.length).padStart(4, "0")}`, [rows.length]);

  const resetForm = () => {
    setAd("");
    setSehir(CITY_OPTIONS[0]);
    setIlce("");
    setYetkili("");
    setTelefon("");
    setDurumAktif(true);
  };

  const kaydet = () => {
    if (!ad.trim()) {
      store?.pushToast("Lütfen depo adı giriniz.", "destructive");
      return;
    }
    store?.addExtraRow(
      DEPOLAR_STOK_STORE_KEY,
      {
        __rowId: `depo-${Date.now()}`,
        "Depo Kodu": depoKodu,
        "Depo Adı": ad.trim(),
        Şehir: sehir,
        İlçe: ilce.trim() || "—",
        Yetkili: yetkili.trim() || "—",
        Telefon: telefon.trim() || "—",
        Durum: durumAktif ? "Aktif" : "Pasif",
      },
      seed,
    );
    store?.pushToast("Depo eklendi.", "success");
    resetForm();
    setModalOpen(false);
  };

  const sil = (rowId: string) => store?.deleteExtraRow(DEPOLAR_STOK_STORE_KEY, rowId, seed);
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);
  const duzenlemeyiKaydet = (patch: Record<string, string>) => {
    if (!duzenlenen || !store) return;
    store.updateExtraRow(DEPOLAR_STOK_STORE_KEY, duzenlenen.__rowId!, patch, seed);
    const eskiAd = duzenlenen["Depo Adı"];
    const yeniAd = patch["Depo Adı"];
    if (yeniAd && yeniAd !== eskiAd) {
      // Ad değişince bu depoı kullanan stok kartları da güncellenir.
      const stokSeed = buildSeedStokRows();
      for (const k of store.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed)) {
        if (k["Depo"] === eskiAd) store.updateExtraRow(STOK_LISTESI_STORE_KEY, k.__rowId!, { Depo: yeniAd }, stokSeed);
      }
    }
    store.pushToast("Kayıt güncellendi.", "success");
    setDuzenlenen(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Depo Listesi</h3>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryButtonClass}>
          <Plus size={14} />
          Depo Ekle
        </button>
      </div>

      <DataTable
        columns={DEPOLAR_COLUMNS}
        rows={rows}
        searchable
        searchPlaceholder="Depo adı ara..."
        rowKey={(r) => r.__rowId!}
        emptyMessage="Depo Kaydı Bulunamadı."
        renderRowActions={(r) =>
          r.__rowId?.startsWith("depo-seed-") ? null : (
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
          )
        }
      />

      {modalOpen ? (
        <Modal title="Depo Ekle" onClose={() => setModalOpen(false)}>
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2 rounded-lg bg-muted-bg px-3 py-2 text-xs text-muted-text">
              <Warehouse size={14} />
              Depo Kodu (otomatik): <span className="font-semibold text-foreground">{depoKodu}</span>
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Depo Adı
              <input
                value={ad}
                onChange={(e) => setAd(e.target.value)}
                placeholder="Örn. Merkez Depo"
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Şehir
              <select value={sehir} onChange={(e) => setSehir(e.target.value)} className={inputClass}>
                {CITY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              İlçe
              <input value={ilce} onChange={(e) => setIlce(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Yetkili
              <input value={yetkili} onChange={(e) => setYetkili(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Telefon
              <input value={telefon} onChange={(e) => setTelefon(e.target.value)} className={inputClass} />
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
          baslik="Depoyu Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Depo Kodu", label: "Depo Kodu", salt: true },
            { key: "Depo Adı", label: "Depo Adı", zorunlu: true },
            { key: "Şehir", label: "Şehir", tur: "secim", secenekler: CITY_OPTIONS },
            { key: "İlçe", label: "İlçe" },
            { key: "Yetkili", label: "Yetkili" },
            { key: "Telefon", label: "Telefon" },
            { key: "Durum", label: "Durum", tur: "secim", secenekler: ["Aktif", "Pasif"], zorunlu: true },
          ]}
          onKaydet={duzenlemeyiKaydet}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </div>
  );
}
