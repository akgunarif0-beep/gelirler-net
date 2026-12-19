"use client";

import { useMemo, useState } from "react";
import { Plus, Ruler, Trash2, Pencil } from "lucide-react";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "./StokKartiEkle";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { GIB_BIRIM_SETLERI, GIB_BIRIMLERI } from "@/lib/gib-birimler";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

export const BIRIMLER_STORE_KEY = "stok/birimler";

export const BIRIM_SETI_OPTIONS: string[] = [...GIB_BIRIM_SETLERI];

/** GİB UBL-TR birim kodlarından oluşan hazır birim setleri (bkz. src/lib/gib-birimler.ts).
 * Bu liste demo değil başvuru verisidir: her hesapta hazır gelir. */
export function buildSeedBirimRows(): Record<string, string>[] {
  return GIB_BIRIMLERI.map((b) => ({
    __rowId: `birim-seed-${b.kod}`,
    "Birim Seti": b.set,
    "Birim Adı": b.ad,
    Kısaltma: b.kisaltma,
    "GİB Kodu": b.kod,
    Çarpan1: b.carpan,
    Çarpan2: "1",
    Anabirim: b.ana ? "Evet" : "Hayır",
    Sıra: String(b.sira),
    Durum: "Aktif",
  }));
}

export function Birimler() {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedBirimRows(), []);
  const rows = store?.getExtraRows(BIRIMLER_STORE_KEY, seed) ?? seed;

  const [modalOpen, setModalOpen] = useState(false);
  const [birimSeti, setBirimSeti] = useState(BIRIM_SETI_OPTIONS[0]);
  const [ad, setAd] = useState("");
  const [kisaltma, setKisaltma] = useState("");
  const [gibKodu, setGibKodu] = useState("");
  const [carpan1, setCarpan1] = useState("1");
  const [carpan2, setCarpan2] = useState("1");
  const [anabirim, setAnabirim] = useState(false);
  const [sira, setSira] = useState("1");
  const [durumAktif, setDurumAktif] = useState(true);

  const grouped = useMemo(() => {
    const map = new Map<string, Record<string, string>[]>();
    for (const seti of BIRIM_SETI_OPTIONS) map.set(seti, []);
    for (const r of rows) {
      const seti = r["Birim Seti"] ?? "Diğer";
      if (!map.has(seti)) map.set(seti, []);
      map.get(seti)!.push(r);
    }
    return map;
  }, [rows]);

  const resetForm = () => {
    setBirimSeti(BIRIM_SETI_OPTIONS[0]);
    setAd("");
    setKisaltma("");
    setGibKodu("");
    setCarpan1("1");
    setCarpan2("1");
    setAnabirim(false);
    setSira("1");
    setDurumAktif(true);
  };

  const kaydet = () => {
    if (!ad.trim()) {
      store?.pushToast("Lütfen birim adı giriniz.", "destructive");
      return;
    }
    store?.addExtraRow(
      BIRIMLER_STORE_KEY,
      {
        __rowId: `birim-${Date.now()}`,
        "Birim Seti": birimSeti,
        "Birim Adı": ad.trim(),
        Kısaltma: kisaltma.trim() || ad.trim().slice(0, 2),
        "GİB Kodu": gibKodu.trim().toUpperCase() || "—",
        Çarpan1: carpan1 || "1",
        Çarpan2: carpan2 || "1",
        Anabirim: anabirim ? "Evet" : "Hayır",
        Sıra: sira || "1",
        Durum: durumAktif ? "Aktif" : "Pasif",
      },
      seed,
    );
    store?.pushToast("Birim eklendi.", "success");
    resetForm();
    setModalOpen(false);
  };

  const sil = (rowId: string) => store?.deleteExtraRow(BIRIMLER_STORE_KEY, rowId, seed);
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);
  const duzenlemeyiKaydet = (patch: Record<string, string>) => {
    if (!duzenlenen || !store) return;
    store.updateExtraRow(BIRIMLER_STORE_KEY, duzenlenen.__rowId!, patch, seed);
    const eskiAd = duzenlenen["Birim Adı"];
    const yeniAd = patch["Birim Adı"];
    if (yeniAd && yeniAd !== eskiAd) {
      // Ad değişince bu birimı kullanan stok kartları da güncellenir.
      const stokSeed = buildSeedStokRows();
      for (const k of store.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed)) {
        if (k["Birim"] === eskiAd)
          store.updateExtraRow(STOK_LISTESI_STORE_KEY, k.__rowId!, { Birim: yeniAd }, stokSeed);
      }
    }
    store.pushToast("Kayıt güncellendi.", "success");
    setDuzenlenen(null);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Birim Setleri</h3>
          <p className="text-xs text-muted-text">
            GİB UBL-TR kod listesindeki birimler hazır gelir; e-Fatura&apos;da &quot;GİB Kodu&quot; kullanılır. Çarpan1,
            setin anabirimine göre karşılıktır.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryButtonClass}>
          <Plus size={14} />
          Birim Ekle
        </button>
      </div>

      <div className="flex flex-col gap-4">
        {BIRIM_SETI_OPTIONS.map((seti) => {
          const setRows = grouped.get(seti) ?? [];
          return (
            <Card key={seti} className="flex flex-col gap-3 p-0">
              <div className="flex items-center gap-2 border-b border-border px-5 py-3">
                <Ruler size={14} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">{seti}</h3>
                <span className="text-xs text-muted-text">({setRows.length} birim)</span>
              </div>
              <YatayKaydirma>
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="bg-muted-bg">
                      {["Birim Adı", "Kısaltma", "GİB Kodu", "Çarpan1", "Çarpan2", "Anabirim", "Sıra", "Durum", ""].map(
                        (h) => (
                          <th
                            key={h}
                            className="whitespace-nowrap px-4 py-2 text-left text-xs font-semibold text-muted-text"
                          >
                            {h}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {setRows.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-5 text-center text-sm text-muted-text">
                          Bu sette birim tanımlı değil.
                        </td>
                      </tr>
                    ) : (
                      setRows
                        .slice()
                        .sort((a, b) => Number(a.Sıra) - Number(b.Sıra))
                        .map((r) => (
                          <tr key={r.__rowId} className="border-t border-border hover:bg-muted-bg/50">
                            <td className="whitespace-nowrap px-4 py-2 font-medium text-foreground">
                              {r["Birim Adı"]}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2 text-muted-text">{r.Kısaltma}</td>
                            <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-foreground">
                              {r["GİB Kodu"] ?? "—"}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2 text-muted-text">{r.Çarpan1}</td>
                            <td className="whitespace-nowrap px-4 py-2 text-muted-text">{r.Çarpan2}</td>
                            <td className="whitespace-nowrap px-4 py-2">
                              {r.Anabirim === "Evet" ? (
                                <Badge tone="info">Anabirim</Badge>
                              ) : (
                                <span className="text-muted-text">—</span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-4 py-2 text-muted-text">{r.Sıra}</td>
                            <td className="whitespace-nowrap px-4 py-2">
                              <Badge tone={r.Durum === "Aktif" ? "success" : "muted"}>{r.Durum}</Badge>
                            </td>
                            <td className="whitespace-nowrap px-4 py-2 text-right">
                              {r.__rowId?.startsWith("birim-seed-") ? null : (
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
                              )}
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </YatayKaydirma>
            </Card>
          );
        })}
      </div>

      {modalOpen ? (
        <Modal title="Birim Ekle" onClose={() => setModalOpen(false)}>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Birim Seti
              <select value={birimSeti} onChange={(e) => setBirimSeti(e.target.value)} className={inputClass}>
                {BIRIM_SETI_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Birim Adı
              <input
                value={ad}
                onChange={(e) => setAd(e.target.value)}
                placeholder="Örn. Paket"
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Kısaltma
              <input
                value={kisaltma}
                onChange={(e) => setKisaltma(e.target.value)}
                placeholder="Örn. Pk"
                className={inputClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              GİB Birim Kodu
              <input
                value={gibKodu}
                onChange={(e) => setGibKodu(e.target.value)}
                placeholder="Örn. C62 (e-Fatura'da kullanılır)"
                className={inputClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
                Çarpan1
                <input value={carpan1} onChange={(e) => setCarpan1(e.target.value)} className={inputClass} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
                Çarpan2
                <input value={carpan2} onChange={(e) => setCarpan2(e.target.value)} className={inputClass} />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Sıra
              <input value={sira} onChange={(e) => setSira(e.target.value)} className={inputClass} />
            </label>
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <span className="text-xs font-semibold text-muted-text">Anabirim</span>
              <Toggle checked={anabirim} onChange={() => setAnabirim((v) => !v)} label="Anabirim" />
            </div>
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
          baslik="Birimi Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Birim Seti", label: "Birim Seti", tur: "secim", secenekler: BIRIM_SETI_OPTIONS, zorunlu: true },
            { key: "Birim Adı", label: "Birim Adı", zorunlu: true },
            { key: "Kısaltma", label: "Kısaltma" },
            { key: "GİB Kodu", label: "GİB Kodu", placeholder: "Ör. C62" },
            { key: "Çarpan1", label: "Çarpan 1", tur: "sayi" },
            { key: "Çarpan2", label: "Çarpan 2", tur: "sayi" },
            { key: "Anabirim", label: "Anabirim", tur: "secim", secenekler: ["Evet", "Hayır"], zorunlu: true },
            { key: "Sıra", label: "Sıra", tur: "sayi" },
            { key: "Durum", label: "Durum", tur: "secim", secenekler: ["Aktif", "Pasif"], zorunlu: true },
          ]}
          onKaydet={duzenlemeyiKaydet}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </div>
  );
}
