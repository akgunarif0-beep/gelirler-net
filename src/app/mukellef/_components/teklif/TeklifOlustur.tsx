"use client";

import { useMemo, useRef, useState } from "react";
import { Plus, RefreshCw, Search, User, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { mukellefler } from "@/lib/mock-data";
import { PRODUCT_CATALOG, BIRIM_OPTIONS, KDV_OPTIONS, CURRENCY_OPTIONS } from "@/lib/document-modules";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";

export const TEKLIF_LISTESI_STORE_KEY = "teklif/teklif-listesi";

const VADE_SECENEKLERI = [
  { label: "AYNI GÜN", gun: 0 },
  { label: "7 GÜN", gun: 7 },
  { label: "14 GÜN", gun: 14 },
  { label: "30 GÜN", gun: 30 },
  { label: "60 GÜN", gun: 60 },
];

const HIZLI_NOT_OPTIONS = [
  "Fiyat 30 gün geçerlidir",
  "Stoklarla sınırlıdır",
  "KDV hariç fiyatlandırılmıştır",
  "Nakliye bedeli dahildir",
];

interface TeklifKalemi {
  id: string;
  urun: string;
  birim: string;
  miktar: string;
  birimFiyat: string;
  kdvRate: number;
}

function makeEmptyKalem(): TeklifKalemi {
  return {
    id: `tk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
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

const CURRENCY_SYMBOLS: Record<string, string> = { TRY: "₺", USD: "$", EUR: "€", GBP: "£" };

function formatTutar(n: number, currency: string) {
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency;
  return `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${symbol}`;
}

function nowLocalInput() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function addDays(localInput: string, days: number): string {
  const d = new Date(localInput);
  if (Number.isNaN(d.getTime())) return localInput;
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function TeklifOlustur() {
  const store = useMukellefStore();

  const [musteriQuery, setMusteriQuery] = useState("");
  const [musteriSecili, setMusteriSecili] = useState<(typeof mukellefler)[number] | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const [teklifTarihi, setTeklifTarihi] = useState(nowLocalInput());
  const [vadeSecim, setVadeSecim] = useState(0);
  const [vadeTarihi, setVadeTarihi] = useState(nowLocalInput());
  const [dovizCinsiIdx, setDovizCinsiIdx] = useState(0);
  const [hizliNot, setHizliNot] = useState("");

  const [kalemler, setKalemler] = useState<TeklifKalemi[]>([makeEmptyKalem()]);

  const dovizCinsi = CURRENCY_OPTIONS[dovizCinsiIdx];

  const musteriEslesenler = useMemo(() => {
    const q = musteriQuery.trim().toLowerCase();
    if (!q) return [];
    return mukellefler.filter((m) => m.name.toLowerCase().includes(q)).slice(0, 8);
  }, [musteriQuery]);

  const musteriSec = (m: (typeof mukellefler)[number]) => {
    setMusteriSecili(m);
    setMusteriQuery(m.name);
    setDropdownOpen(false);
  };

  const vadeSec = (gun: number) => {
    setVadeSecim(gun);
    setVadeTarihi(addDays(teklifTarihi, gun));
  };

  const dovizDegistir = () => {
    const next = (dovizCinsiIdx + 1) % CURRENCY_OPTIONS.length;
    setDovizCinsiIdx(next);
    store?.pushToast(`Döviz cinsi ${CURRENCY_OPTIONS[next]} olarak değiştirildi.`, "info");
  };

  const guncelleKalem = (id: string, patch: Partial<TeklifKalemi>) => {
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

  const hesaplaKalem = (k: TeklifKalemi) => {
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
    setTeklifTarihi(nowLocalInput());
    setVadeSecim(0);
    setVadeTarihi(nowLocalInput());
    setDovizCinsiIdx(0);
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
    const teklifNo = `2026-${String(1000000 + Math.floor(Math.random() * 899999))}`;
    const tarihObj = new Date(teklifTarihi);
    const vadeObj = new Date(vadeTarihi);
    store?.addExtraRow(
      TEKLIF_LISTESI_STORE_KEY,
      {
        __rowId: `teklif-${Date.now()}`,
        Tarih: Number.isNaN(tarihObj.getTime()) ? "—" : tarihObj.toLocaleDateString("tr-TR"),
        "Teklif No": teklifNo,
        "Cari Hesap": musteriSecili.name,
        "Vade Tarihi": Number.isNaN(vadeObj.getTime()) ? "—" : vadeObj.toISOString(),
        "Vade Tarihi Görünen": Number.isNaN(vadeObj.getTime())
          ? "—"
          : vadeObj.toLocaleDateString("tr-TR") + " " + vadeObj.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }),
        Tutar: formatTutar(totals.genelToplam, dovizCinsi),
        Not: hizliNot || "—",
        Durum: "Onay Bekliyor",
      },
      [],
    );
    store?.pushToast("Teklif oluşturuldu.", "success");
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
              <p className="text-xs text-muted-text">Teklif verilecek cariyi seçin.</p>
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

          <button
            type="button"
            onClick={dovizDegistir}
            className={`${secondaryButtonClass} self-start`}
            title="Kalemlerin para birimini değiştirir (kur dönüşümü uygulanmaz)."
          >
            <RefreshCw size={13} />
            Döviz Kuru Değiştir ({dovizCinsi})
          </button>
        </Card>

        <Card className="flex flex-col gap-3.5">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-sm font-bold text-foreground">Teklif Bilgileri</h2>
            <div className="rounded-lg border border-dashed border-border px-2.5 py-1.5 text-right text-[11px] text-primary">
              Teklif No
              <div className="font-semibold">Matbu Evrak No</div>
            </div>
          </div>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Teklif Tarihi</span>
            <input
              type="datetime-local"
              value={teklifTarihi}
              onChange={(e) => {
                setTeklifTarihi(e.target.value);
                setVadeTarihi(addDays(e.target.value, vadeSecim));
              }}
              className={inputClass}
            />
          </label>

          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-foreground">Vade Tarihi: ({VADE_SECENEKLERI.find((v) => v.gun === vadeSecim)?.label ?? "AYNI GÜN"})</span>
            <div className="flex flex-wrap gap-1.5">
              {VADE_SECENEKLERI.map((v) => (
                <button
                  key={v.label}
                  type="button"
                  onClick={() => vadeSec(v.gun)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    vadeSecim === v.gun ? "bg-primary text-white" : "bg-muted-bg text-muted-text hover:text-foreground"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Vade Tarihi</span>
            <input
              type="datetime-local"
              value={vadeTarihi}
              onChange={(e) => setVadeTarihi(e.target.value)}
              className={inputClass}
            />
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
        <div className="overflow-x-auto">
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
                        list={`teklif-urun-${k.id}`}
                        value={k.urun}
                        onChange={(e) => urunSec(k.id, e.target.value)}
                        placeholder="Ürün seçin veya yeni ürün ekleyin"
                        className="w-[220px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      />
                      <datalist id={`teklif-urun-${k.id}`}>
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
                    <td className="px-3 py-2 text-right text-xs font-semibold text-foreground">
                      {formatTutar(c.toplam, dovizCinsi)}
                    </td>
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
        </div>
        <div className="h-1" />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-foreground">Hızlı Not</span>
          <select value={hizliNot} onChange={(e) => setHizliNot(e.target.value)} className={inputClass}>
            <option value="">Teklif Açıklaması Seçin</option>
            {HIZLI_NOT_OPTIONS.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </Card>

        <Card className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-text">Ara Toplam</span>
            <span className="font-semibold text-foreground">{formatTutar(totals.araToplam, dovizCinsi)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-border pt-2.5 text-sm">
            <span className="font-bold text-foreground">Genel Toplam</span>
            <span className="font-bold text-primary">{formatTutar(totals.genelToplam, dovizCinsi)}</span>
          </div>
        </Card>
      </div>

      <div className="flex justify-end gap-2">
        <button type="submit" className={primaryButtonClass}>
          <Plus size={13} />
          Teklif Oluştur
        </button>
      </div>
    </form>
  );
}
