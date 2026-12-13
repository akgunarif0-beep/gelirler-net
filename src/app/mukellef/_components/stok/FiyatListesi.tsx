"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2, Pencil } from "lucide-react";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { DataTable } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";

export const FIYAT_LISTESI_STOK_STORE_KEY = "stok/fiyat-listesi";

const LISTE_TIPI_OPTIONS = ["SATIŞ", "ALIŞ"];

export function buildSeedFiyatListesiRows(): Record<string, string>[] {
  return [
    {
      __rowId: "fl-seed-0",
      "Liste Adı": "Perakende Satış Fiyat Listesi",
      "Liste Tipi": "SATIŞ",
      "İskonto Oranı": "%0",
      "Liste Sırası": "1",
      Durum: "Aktif",
    },
    {
      __rowId: "fl-seed-1",
      "Liste Adı": "Toptan Satış Fiyat Listesi",
      "Liste Tipi": "SATIŞ",
      "İskonto Oranı": "%15",
      "Liste Sırası": "2",
      Durum: "Aktif",
    },
    {
      __rowId: "fl-seed-2",
      "Liste Adı": "Tedarikçi Alış Fiyat Listesi",
      "Liste Tipi": "ALIŞ",
      "İskonto Oranı": "%5",
      "Liste Sırası": "3",
      Durum: "Aktif",
    },
  ];
}

const FIYAT_LISTESI_COLUMNS = [
  { key: "Liste Adı", label: "Liste Adı" },
  { key: "Liste Tipi", label: "Liste Tipi" },
  { key: "İskonto Oranı", label: "İskonto Oranı" },
  { key: "Liste Sırası", label: "Liste Sırası" },
  { key: "Durum", label: "Durum" },
];

export function FiyatListesi() {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedFiyatListesiRows(), []);
  const rows = store?.getExtraRows(FIYAT_LISTESI_STOK_STORE_KEY, seed) ?? seed;

  const [modalOpen, setModalOpen] = useState(false);
  const [ad, setAd] = useState("");
  const [tip, setTip] = useState(LISTE_TIPI_OPTIONS[0]);
  const [iskonto, setIskonto] = useState("0");
  const [sira, setSira] = useState(String(rows.length + 1));
  const [durumAktif, setDurumAktif] = useState(true);

  const resetForm = () => {
    setAd("");
    setTip(LISTE_TIPI_OPTIONS[0]);
    setIskonto("0");
    setSira(String(rows.length + 2));
    setDurumAktif(true);
  };

  const kaydet = () => {
    if (!ad.trim()) {
      store?.pushToast("Lütfen liste adı giriniz.", "destructive");
      return;
    }
    store?.addExtraRow(
      FIYAT_LISTESI_STOK_STORE_KEY,
      {
        __rowId: `fl-${Date.now()}`,
        "Liste Adı": ad.trim(),
        "Liste Tipi": tip,
        "İskonto Oranı": `%${iskonto || "0"}`,
        "Liste Sırası": sira || String(rows.length + 1),
        Durum: durumAktif ? "Aktif" : "Pasif",
      },
      seed,
    );
    store?.pushToast("Fiyat listesi eklendi.", "success");
    resetForm();
    setModalOpen(false);
  };

  const sil = (rowId: string) => store?.deleteExtraRow(FIYAT_LISTESI_STOK_STORE_KEY, rowId, seed);
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);
  const duzenlemeyiKaydet = (patch: Record<string, string>) => {
    if (!duzenlenen || !store) return;
    store.updateExtraRow(FIYAT_LISTESI_STOK_STORE_KEY, duzenlenen.__rowId!, patch, seed);
    store.pushToast("Kayıt güncellendi.", "success");
    setDuzenlenen(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Fiyat Listeleri</h3>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryButtonClass}>
          <Plus size={14} />
          Fiyat Listesi Ekle
        </button>
      </div>

      <DataTable
        columns={FIYAT_LISTESI_COLUMNS}
        rows={rows}
        searchable
        searchPlaceholder="Liste adı ara..."
        rowKey={(r) => r.__rowId!}
        emptyMessage="Fiyat Listesi Kaydı Bulunamadı."
        renderRowActions={(r) =>
          r.__rowId?.startsWith("fl-seed-") ? null : (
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
        <Modal title="Fiyat Listesi Ekle" onClose={() => setModalOpen(false)}>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Liste Adı
              <input
                value={ad}
                onChange={(e) => setAd(e.target.value)}
                placeholder="Örn. Bayi Fiyat Listesi"
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Liste Tipi
              <select value={tip} onChange={(e) => setTip(e.target.value)} className={inputClass}>
                {LISTE_TIPI_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              İskonto Oranı (%)
              <input
                type="number"
                value={iskonto}
                onChange={(e) => setIskonto(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Liste Sırası
              <input type="number" value={sira} onChange={(e) => setSira(e.target.value)} className={inputClass} />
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
          baslik="Fiyat Listesini Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Liste Adı", label: "Liste Adı", zorunlu: true, genis: true },
            { key: "Liste Tipi", label: "Liste Tipi", tur: "secim", secenekler: LISTE_TIPI_OPTIONS, zorunlu: true },
            { key: "İskonto Oranı", label: "İskonto Oranı", placeholder: "%0" },
            { key: "Liste Sırası", label: "Liste Sırası", tur: "sayi" },
            { key: "Durum", label: "Durum", tur: "secim", secenekler: ["Aktif", "Pasif"], zorunlu: true },
          ]}
          onKaydet={duzenlemeyiKaydet}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </div>
  );
}
