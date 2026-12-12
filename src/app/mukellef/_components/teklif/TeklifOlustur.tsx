"use client";

import { useMemo, useState } from "react";
import { FileText, Plus, RefreshCw, Save, Search, User, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore, type CariSecenek } from "@/lib/mukellef-store";
import { PRODUCT_CATALOG, BIRIM_OPTIONS, KDV_OPTIONS, CURRENCY_OPTIONS } from "@/lib/document-modules";
import {
  formatSayi,
  hesaplaTeklif,
  sonrakiTeklifNo,
  type TeklifKalemVerisi,
  type TeklifVerisi,
} from "@/lib/teklif";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { STOK_LISTESI_STORE_KEY } from "../stok/StokKartiEkle";
import { teklifPdfAc } from "./teklif-ortak";

export const TEKLIF_LISTESI_STORE_KEY = "teklif/teklif-listesi";

const VADE_SECENEKLERI = [
  { label: "AYNI GÜN", gun: 0 },
  { label: "7 GÜN", gun: 7 },
  { label: "14 GÜN", gun: 14 },
  { label: "30 GÜN", gun: 30 },
  { label: "60 GÜN", gun: 60 },
];

const HAZIR_NOTLAR = [
  "Fiyatlarımıza KDV dahil değildir.",
  "Teslimat, sipariş onayından itibaren 3 iş günü içinde yapılır.",
  "Ödeme: %50 sipariş ile, %50 teslimatta.",
  "Stoklarla sınırlıdır.",
  "Nakliye bedeli fiyatlara dahildir.",
  "Kurulum ve eğitim ücretsizdir.",
];

interface KalemForm {
  id: string;
  urun: string;
  aciklama: string;
  birim: string;
  miktar: string;
  birimFiyat: string;
  kdvOran: number;
  iskontoOran: string;
}

