"use client";

import { useMemo, useState } from "react";
import { Banknote, Landmark, ListOrdered, Pencil, Plus, Trash2 } from "lucide-react";
import { HESAP_HAREKETLERI_KEY } from "@/lib/odeme-hesap";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { BANKA_BORCLARI_STORE_KEY } from "@/lib/banka-borc";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass } from "../tanimlar/shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

const STORE_KEY = "nakit/kasa-ve-bankalar";
const HESAP_TURU_OPTIONS = ["Kasa Hesabı", "Banka Hesabı"];
const DOVIZ_OPTIONS = ["₺ - Türk Lirası", "$ - Amerikan Doları", "€ - Euro"];

interface Hesap {
  [key: string]: string;
  __rowId: string;
  "Hesap Adı": string;
  Tür: string;
  "Hesap Kodu": string;
  IBAN: string;
  Bakiye: string;
}

const SEED: Hesap[] = [
  {
    __rowId: "hesap-seed-1",
    "Hesap Adı": "HALK BANK",
    Tür: "Banka Hesabı",
    "Hesap Kodu": "—",
    IBAN: "—",
    Bakiye: "1.491.556,20 ₺",
  },
  {
    __rowId: "hesap-seed-2",
    "Hesap Adı": "HALKBANKASI BEŞİRLİ ŞUBESİ",
    Tür: "Banka Hesabı",
    "Hesap Kodu": "1544",
    IBAN: "TR31 0001 2001 5440 0009 1026 43",
    Bakiye: "-5.450.557,60 ₺",
  },
  {
    __rowId: "hesap-seed-3",
    "Hesap Adı": "NAKİT KASA",
    Tür: "Kasa Hesabı",
    "Hesap Kodu": "—",
    IBAN: "—",
    Bakiye: "-123.826,14 ₺",
  },
  {
    __rowId: "hesap-seed-4",
    "Hesap Adı": "TEST BANKA",
    Tür: "Banka Hesabı",
    "Hesap Kodu": "—",
    IBAN: "—",
    Bakiye: "73.484,01 ₺",
  },
  {
    __rowId: "hesap-seed-5",
    "Hesap Adı": "YAPI KREDİ",
    Tür: "Banka Hesabı",
    "Hesap Kodu": "—",
    IBAN: "—",
    Bakiye: "787.867,82 ₺",
  },
];

function parseTl(value: string) {
  const n = Number(value.replace(/[₺\s]/g, "").replace(/\./g, "").replace(",", "."));
  return Number.isNaN(n) ? 0 : n;
}

