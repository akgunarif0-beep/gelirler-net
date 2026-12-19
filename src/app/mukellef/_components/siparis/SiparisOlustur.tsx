"use client";

import { useMemo, useRef, useState } from "react";
import { Plus, Search, User, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore, type CariSecenek } from "@/lib/mukellef-store";
import { PRODUCT_CATALOG, BIRIM_OPTIONS, KDV_OPTIONS } from "@/lib/document-modules";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

export const SIPARIS_LISTESI_STORE_KEY = "siparis/siparis-listesi";

const SIPARIS_TIPI_OPTIONS = ["Satış Siparişi", "Alış Siparişi"];

const HIZLI_NOT_OPTIONS = [
  "Acil sipariş",
  "Stoktan karşılanacak",
  "Müşteri onayı bekleniyor",
  "Fiyat teyidi gerekli",
];

interface SiparisKalemi {
  id: string;
  urun: string;
  birim: string;
  miktar: string;
  birimFiyat: string;
  kdvRate: number;
}

function makeEmptyKalem(): SiparisKalemi {
  return {
    id: `sk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    urun: "",
    birim: "Adet",
    miktar: "1",
    birimFiyat: "0",
    kdvRate: 0.1,
  };
}

function parseNum(v: string): number {
  const n = Number(v);
  return Number.isNaN(n) ? 0 : n;
}

function formatTl(n: number) {
  return `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
}

function nowLocalInput() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function SiparisOlustur() {
  const store = useMukellefStore();

  const [musteriQuery, setMusteriQuery] = useState("");
  const [musteriSecili, setMusteriSecili] = useState<CariSecenek | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [siparisTarihi, setSiparisTarihi] = useState(nowLocalInput());
  const [siparisTipi, setSiparisTipi] = useState(SIPARIS_TIPI_OPTIONS[0]);
  const [temsilci, setTemsilci] = useState("");
  const [hizliNot, setHizliNot] = useState("");

  const [kalemler, setKalemler] = useState<SiparisKalemi[]>([makeEmptyKalem()]);

  const musteriEslesenler = useMemo(() => {
    const q = musteriQuery.trim().toLowerCase();
    if (!q) return [];
    return (store?.cariler ?? []).filter((m) => m.name.toLowerCase().includes(q)).slice(0, 8);
  }, [musteriQuery, store?.cariler]);

  const musteriSec = (m: CariSecenek) => {
    setMusteriSecili(m);
    setMusteriQuery(m.name);
    setDropdownOpen(false);
  };

  const guncelleKalem = (id: string, patch: Partial<SiparisKalemi>) => {
    setKalemler((prev) => prev.map((k) => (k.id === id ? { ...k, ...patch } : k)));
  };

  const urunSec = (id: string, urunAdi: string) => {
    const match = PRODUCT_CATALOG.find((p) => p.name === urunAdi);
    if (match) {
      guncelleKalem(id, { urun: urunAdi, birim: match.birim, birimFiyat: String(match.fiyat) });
    } else {
      guncelleKalem(id, { urun: urunAdi });
    }
  };

  const kalemEkle = () => setKalemler((prev) => [...prev, makeEmptyKalem()]);
  const kalemSil = (id: string) => setKalemler((prev) => (prev.length > 1 ? prev.filter((k) => k.id !== id) : prev));

  const hesaplaKalem = (k: SiparisKalemi) => {
    const tutar = parseNum(k.miktar) * parseNum(k.birimFiyat);
    const kdvTutari = tutar * k.kdvRate;
    return { tutar, kdvTutari, toplam: tutar + kdvTutari };
  };

  const totals = useMemo(() => {
    let araToplam = 0;
    let genelToplam = 0;
    for (const k of kalemler) {
      const c = hesaplaKalem(k);
      araToplam += c.tutar;
      genelToplam += c.toplam;
    }
    return { araToplam, genelToplam };
  }, [kalemler]);

  const resetForm = () => {
    setMusteriQuery("");
    setMusteriSecili(null);
    setSiparisTarihi(nowLocalInput());
    setSiparisTipi(SIPARIS_TIPI_OPTIONS[0]);
    setTemsilci("");
    setHizliNot("");
    setKalemler([makeEmptyKalem()]);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!musteriSecili) {
      store?.pushToast("Lütfen bir cari seçiniz.", "destructive");
      return;
    }
    const gecerliKalemler = kalemler.filter((k) => k.urun.trim());
    if (gecerliKalemler.length === 0) {
      store?.pushToast("Lütfen en az bir ürün/hizmet kalemi ekleyiniz.", "destructive");
      return;
    }
    const siparisNo = `SIP-2026${String(1000 + Math.floor(Math.random() * 8999))}`;
    const tarihObj = new Date(siparisTarihi);
    store?.addExtraRow(
      SIPARIS_LISTESI_STORE_KEY,
      {
        __rowId: `siparis-${Date.now()}`,
        Tarih: Number.isNaN(tarihObj.getTime()) ? "—" : tarihObj.toLocaleDateString("tr-TR"),
        "Sipariş No": siparisNo,
        "Cari Hesap": musteriSecili.name,
        Temsilci: temsilci.trim() || "—",
        Not: hizliNot || "—",
        Tutar: formatTl(totals.genelToplam),
        Durum: "Taslak",
        "Sipariş Tipi": siparisTipi,
      },
      [],
    );
    store?.pushToast("Sipariş oluşturuldu.", "success");
    resetForm();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
              <User size={16} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground">Müşteri Bilgileri</h2>
              <p className="text-xs text-muted-text">Sipariş verilecek cariyi seçin.</p>
            </div>
          </div>

          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
            <input
              ref={inputRef}
              value={musteriQuery}
              onChange={(e) => {
                setMusteriQuery(e.target.value);
                setMusteriSecili(null);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
              placeholder="Müşteri Ünvanı ara..."
              className="w-full rounded-lg border border-border bg-background py-2.5 pl-8 pr-3 text-sm outline-none focus:border-primary"
            />
            {dropdownOpen && musteriEslesenler.length > 0 ? (
              <div className="absolute left-0 top-[calc(100%+4px)] z-20 w-full overflow-hidden rounded-lg border border-border bg-card shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
                {musteriEslesenler.map((m) => (
                  <button
                    key={m.vkn}
                    type="button"
                    onMouseDown={() => musteriSec(m)}
                    className="block w-full px-3 py-2 text-left text-sm text-foreground hover:bg-muted-bg"
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-border pt-3 text-xs sm:grid-cols-2">
            <div className="flex justify-between gap-2">
              <span className="text-muted-text">Ünvan</span>
              <span className="font-medium text-foreground">{musteriSecili?.name ?? "—"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-text">V.K./T.C</span>
              <span className="font-medium text-foreground">{musteriSecili?.vkn ?? "—"}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-text">Adres</span>
              <span className="font-medium text-foreground">—</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-text">Tel</span>
              <span className="font-medium text-foreground">—</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-text">email</span>
              <span className="font-medium text-foreground">—</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-muted-text">İskonto</span>
              <span className="font-medium text-foreground">%0,00</span>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col gap-3.5">
          <h2 className="text-sm font-bold text-foreground">Sipariş Bilgileri</h2>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Sipariş Tarihi</span>
            <input type="datetime-local" value={siparisTarihi} onChange={(e) => setSiparisTarihi(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Sipariş Tipi</span>
            <select value={siparisTipi} onChange={(e) => setSiparisTipi(e.target.value)} className={inputClass}>
              {SIPARIS_TIPI_OPTIONS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Temsilci</span>
            <input value={temsilci} onChange={(e) => setTemsilci(e.target.value)} placeholder="Temsilci adı" className={inputClass} />
          </label>
        </Card>
      </div>

      <Card className="flex flex-col gap-3 p-0">
        <div className="flex items-center justify-between px-5 pt-4">
          <h3 className="text-sm font-bold text-foreground">Ürün / Hizmet</h3>
          <button type="button" onClick={kalemEkle} className={secondaryButtonClass}>
            <Plus size={13} />
            Satır Ekle
          </button>
        </div>
        <YatayKaydirma>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="px-3 py-2.5">Ürün/Hizmet</th>
                <th className="px-3 py-2.5">Miktar</th>
                <th className="px-3 py-2.5">Birim</th>
                <th className="px-3 py-2.5 text-right">B. Fiyat</th>
                <th className="px-3 py-2.5">KDV</th>
                <th className="px-3 py-2.5 text-right">Toplam</th>
                <th className="w-10 px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {kalemler.map((k) => {
                const c = hesaplaKalem(k);
                return (
                  <tr key={k.id} className="border-t border-border">
                    <td className="px-3 py-2">
                      <input
                        list={`siparis-urun-${k.id}`}
                        value={k.urun}
                        onChange={(e) => urunSec(k.id, e.target.value)}
                        placeholder="Ürün seçin veya yeni ürün ekleyin"
                        className="w-[220px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      />
                      <datalist id={`siparis-urun-${k.id}`}>
                        {PRODUCT_CATALOG.map((p) => (
                          <option key={p.name} value={p.name} />
                        ))}
                      </datalist>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        value={k.miktar}
                        onChange={(e) => guncelleKalem(k.id, { miktar: e.target.value })}
                        className="w-[70px] rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={k.birim}
                        onChange={(e) => guncelleKalem(k.id, { birim: e.target.value })}
                        className="w-[90px] rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                      >
                        {BIRIM_OPTIONS.map((b) => (
                          <option key={b}>{b}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2">
                      <input
                        type="number"
                        min={0}
                        value={k.birimFiyat}
                        onChange={(e) => guncelleKalem(k.id, { birimFiyat: e.target.value })}
                        className="w-[90px] rounded-lg border border-border bg-background px-2 py-1.5 text-right text-xs outline-none focus:border-primary"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <select
                        value={k.kdvRate}
                        onChange={(e) => guncelleKalem(k.id, { kdvRate: Number(e.target.value) })}
                        className="w-[100px] rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                      >
                        {KDV_OPTIONS.map((opt) => (
                          <option key={opt.label} value={opt.rate}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2 text-right text-xs font-semibold text-foreground">{formatTl(c.toplam)}</td>
                    <td className="px-3 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => kalemSil(k.id)}
                        disabled={kalemler.length <= 1}
                        aria-label="Satırı sil"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <X size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </YatayKaydirma>
        <div className="h-1" />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-foreground">Hızlı Not</span>
          <select value={hizliNot} onChange={(e) => setHizliNot(e.target.value)} className={inputClass}>
            <option value="">Sipariş Açıklaması Seçin</option>
            {HIZLI_NOT_OPTIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Card>

        <Card className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-text">Ara Toplam</span>
            <span className="font-semibold text-foreground">{formatTl(totals.araToplam)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2.5 text-sm">
            <span className="font-bold text-foreground">Genel Toplam</span>
            <span className="font-bold text-primary">{formatTl(totals.genelToplam)}</span>
          </div>
        </Card>
      </div>

      <div className="flex justify-end gap-2">
        <button type="submit" className={primaryButtonClass}>
          <Plus size={13} />
          Sipariş Ver
        </button>
      </div>
    </form>
  );
}