function yeniKalem(kdvOran = 20): KalemForm {
  return {
    id: `tk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    urun: "",
    aciklama: "",
    birim: "Adet",
    miktar: "1",
    birimFiyat: "",
    kdvOran,
    iskontoOran: "",
  };
}

function sayi(v: string): number {
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}

/** "1.250,50 ₺" → 1250.5 */
function trSayi(v: string | undefined): number {
  const temiz = (v ?? "").replace(/[^0-9.,]/g, "").replace(/\./g, "").replace(",", ".");
  const n = parseFloat(temiz);
  return Number.isFinite(n) ? n : 0;
}

const CURRENCY_SYMBOLS: Record<string, string> = { TRY: "₺", USD: "$", EUR: "€", GBP: "£" };
const formatTutar = (n: number, doviz: string) => `${formatSayi(n)} ${CURRENCY_SYMBOLS[doviz] ?? doviz}`;

function yerelSimdi() {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function gunEkle(yerel: string, gun: number): string {
  const d = new Date(yerel);
  if (Number.isNaN(d.getTime())) return yerel;
  d.setDate(d.getDate() + gun);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

const kucukInput =
  "rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary";

export function TeklifOlustur() {
  const store = useMukellefStore();
  const demo = store?.demo ?? true;

  const mevcutNolar = useMemo(
    () => (store?.getExtraRows(TEKLIF_LISTESI_STORE_KEY, []) ?? []).map((r) => r["Teklif No"] ?? ""),
    [store],
  );

  // Ürün önerileri: stok kartları (demo'da örnek katalog da)
  const urunler = useMemo(() => {
    const stok = (store?.getExtraRows(STOK_LISTESI_STORE_KEY, []) ?? [])
      .filter((r) => r["Stok Adı"])
      .map((r) => ({
        name: r["Stok Adı"],
        birim: r.Birim || "Adet",
        fiyat: trSayi(r["Satış Fiyatı"]),
        kdv: trSayi(r["KDV Oranı"]) || 20,
      }));
    const demoKatalog = demo ? PRODUCT_CATALOG.map((p) => ({ ...p, kdv: 20 })) : [];
    return [...stok, ...demoKatalog];
  }, [store, demo]);

  const [musteriQuery, setMusteriQuery] = useState("");
  const [musteri, setMusteri] = useState<CariSecenek | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const [teklifNo, setTeklifNo] = useState(() => sonrakiTeklifNo(mevcutNolar));
  const [teklifTarihi, setTeklifTarihi] = useState(yerelSimdi);
  const [vadeSecim, setVadeSecim] = useState(7);
  const [vadeTarihi, setVadeTarihi] = useState(() => gunEkle(yerelSimdi(), 7));
  const [dovizIdx, setDovizIdx] = useState(0);
  const [proje, setProje] = useState("Genel");
  const [temsilci, setTemsilci] = useState(store?.genelAyarlar?.contactName ?? "");
  const [lokasyon, setLokasyon] = useState("Merkez");
  const [termin, setTermin] = useState("");
  const [gecerlilikSure, setGecerlilikSure] = useState("7");
  const [gecerlilikBirim, setGecerlilikBirim] = useState<"İş Günü" | "Gün">("İş Günü");
  const [kalemler, setKalemler] = useState<KalemForm[]>(() => [yeniKalem()]);
  const [altIskonto, setAltIskonto] = useState("");
  const [aciklama, setAciklama] = useState("");

  const doviz = CURRENCY_OPTIONS[dovizIdx];

  const eslesen = useMemo(() => {
    const q = musteriQuery.trim().toLocaleLowerCase("tr-TR");
    const liste = store?.cariler ?? [];
    return (q ? liste.filter((m) => m.name.toLocaleLowerCase("tr-TR").includes(q)) : liste).slice(0, 8);
  }, [musteriQuery, store?.cariler]);

  const musteriSec = (m: CariSecenek) => {
    setMusteri(m);
    setMusteriQuery(m.name);
    setDropdownOpen(false);
    // Carinin tanımlı iskontosu varsa boş satırlara uygula
    const isk = trSayi(m.iskonto);
    if (isk > 0) setKalemler((prev) => prev.map((k) => (k.iskontoOran ? k : { ...k, iskontoOran: String(isk) })));
  };

  const guncelle = (id: string, patch: Partial<KalemForm>) =>
    setKalemler((prev) => prev.map((k) => (k.id === id ? { ...k, ...patch } : k)));

  const urunSec = (id: string, ad: string) => {
    const u = urunler.find((p) => p.name === ad);
    guncelle(id, u ? { urun: ad, birim: u.birim, birimFiyat: u.fiyat ? String(u.fiyat) : "", kdvOran: u.kdv } : { urun: ad });
  };

  const veriOlustur = (): TeklifVerisi => ({
    teklifNo: teklifNo.trim() || sonrakiTeklifNo(mevcutNolar),
    teklifTarihi,
    vadeTarihi,
    doviz,
    proje: proje.trim(),
    temsilci: temsilci.trim(),
    lokasyon: lokasyon.trim(),
    termin,
    gecerlilikSure: Math.max(0, Math.floor(sayi(gecerlilikSure))),
    gecerlilikBirim,
    musteri: {
      unvan: musteri?.name ?? musteriQuery.trim(),
      yetkili: musteri?.yetkili ?? "",
      adres: musteri?.adres ?? "",
      ilIlce: musteri?.ilIlce ?? "",
      vkn: musteri?.vkn ?? "",
      vergiDairesi: musteri?.vergiDairesi ?? "",
      telefon: musteri?.telefon ?? "",
      eposta: musteri?.eposta ?? "",
    },
    kalemler: kalemler
      .filter((k) => k.urun.trim())
      .map<TeklifKalemVerisi>((k) => ({
        urun: k.urun.trim(),
        aciklama: k.aciklama.trim(),
        miktar: sayi(k.miktar),
        birim: k.birim,
        birimFiyat: sayi(k.birimFiyat),
        kdvOran: k.kdvOran,
        iskontoOran: sayi(k.iskontoOran),
      })),
    altIskonto: sayi(altIskonto),
    aciklama: aciklama.trim(),
  });

  const toplam = useMemo(
    () =>
      hesaplaTeklif({
        kalemler: kalemler.map((k) => ({
          urun: k.urun,
          aciklama: "",
          miktar: sayi(k.miktar),
          birim: k.birim,
          birimFiyat: sayi(k.birimFiyat),
          kdvOran: k.kdvOran,
          iskontoOran: sayi(k.iskontoOran),
        })),
        altIskonto: sayi(altIskonto),
      }),
    [kalemler, altIskonto],
  );

  const dogrula = (): TeklifVerisi | null => {
    const v = veriOlustur();
    if (!v.musteri.unvan) {
      store?.pushToast("Lütfen bir müşteri (cari) seçin.", "destructive");
      return null;
    }
    if (v.kalemler.length === 0) {
      store?.pushToast("Lütfen en az bir ürün/hizmet satırı girin.", "destructive");
      return null;
    }
    return v;
  };

  const sifirla = () => {
    setMusteriQuery("");
    setMusteri(null);
    setTeklifTarihi(yerelSimdi());
    setVadeSecim(7);
    setVadeTarihi(gunEkle(yerelSimdi(), 7));
    setDovizIdx(0);
    setTermin("");
    setKalemler([yeniKalem()]);
    setAltIskonto("");
    setAciklama("");
  };

  const kaydet = (pdfAc: boolean) => {
    const v = dogrula();
    if (!v || !store) return;
    if (mevcutNolar.includes(v.teklifNo)) {
      store.pushToast(`${v.teklifNo} numaralı bir teklif zaten var. Lütfen farklı bir numara girin.`, "destructive");
      return;
    }
    const t = hesaplaTeklif(v);
    const vade = new Date(v.vadeTarihi);
    store.addExtraRow(
      TEKLIF_LISTESI_STORE_KEY,
      {
        __rowId: `teklif-${Date.now()}`,
        Tarih: new Date(v.teklifTarihi).toLocaleDateString("tr-TR"),
        "Teklif No": v.teklifNo,
        "Cari Hesap": v.musteri.unvan,
        "Vade Tarihi": Number.isNaN(vade.getTime()) ? "—" : vade.toISOString(),
        "Vade Tarihi Görünen": Number.isNaN(vade.getTime())
          ? "—"
          : `${vade.toLocaleDateString("tr-TR")} ${vade.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}`,
        Tutar: formatTutar(t.genelToplam, v.doviz),
        Not: v.aciklama ? v.aciklama.slice(0, 80) : "—",
        Durum: "Onay Bekliyor",
        Veri: JSON.stringify(v),
      },
      [],
    );
    store.pushToast(`${v.teklifNo} numaralı teklif oluşturuldu.`, "success");
    if (pdfAc) void teklifPdfAc(v, store);
    setTeklifNo(sonrakiTeklifNo([...mevcutNolar, v.teklifNo]));
    sifirla();
  };

  const onizle = () => {
    const v = dogrula();
    if (v) void teklifPdfAc(v, store);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        kaydet(false);
      }}
      className="flex flex-col gap-4 pb-4"
    >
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
              value={musteriQuery}
              onChange={(e) => {
                setMusteriQuery(e.target.value);
                setMusteri(null);
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
              placeholder={(store?.cariler.length ?? 0) > 0 ? "Müşteri ünvanı ara..." : "Önce Cari Ekle'den müşteri ekleyin"}
              className="w-full rounded-lg border border-border bg-background py-2.5 pl-8 pr-3 text-sm outline-none focus:border-primary"
            />
            {dropdownOpen && eslesen.length > 0 ? (
              <div className="absolute left-0 top-[calc(100%+4px)] z-20 w-full overflow-hidden rounded-lg border border-border bg-card shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
                {eslesen.map((m) => (
                  <button
                    key={`${m.name}-${m.vkn}`}
                    type="button"
                    onMouseDown={() => musteriSec(m)}
                    className="block w-full px-3 py-2 text-left text-sm text-foreground hover:bg-muted-bg"
                  >
                    {m.name}
                    {m.ilIlce ? <span className="ml-1.5 text-xs text-muted-text">{m.ilIlce}</span> : null}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-x-4 gap-y-1.5 border-t border-border pt-3 text-xs sm:grid-cols-2">
            {[
              ["Ünvan", musteri?.name],
              ["Yetkili", musteri?.yetkili],
              ["V.D. / No", [musteri?.vergiDairesi, musteri?.vkn].filter(Boolean).join(" / ")],
              ["Telefon", musteri?.telefon],
              ["Adres", [musteri?.adres, musteri?.ilIlce].filter(Boolean).join(" — ")],
              ["E-posta", musteri?.eposta],
            ].map(([e, d]) => (
              <div key={e} className="flex justify-between gap-2">
                <span className="shrink-0 text-muted-text">{e}</span>
                <span className="truncate text-right font-medium text-foreground" title={d || ""}>
                  {d || "—"}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDovizIdx((i) => (i + 1) % CURRENCY_OPTIONS.length)}
            className={`${secondaryButtonClass} self-start`}
            title="Teklifin para birimini değiştirir (kur dönüşümü uygulanmaz)."
          >
            <RefreshCw size={13} />
            Para Birimi: {doviz}
          </button>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="text-sm font-bold text-foreground">Teklif Bilgileri</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Belge No</span>
              <input value={teklifNo} onChange={(e) => setTeklifNo(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Teklif Tarihi</span>
              <input
                type="datetime-local"
                value={teklifTarihi}
                onChange={(e) => {
                  setTeklifTarihi(e.target.value);
                  setVadeTarihi(gunEkle(e.target.value, vadeSecim));
                }}
                className={inputClass}
              />
            </label>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-foreground">Vade Tarihi</span>
            <div className="flex flex-wrap gap-1.5">
              {VADE_SECENEKLERI.map((v) => (
                <button
                  key={v.label}
                  type="button"
                  onClick={() => {
                    setVadeSecim(v.gun);
                    setVadeTarihi(gunEkle(teklifTarihi, v.gun));
                  }}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                    vadeSecim === v.gun ? "bg-primary text-white" : "bg-muted-bg text-muted-text hover:text-foreground"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <input
              type="datetime-local"
              value={vadeTarihi}
              onChange={(e) => setVadeTarihi(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Proje</span>
              <input value={proje} onChange={(e) => setProje(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Müşteri Temsilcisi</span>
              <input value={temsilci} onChange={(e) => setTemsilci(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Lokasyon</span>
              <input value={lokasyon} onChange={(e) => setLokasyon(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Termin</span>
              <input type="date" value={termin} onChange={(e) => setTermin(e.target.value)} className={inputClass} />
            </label>
          </div>
          <div className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Teklif Geçerlilik Süresi</span>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                max={365}
                value={gecerlilikSure}
                onChange={(e) => setGecerlilikSure(e.target.value)}
                className={`${inputClass} w-24`}
              />
              <select
                value={gecerlilikBirim}
                onChange={(e) => setGecerlilikBirim(e.target.value as "İş Günü" | "Gün")}
                className={inputClass}
              >
                <option>İş Günü</option>
                <option>Gün</option>
              </select>
            </div>
          </div>
        </Card>
      </div>

      <Card className="flex flex-col gap-3 p-0">
        <div className="flex items-center justify-between px-5 pt-4">
          <h3 className="text-sm font-bold text-foreground">Ürün / Hizmet</h3>
          <button
            type="button"
            onClick={() => setKalemler((p) => [...p, yeniKalem(p[p.length - 1]?.kdvOran ?? 20)])}
            className={secondaryButtonClass}
          >
            <Plus size={13} />
            Satır Ekle
          </button>
        </div>
        <datalist id="teklif-urunler">
          {urunler.map((p) => (
            <option key={p.name} value={p.name} />
          ))}
        </datalist>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="px-3 py-2.5">Ürün / Hizmet ve Açıklama</th>
                <th className="px-3 py-2.5">Miktar</th>
                <th className="px-3 py-2.5">Birim</th>
                <th className="px-3 py-2.5 text-right">B. Fiyat</th>
                <th className="px-3 py-2.5">KDV</th>
                <th className="px-3 py-2.5">İsk. %</th>
                <th className="px-3 py-2.5 text-right">Tutar</th>
                <th className="w-10 px-3 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {kalemler.map((k, i) => (
                <tr key={k.id} className="border-t border-border align-top">
                  <td className="px-3 py-2">
                    <div className="flex w-[300px] flex-col gap-1.5">
                      <input
                        list="teklif-urunler"
                        value={k.urun}
                        onChange={(e) => urunSec(k.id, e.target.value)}
                        placeholder="Ürün / hizmet adı"
                        className={kucukInput}
                      />
                      <textarea
                        value={k.aciklama}
                        onChange={(e) => guncelle(k.id, { aciklama: e.target.value })}
                        rows={1}
                        placeholder="Açıklama (isteğe bağlı)"
                        className={`${kucukInput} resize-y text-muted-text`}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={k.miktar}
                      onChange={(e) => guncelle(k.id, { miktar: e.target.value })}
                      className={`${kucukInput} w-[70px]`}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={k.birim}
                      onChange={(e) => guncelle(k.id, { birim: e.target.value })}
                      className={`${kucukInput} w-[86px]`}
                    >
                      {[...new Set([k.birim, ...BIRIM_OPTIONS])].map((b) => (
                        <option key={b}>{b}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={k.birimFiyat}
                      onChange={(e) => guncelle(k.id, { birimFiyat: e.target.value })}
                      placeholder="0,00"
                      className={`${kucukInput} w-[100px] text-right`}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={k.kdvOran}
                      onChange={(e) => guncelle(k.id, { kdvOran: Number(e.target.value) })}
                      className={`${kucukInput} w-[96px]`}
                    >
                      {KDV_OPTIONS.map((o) => (
                        <option key={o.label} value={Math.round(o.rate * 100)}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="any"
                      value={k.iskontoOran}
                      onChange={(e) => guncelle(k.id, { iskontoOran: e.target.value })}
                      placeholder="0"
                      className={`${kucukInput} w-[64px]`}
                    />
                  </td>
                  <td className="px-3 py-2 pt-3.5 text-right text-xs font-semibold text-foreground">
                    {formatTutar(toplam.satirlar[i]?.net ?? 0, doviz)}
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => setKalemler((p) => (p.length > 1 ? p.filter((x) => x.id !== k.id) : p))}
                      disabled={kalemler.length <= 1}
                      aria-label="Satırı sil"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <X size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="h-1" />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_360px]">
        <Card className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-foreground">Teklif Açıklaması</span>
            <select
              value=""
              onChange={(e) => {
                const not = e.target.value;
                if (not) setAciklama((a) => (a.trim() ? `${a.trimEnd()}\n${not}` : not));
              }}
              className={`${kucukInput} max-w-[260px]`}
            >
              <option value="">+ Hazır not ekle</option>
              {HAZIR_NOTLAR.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={aciklama}
            onChange={(e) => setAciklama(e.target.value)}
            rows={6}
            maxLength={3000}
            placeholder="Teklif çıktısının altında görünecek açıklama: ödeme koşulları, teslim süresi, garanti, banka bilgileri vb."
            className={`${inputClass} resize-y`}
          />
        </Card>

        <Card className="flex flex-col gap-2 text-sm">
          {[
            ["Tutar", toplam.tutar],
            ["Satır İskontosu", toplam.satirIskonto],
          ].map(([e, d]) => (
            <div key={e as string} className="flex items-center justify-between">
              <span className="text-muted-text">{e}</span>
              <span className="text-foreground">{formatTutar(d as number, doviz)}</span>
            </div>
          ))}
          <label className="flex items-center justify-between gap-3">
            <span className="text-muted-text">Alt İskonto (tutar)</span>
            <input
              type="number"
              min={0}
              step="any"
              value={altIskonto}
              onChange={(e) => setAltIskonto(e.target.value)}
              placeholder="0,00"
              className={`${kucukInput} w-[120px] text-right`}
            />
          </label>
          <div className="flex items-center justify-between border-t border-border pt-2">
            <span className="font-semibold text-foreground">Ara Toplam</span>
            <span className="font-semibold text-foreground">{formatTutar(toplam.araToplam, doviz)}</span>
          </div>
          {toplam.kdvDagilimi
            .filter((d) => d.kdv > 0)
            .map((d) => (
              <div key={d.oran} className="flex items-center justify-between">
                <span className="text-muted-text">KDV (%{d.oran})</span>
                <span className="text-foreground">{formatTutar(d.kdv, doviz)}</span>
              </div>
            ))}
          <div className="flex items-center justify-between border-t border-border pt-2">
            <span className="font-bold text-foreground">Genel Toplam</span>
            <span className="text-base font-bold text-primary">{formatTutar(toplam.genelToplam, doviz)}</span>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onizle} className={secondaryButtonClass}>
          <FileText size={13} />
          PDF Önizle
        </button>
        <button type="button" onClick={() => kaydet(true)} className={secondaryButtonClass}>
          <Save size={13} />
          Kaydet ve PDF Aç
        </button>
        <button type="submit" className={primaryButtonClass}>
          <Plus size={13} />
          Teklif Oluştur
        </button>
      </div>
    </form>
  );
}