export function KasaVeBankalar() {
  const store = useMukellefStore();
  const seed = useMemo(() => SEED, []);
  const rows = (store?.getExtraRows(STORE_KEY, seed) ?? seed) as Hesap[];

  const [modalOpen, setModalOpen] = useState(false);
  const [hesapTuru, setHesapTuru] = useState(HESAP_TURU_OPTIONS[0]);
  const [hesapAdi, setHesapAdi] = useState("");
  const [hesapKodu, setHesapKodu] = useState("");
  const [dovizCinsi, setDovizCinsi] = useState(DOVIZ_OPTIONS[0]);
  const [acilisBakiyesi, setAcilisBakiyesi] = useState("");
  const [acilisTarihi, setAcilisTarihi] = useState("2026-09-23");

  const sil = (rowId: string) => store?.deleteExtraRow(STORE_KEY, rowId, seed);
  const hareketler = store?.getExtraRows(HESAP_HAREKETLERI_KEY, []) ?? [];
  const [hareketHesabi, setHareketHesabi] = useState<Hesap | null>(null);
  const [duzenlenen, setDuzenlenen] = useState<Hesap | null>(null);
  const duzenlemeyiKaydet = (patch: Record<string, string>) => {
    if (!duzenlenen || !store) return;
    const yeniAd = (patch["Hesap Adı"] ?? "").toLocaleUpperCase("tr-TR");
    const eskiAd = duzenlenen["Hesap Adı"];
    store.updateExtraRow(STORE_KEY, duzenlenen.__rowId, { ...patch, "Hesap Adı": yeniAd }, seed);
    // Hesap adı değişirse banka borçlarındaki "Ödeme Hesabı" bağlantısı da güncellenir.
    if (yeniAd && yeniAd !== eskiAd) {
      for (const b of store.getExtraRows(BANKA_BORCLARI_STORE_KEY, [])) {
        if (b["Ödeme Hesabı"] === eskiAd)
          store.updateExtraRow(BANKA_BORCLARI_STORE_KEY, b.__rowId!, { "Ödeme Hesabı": yeniAd }, []);
      }
    }
    store.pushToast("Hesap güncellendi.", "success");
    setDuzenlenen(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hesapAdi.trim()) {
      store?.pushToast("Lütfen hesap adı girin.", "destructive");
      return;
    }
    const bakiyeSayi = Number(acilisBakiyesi) || 0;
    store?.addExtraRow(
      STORE_KEY,
      {
        __rowId: `hesap-${Date.now()}`,
        "Hesap Adı": hesapAdi.trim().toLocaleUpperCase("tr-TR"),
        Tür: hesapTuru,
        "Hesap Kodu": hesapKodu.trim() || "—",
        IBAN: "—",
        Bakiye: `${bakiyeSayi.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺`,
      },
      seed,
    );
    store?.pushToast("Yeni hesap oluşturuldu.", "success");
    setModalOpen(false);
    setHesapAdi("");
    setHesapKodu("");
    setAcilisBakiyesi("");
  };

  return (
    <Card className="flex flex-col gap-3 p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
        <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Hesap Listesi</h3>
        <button type="button" onClick={() => setModalOpen(true)} className={primaryButtonClass}>
          <Plus size={13} />
          Yeni Hesap
        </button>
      </div>
      <YatayKaydirma>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
              <th className="px-5 py-2.5">Hesap Adı</th>
              <th className="px-5 py-2.5">Hesap Kodu</th>
              <th className="px-5 py-2.5">IBAN</th>
              <th className="px-5 py-2.5 text-right">Bakiye</th>
              <th className="px-5 py-2.5 text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const Icon = r.Tür === "Kasa Hesabı" ? Banknote : Landmark;
              const bakiyeSayi = parseTl(r.Bakiye);
              return (
                <tr key={r.__rowId} className="border-t border-border">
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
                        <Icon size={15} />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground">{r["Hesap Adı"]}</span>
                        <span className="text-[11px] text-muted-text">(₺) Türk Lirası</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-2.5 text-muted-text">{r["Hesap Kodu"]}</td>
                  <td className="px-5 py-2.5 text-muted-text">{r.IBAN}</td>
                  <td
                    className={`px-5 py-2.5 text-right font-semibold ${bakiyeSayi < 0 ? "text-destructive-text" : "text-success-text"}`}
                  >
                    {r.Bakiye}
                  </td>
                  <td className="px-5 py-2.5 text-right">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setHareketHesabi(r)}
                        aria-label={`${r["Hesap Adı"]} hareketleri`}
                        title="Fatura tahsilat / ödeme hareketleri"
                        className="flex h-7 items-center gap-1 rounded-lg px-1.5 text-xs text-muted-text hover:bg-primary/10 hover:text-primary"
                      >
                        <ListOrdered size={14} />
                        {hareketler.filter((h) => h.__hesapId === r.__rowId).length || ""}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDuzenlenen(r)}
                        aria-label={`${r["Hesap Adı"]} düzenle`}
                        title="Düzenle"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-primary/10 hover:text-primary"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => sil(r.__rowId)}
                        aria-label={`${r["Hesap Adı"]} sil`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </YatayKaydirma>
      <div className="px-5 pb-4 text-xs text-muted-text">Toplam {rows.length} kayıt.</div>

      {hareketHesabi ? (
        <Modal title={`${hareketHesabi["Hesap Adı"]} — Hareketler`} onClose={() => setHareketHesabi(null)} maxWidth="max-w-2xl">
          {(() => {
            const liste = hareketler
              .filter((h) => h.__hesapId === hareketHesabi.__rowId)
              .sort((a, b) => (b.__tarih ?? "").localeCompare(a.__tarih ?? ""));
            if (!liste.length)
              return (
                <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted-text">
                  Bu hesaba işlenmiş fatura tahsilatı veya ödemesi yok. Fatura listesinde tahsilat rozetine tıklayıp hesap seçerek işleyebilirsiniz.
                </p>
              );
            const toplam = liste.reduce((t, h) => t + (Number(h.__tutar) || 0), 0);
            return (
              <div className="flex flex-col gap-2">
                <YatayKaydirma className="rounded-xl border border-border">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                        <th className="whitespace-nowrap px-3 py-2">Tarih</th>
                        <th className="whitespace-nowrap px-3 py-2">Belge No</th>
                        <th className="whitespace-nowrap px-3 py-2">Açıklama</th>
                        <th className="whitespace-nowrap px-3 py-2 text-right">Tutar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {liste.map((h) => {
                        const t = Number(h.__tutar) || 0;
                        return (
                          <tr key={h.__rowId} className="border-t border-border">
                            <td className="whitespace-nowrap px-3 py-2">{h.Tarih}</td>
                            <td className="whitespace-nowrap px-3 py-2">{h["Belge No"]}</td>
                            <td className="whitespace-nowrap px-3 py-2"><span className="block max-w-[260px] truncate" title={h.Açıklama}>{h.Açıklama}</span></td>
                            <td className={`whitespace-nowrap px-3 py-2 text-right font-semibold tabular-nums ${t < 0 ? "text-destructive-text" : "text-success-text"}`}>
                              {t > 0 ? "+" : ""}
                              {t.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </YatayKaydirma>
                <div className="flex justify-between text-xs text-muted-text">
                  <span>{liste.length} hareket · fatura silinir ya da durumu değişirse hareket de düzeltilir.</span>
                  <span>
                    Net: <b className="text-foreground">{toplam.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺</b>
                  </span>
                </div>
              </div>
            );
          })()}
        </Modal>
      ) : null}

      {modalOpen ? (
        <Modal title="Hesap Ekle" onClose={() => setModalOpen(false)} maxWidth="max-w-lg">
          <form onSubmit={submit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Hesap Türü</span>
              <select value={hesapTuru} onChange={(e) => setHesapTuru(e.target.value)} className={inputClass}>
                {HESAP_TURU_OPTIONS.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Hesap Adı</span>
                <input value={hesapAdi} onChange={(e) => setHesapAdi(e.target.value)} required className={inputClass} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Hesap Kodu</span>
                <input value={hesapKodu} onChange={(e) => setHesapKodu(e.target.value)} className={inputClass} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Döviz Cinsi</span>
                <select value={dovizCinsi} onChange={(e) => setDovizCinsi(e.target.value)} className={inputClass}>
                  {DOVIZ_OPTIONS.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Açılış Bakiyesi</span>
                <input
                  type="number"
                  step={0.01}
                  value={acilisBakiyesi}
                  onChange={(e) => setAcilisBakiyesi(e.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
                <span className="font-medium text-foreground">Açılış Bakiyesi Tarihi</span>
                <input
                  type="date"
                  value={acilisTarihi}
                  onChange={(e) => setAcilisTarihi(e.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
            <button type="submit" className={primaryButtonClass}>
              <Plus size={13} />
              Kaydet
            </button>
          </form>
        </Modal>
      ) : null}
      {duzenlenen ? (
        <SatirDuzenleModal
          baslik="Hesabı Düzenle"
          satir={duzenlenen}
          alanlar={[
            { key: "Hesap Adı", label: "Hesap Adı", zorunlu: true, genis: true },
            { key: "Tür", label: "Hesap Türü", tur: "secim", secenekler: HESAP_TURU_OPTIONS, zorunlu: true },
            { key: "Hesap Kodu", label: "Hesap Kodu" },
            { key: "IBAN", label: "IBAN", genis: true, placeholder: "TR.." },
            { key: "Bakiye", label: "Bakiye", tur: "para" },
          ]}
          onKaydet={duzenlemeyiKaydet}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </Card>
  );
}
