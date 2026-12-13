"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Box, Calculator, Check, Package, Plus, Trash2, Wrench, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import {
  karHesapla,
  karttanOku,
  kartaYaz,
  marjdanSatisFiyati,
  sonrakiStokKodu,
  type UrunKarti,
  type UrunTuru,
} from "@/lib/urun-karti";
import { inputClass } from "../tanimlar/shared";
import { KATEGORILER_STORE_KEY, buildSeedKategorilerRows } from "./Kategoriler";
import { MARKALAR_STORE_KEY, buildSeedMarkalarRows } from "./Markalar";
import { BIRIMLER_STORE_KEY, buildSeedBirimRows } from "./Birimler";
import { DEPOLAR_STOK_STORE_KEY, buildSeedDepolarRows } from "./Depolar";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "./StokKartiEkle";
import { STOK_HAREKETLERI_STORE_KEY } from "./DepoHareketleri";

const KDV_ORANLARI = [0, 1, 10, 20];
const HIZMET_BIRIMLERI = ["Adet", "Saat", "Gün", "Ay", "Yıl", "Dakika", "Set"];

const tl = (n: number) => `₺${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const yuzde = (n: number | null) => (n === null ? "—" : `%${n.toLocaleString("tr-TR", { maximumFractionDigits: 1 })}`);
const sayi = (v: string) => {
  const n = Number(String(v).replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
/** Sayıyı input içinde düzenlenebilir metne çevirir (gereksiz ondalık olmadan). */
const metin = (n: number) => (n ? String(Math.round(n * 10000) / 10000).replace(".", ",") : "");

function Bolum({ baslik, ikon, children, sag }: { baslik: string; ikon?: React.ReactNode; children: React.ReactNode; sag?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-sm font-bold text-foreground">
          {ikon}
          {baslik}
        </h4>
        {sag}
      </div>
      {children}
    </section>
  );
}

function Alan({ etiket, ipucu, children, className }: { etiket: string; ipucu?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 text-sm ${className ?? ""}`}>
      <span className="font-medium text-foreground">{etiket}</span>
      {children}
      {ipucu ? <span className="text-[11px] text-muted-text">{ipucu}</span> : null}
    </label>
  );
}

/** Fiyat girişi: kullanıcı KDV dahil ya da hariç yazabilir; içeride her zaman KDV hariç saklanır. */
function FiyatAlani({
  etiket,
  haric,
  kdv,
  dahilMi,
  onDahilMi,
  onHaric,
  onKdv,
}: {
  etiket: string;
  haric: number;
  kdv: number;
  dahilMi: boolean;
  onDahilMi: (v: boolean) => void;
  onHaric: (v: number) => void;
  onKdv: (v: number) => void;
}) {
  const gorunen = dahilMi ? haric * (1 + kdv / 100) : haric;
  const [taslak, setTaslak] = useState<string | null>(null);
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto]">
      <Alan
        etiket={etiket}
        ipucu={dahilMi ? `KDV hariç: ${tl(haric)}` : `KDV dahil: ${tl(haric * (1 + kdv / 100))}`}
      >
        <input
          inputMode="decimal"
          value={taslak ?? metin(gorunen)}
          onChange={(e) => {
            setTaslak(e.target.value);
            const n = sayi(e.target.value);
            onHaric(dahilMi ? n / (1 + kdv / 100) : n);
          }}
          onBlur={() => setTaslak(null)}
          placeholder="0,00"
          className={`${inputClass} text-right tabular-nums`}
        />
      </Alan>
      <Alan etiket="KDV Oranı">
        <select value={kdv} onChange={(e) => onKdv(Number(e.target.value))} className={`${inputClass} sm:w-24`}>
          {KDV_ORANLARI.map((o) => (
            <option key={o} value={o}>
              %{o}
            </option>
          ))}
        </select>
      </Alan>
      <div className="flex items-end">
        <div className="flex h-[38px] items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium text-foreground">
          KDV dahil
          <Toggle checked={dahilMi} onChange={() => onDahilMi(!dahilMi)} label="Fiyata KDV dahil" />
        </div>
      </div>
    </div>
  );
}

/**
 * Ürün / hizmet kartı oluşturma ve düzenleme formu (Stok, Ürün/Hizmet).
 * Stok miktarı yalnızca açılışta girilir; sonraki değişiklikler depo
 * hareketleri ve alış/satış faturalarıyla yapılır.
 */
export function UrunKartiFormu({
  duzenlenen,
  varsayilanTur = "Ürün",
  onKaydedildi,
  onVazgec,
}: {
  duzenlenen?: Record<string, string> | null;
  varsayilanTur?: UrunTuru;
  onKaydedildi?: () => void;
  onVazgec?: () => void;
}) {
  const store = useMukellefStore();
  const stokSeed = useMemo(() => buildSeedStokRows(), []);
  const katSeed = useMemo(() => buildSeedKategorilerRows(), []);
  const markaSeed = useMemo(() => buildSeedMarkalarRows(), []);
  const birimSeed = useMemo(() => buildSeedBirimRows(), []);
  const depoSeed = useMemo(() => buildSeedDepolarRows(), []);

  const stoklar = store?.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed) ?? stokSeed;
  const kategoriler = (store?.getExtraRows(KATEGORILER_STORE_KEY, katSeed) ?? katSeed).map((r) => r["Kategori Adı"]).filter(Boolean);
  const markalar = (store?.getExtraRows(MARKALAR_STORE_KEY, markaSeed) ?? markaSeed).map((r) => r["Marka Adı"]).filter(Boolean);
  const birimler = (store?.getExtraRows(BIRIMLER_STORE_KEY, birimSeed) ?? birimSeed)
    .filter((r) => r.Durum !== "Pasif")
    .map((r) => r["Birim Adı"]);
  const depoSatirlari = store?.getExtraRows(DEPOLAR_STOK_STORE_KEY, depoSeed) ?? depoSeed;
  const depolar = depoSatirlari.map((r) => r["Depo Adı"]).filter(Boolean);

  const yeni = !duzenlenen;
  const [k, setK] = useState<UrunKarti>(() =>
    duzenlenen
      ? karttanOku(duzenlenen)
      : {
          tur: varsayilanTur,
          kod: sonrakiStokKodu(stoklar, varsayilanTur),
          ad: "",
          barkod: "",
          kategori: "",
          marka: "",
          birim: varsayilanTur === "Hizmet" ? "Saat" : "Adet",
          gtip: "",
          alisFiyati: 0,
          alisKdv: 20,
          satisFiyati: 0,
          satisKdv: 20,
          maliyetKalemleri: [],
          stokTakibi: varsayilanTur === "Ürün",
          stokMiktari: 0,
          kritikStok: 0,
          depo: depolar[0] ?? "Merkez Depo",
          aktif: true,
          notlar: "",
        },
  );
  const g = (p: Partial<UrunKarti>) => setK((x) => ({ ...x, ...p }));
  const [alisDahil, setAlisDahil] = useState(false);
  const [satisDahil, setSatisDahil] = useState(true);
  const [yeniKategori, setYeniKategori] = useState<string | null>(null);
  const [yeniMarka, setYeniMarka] = useState<string | null>(null);
  const [hedefMarj, setHedefMarj] = useState("");
  const [satisAdedi, setSatisAdedi] = useState("1");
  const [kodDegisti, setKodDegisti] = useState(false);

  const hesap = karHesapla(k);
  const urun = k.tur === "Ürün";
  const adet = Math.max(0, sayi(satisAdedi));

  const turDegistir = (tur: UrunTuru) => {
    g({
      tur,
      stokTakibi: tur === "Ürün",
      birim: tur === "Hizmet" && k.birim === "Adet" ? "Saat" : tur === "Ürün" && k.birim === "Saat" ? "Adet" : k.birim,
      ...(yeni && !kodDegisti ? { kod: sonrakiStokKodu(stoklar, tur) } : {}),
    });
  };

  const kategoriEkle = () => {
    const ad = (yeniKategori ?? "").trim();
    if (!ad) return;
    if (!kategoriler.includes(ad)) {
      store?.addExtraRow(
        KATEGORILER_STORE_KEY,
        { __rowId: `kat-${Date.now()}`, "Kategori Adı": ad, "Üst Kategori": "—", Görsel: "—", Durum: "Aktif" },
        katSeed,
      );
      store?.pushToast(`"${ad}" kategorisi eklendi.`, "success");
    }
    g({ kategori: ad });
    setYeniKategori(null);
  };

  const markaEkle = () => {
    const ad = (yeniMarka ?? "").trim();
    if (!ad) return;
    if (!markalar.includes(ad)) {
      store?.addExtraRow(
        MARKALAR_STORE_KEY,
        { __rowId: `marka-${Date.now()}`, "Marka Adı": ad, Açıklama: "—", Görsel: "—", GörselUrl: "", Durum: "Aktif" },
        markaSeed,
      );
    }
    g({ marka: ad });
    setYeniMarka(null);
  };

  const kaydet = () => {
    if (!k.ad.trim()) {
      store?.pushToast(`Lütfen ${urun ? "ürün" : "hizmet"} adını girin.`, "destructive");
      return;
    }
    const kod = k.kod.trim().toUpperCase() || sonrakiStokKodu(stoklar, k.tur);
    if (stoklar.some((r) => (r["Stok Kodu"] ?? "").toUpperCase() === kod && r.__rowId !== duzenlenen?.__rowId)) {
      store?.pushToast(`${kod} kodu başka bir kartta kullanılıyor.`, "destructive");
      return;
    }
    if (k.satisFiyati < 0 || k.alisFiyati < 0) {
      store?.pushToast("Fiyatlar negatif olamaz.", "destructive");
      return;
    }
    const kart = { ...k, kod };
    const alanlar = kartaYaz(kart);

    // Stok takibi açıksa ve hiç depo tanımlı değilse varsayılan depoyu oluştur
    if (urun && k.stokTakibi && !depoSatirlari.some((d) => d["Depo Adı"] === k.depo)) {
      store?.addExtraRow(
        DEPOLAR_STOK_STORE_KEY,
        {
          __rowId: `depo-${Date.now()}`,
          "Depo Kodu": `DPO${String(depoSatirlari.length + 1).padStart(4, "0")}`,
          "Depo Adı": k.depo,
          Şehir: "—",
          İlçe: "—",
          Yetkili: "—",
          Telefon: "—",
          Durum: "Aktif",
        },
        depoSeed,
      );
    }

    if (duzenlenen?.__rowId) {
      // Mevcut kartta stok miktarı formdan değiştirilmez (hareketlerle değişir)
      const { ["Stok Miktarı"]: _miktar, ...digerleri } = alanlar;
      void _miktar;
      const onceTakip = karttanOku(duzenlenen).stokTakibi;
      const patch = onceTakip && kart.stokTakibi ? digerleri : alanlar;
      store?.updateExtraRow(STOK_LISTESI_STORE_KEY, duzenlenen.__rowId, patch, stokSeed);
      store?.pushToast(`${kart.ad} güncellendi.`, "success");
    } else {
      const rowId = `stok-${Date.now()}`;
      store?.addExtraRow(STOK_LISTESI_STORE_KEY, { __rowId: rowId, ...alanlar }, stokSeed);
      if (urun && kart.stokTakibi && kart.stokMiktari > 0) {
        store?.addExtraRow(
          STOK_HAREKETLERI_STORE_KEY,
          {
            __rowId: `stok-hareket-${Date.now()}`,
            Tarih: new Date().toLocaleDateString("tr-TR"),
            "Hareket Türü": "Giriş",
            Depo: kart.depo,
            "Ürün Adı": kart.ad.trim(),
            Miktar: String(kart.stokMiktari),
            "Belge No": "AÇILIŞ",
            Açıklama: `Açılış stoğu (birim maliyet ${tl(hesap.toplamMaliyet)})`,
          },
          [],
        );
      }
      store?.pushToast(`${kart.ad} ${urun ? "ürün" : "hizmet"} kartı oluşturuldu.`, "success");
    }
    onKaydedildi?.();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Tür */}
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted-bg p-1">
        {(["Ürün", "Hizmet"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => turDegistir(t)}
            className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition-colors ${
              k.tur === t ? "bg-card text-primary shadow-sm" : "text-muted-text hover:text-foreground"
            }`}
          >
            {t === "Ürün" ? <Package size={15} /> : <Wrench size={15} />}
            {t}
            <span className="hidden text-[11px] font-normal text-muted-text sm:inline">
              {t === "Ürün" ? "(stoklu mal)" : "(stoksuz)"}
            </span>
          </button>
        ))}
      </div>

      <Bolum baslik="Genel Bilgiler" ikon={<Box size={15} className="text-primary" />}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[2fr_1fr]">
          <Alan etiket={`${urun ? "Ürün" : "Hizmet"} Adı *`}>
            <input value={k.ad} onChange={(e) => g({ ad: e.target.value })} placeholder={urun ? "Ör. A4 Fotokopi Kağıdı 80gr" : "Ör. 1 Yıllık E-İmza Kurulumu"} className={inputClass} autoFocus />
          </Alan>
          <Alan etiket="Kod">
            <input
              value={k.kod}
              onChange={(e) => {
                setKodDegisti(true);
                g({ kod: e.target.value.toUpperCase() });
              }}
              className={`${inputClass} font-mono`}
            />
          </Alan>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Alan etiket="Kategori">
            {yeniKategori === null ? (
              <div className="flex gap-1.5">
                <select value={k.kategori} onChange={(e) => g({ kategori: e.target.value })} className={`${inputClass} min-w-0 flex-1`}>
                  <option value="">Kategori seçin</option>
                  {kategoriler.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setYeniKategori("")}
                  title="Yeni kategori ekle"
                  aria-label="Yeni kategori ekle"
                  className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-border text-primary hover:border-primary"
                >
                  <Plus size={15} />
                </button>
              </div>
            ) : (
              <div className="flex gap-1.5">
                <input
                  value={yeniKategori}
                  onChange={(e) => setYeniKategori(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      kategoriEkle();
                    }
                  }}
                  placeholder="Yeni kategori adı"
                  autoFocus
                  className={`${inputClass} min-w-0 flex-1`}
                />
                <button type="button" onClick={kategoriEkle} aria-label="Kategoriyi kaydet" className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                  <Check size={15} />
                </button>
                <button type="button" onClick={() => setYeniKategori(null)} aria-label="Vazgeç" className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-border text-muted-text">
                  <X size={15} />
                </button>
              </div>
            )}
          </Alan>
          <Alan etiket="Birim" ipucu="GİB birim kodlarıyla eşleşir (e-Fatura).">
            <select value={k.birim} onChange={(e) => g({ birim: e.target.value })} className={inputClass}>
              {[...new Set([k.birim, ...(urun ? [] : HIZMET_BIRIMLERI), ...birimler])].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </Alan>
          {urun ? (
            <Alan etiket="Marka">
              {yeniMarka === null ? (
                <div className="flex gap-1.5">
                  <select value={k.marka} onChange={(e) => g({ marka: e.target.value })} className={`${inputClass} min-w-0 flex-1`}>
                    <option value="">—</option>
                    {markalar.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                  <button type="button" onClick={() => setYeniMarka("")} title="Yeni marka ekle" aria-label="Yeni marka ekle" className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-border text-primary hover:border-primary">
                    <Plus size={15} />
                  </button>
                </div>
              ) : (
                <div className="flex gap-1.5">
                  <input
                    value={yeniMarka}
                    onChange={(e) => setYeniMarka(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        markaEkle();
                      }
                    }}
                    placeholder="Yeni marka"
                    autoFocus
                    className={`${inputClass} min-w-0 flex-1`}
                  />
                  <button type="button" onClick={markaEkle} aria-label="Markayı kaydet" className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                    <Check size={15} />
                  </button>
                  <button type="button" onClick={() => setYeniMarka(null)} aria-label="Vazgeç" className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-border text-muted-text">
                    <X size={15} />
                  </button>
                </div>
              )}
            </Alan>
          ) : null}
        </div>
        {urun ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Alan etiket="Barkod">
              <input value={k.barkod} onChange={(e) => g({ barkod: e.target.value })} inputMode="numeric" placeholder="EAN-13" className={inputClass} />
            </Alan>
            <Alan etiket="GTİP Kodu" ipucu="İhracat / ithalat faturalarında gerekir.">
              <input value={k.gtip} onChange={(e) => g({ gtip: e.target.value })} placeholder="Ör. 4802.56.20.00.00" className={inputClass} />
            </Alan>
          </div>
        ) : null}
      </Bolum>

      <Bolum baslik="Alış ve Maliyet" ikon={<Calculator size={15} className="text-primary" />}>
        <FiyatAlani
          etiket={urun ? "Alış Fiyatı (birim)" : "Doğrudan Maliyet (birim)"}
          haric={k.alisFiyati}
          kdv={k.alisKdv}
          dahilMi={alisDahil}
          onDahilMi={setAlisDahil}
          onHaric={(v) => g({ alisFiyati: v })}
          onKdv={(v) => g({ alisKdv: v })}
        />
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-muted-text">Ek Maliyet Kalemleri (KDV hariç, birim başına)</span>
          {k.maliyetKalemleri.map((m, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={m.ad}
                onChange={(e) => g({ maliyetKalemleri: k.maliyetKalemleri.map((x, j) => (j === i ? { ...x, ad: e.target.value } : x)) })}
                placeholder="Ör. Nakliye, ambalaj, akıllı kart okuyucu"
                className={`${inputClass} min-w-0 flex-1`}
              />
              <input
                inputMode="decimal"
                value={metin(m.tutar)}
                onChange={(e) => g({ maliyetKalemleri: k.maliyetKalemleri.map((x, j) => (j === i ? { ...x, tutar: sayi(e.target.value) } : x)) })}
                placeholder="0,00"
                className={`${inputClass} w-28 text-right tabular-nums`}
              />
              <button
                type="button"
                onClick={() => g({ maliyetKalemleri: k.maliyetKalemleri.filter((_, j) => j !== i) })}
                aria-label="Kalemi sil"
                className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg text-destructive-text hover:bg-destructive-bg"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => g({ maliyetKalemleri: [...k.maliyetKalemleri, { ad: "", tutar: 0 }] })}
            className="flex w-fit items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
          >
            <Plus size={13} /> Kalem Ekle
          </button>
        </div>
      </Bolum>

      <Bolum baslik="Satış Fiyatı" ikon={<Calculator size={15} className="text-success" />}>
        <FiyatAlani
          etiket="Satış Fiyatı (birim)"
          haric={k.satisFiyati}
          kdv={k.satisKdv}
          dahilMi={satisDahil}
          onDahilMi={setSatisDahil}
          onHaric={(v) => g({ satisFiyati: v })}
          onKdv={(v) => g({ satisKdv: v })}
        />
        <div className="flex flex-wrap items-end gap-2 rounded-lg bg-muted-bg/60 p-2.5">
          <Alan etiket="Hedef kâr marjı (%)" className="w-36">
            <input inputMode="decimal" value={hedefMarj} onChange={(e) => setHedefMarj(e.target.value)} placeholder="Ör. 30" className={inputClass} />
          </Alan>
          <button
            type="button"
            disabled={!hedefMarj || hesap.toplamMaliyet <= 0}
            onClick={() => g({ satisFiyati: marjdanSatisFiyati(hesap.toplamMaliyet, sayi(hedefMarj)) })}
            className="h-[38px] rounded-lg border border-border bg-card px-3 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary disabled:opacity-50"
          >
            Satış fiyatını hesapla
          </button>
          <span className="pb-2 text-[11px] text-muted-text">Toplam maliyet üzerinden, satışa göre marj.</span>
        </div>
      </Bolum>

      {/* Kâr hesabı */}
      <section className="flex flex-col gap-2 rounded-xl border border-primary/20 bg-[#F5F8FF] p-4 text-sm">
        <div className="flex items-center justify-between gap-2">
          <h4 className="font-bold text-foreground">Kâr Hesaplaması (birim başına)</h4>
          <label className="flex items-center gap-1.5 text-xs text-muted-text">
            Adet
            <input inputMode="numeric" value={satisAdedi} onChange={(e) => setSatisAdedi(e.target.value)} className="w-16 rounded-md border border-border bg-card px-2 py-1 text-right text-xs" />
          </label>
        </div>
        <Satir ad="Satış fiyatı (KDV dahil)" deger={tl(hesap.satisDahil)} />
        <Satir ad={`Hesaplanan KDV (%${k.satisKdv})`} deger={`−${tl(hesap.satisKdvTutari)}`} renk="text-[#7C3AED]" />
        <Satir ad="Satış (KDV hariç)" deger={tl(hesap.satisHaric)} />
        <Satir ad={urun ? "Alış maliyeti (KDV hariç)" : "Doğrudan maliyet"} deger={`−${tl(hesap.alisHaric)}`} renk="text-destructive-text" />
        {hesap.ekMaliyet ? <Satir ad="Ek maliyetler" deger={`−${tl(hesap.ekMaliyet)}`} renk="text-destructive-text" /> : null}
        <div className="my-1 h-px bg-border" />
        <Satir ad="Net kâr (birim)" deger={tl(hesap.netKar)} kalin renk={hesap.netKar >= 0 ? "text-success" : "text-destructive-text"} />
        <Satir ad="Kâr marjı (satış üzerinden)" deger={yuzde(hesap.karMarji)} />
        <Satir ad="Maliyet üzerine kâr (markup)" deger={yuzde(hesap.maliyetUzeriKar)} />
        {adet !== 1 ? <Satir ad={`Toplam kâr (${adet.toLocaleString("tr-TR")} adet)`} deger={tl(hesap.netKar * adet)} kalin /> : null}
        <p className="pt-1 text-[11px] text-muted-text">
          KDV kâra ve maliyete dahil edilmez: alıştaki KDV ({tl(hesap.alisKdvTutari)}) indirilecek KDV, satıştaki KDV hesaplanan
          KDV&apos;dir ve devlete aktarılır.
        </p>
      </section>

      {urun ? (
        <Bolum
          baslik="Stok Takibi"
          ikon={<Package size={15} className="text-primary" />}
          sag={<Toggle checked={k.stokTakibi} onChange={() => g({ stokTakibi: !k.stokTakibi })} label="Stok takibi" />}
        >
          {k.stokTakibi ? (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Alan etiket="Depo">
                  <select value={k.depo} onChange={(e) => g({ depo: e.target.value })} className={inputClass}>
                    {[...new Set([k.depo, ...depolar, "Merkez Depo"])].map((d) => (
                      <option key={d}>{d}</option>
                    ))}
                  </select>
                </Alan>
                {yeni ? (
                  <Alan etiket={`Açılış Stoğu (${k.birim})`} ipucu="Depo hareketlerine açılış girişi olarak işlenir.">
                    <input inputMode="decimal" value={metin(k.stokMiktari)} onChange={(e) => g({ stokMiktari: sayi(e.target.value) })} placeholder="0" className={inputClass} />
                  </Alan>
                ) : (
                  <Alan etiket={`Mevcut Stok (${k.birim})`} ipucu="Giriş/çıkış ve sayım için Depo Hareketleri'ni kullanın.">
                    <div className="flex h-[38px] items-center justify-between rounded-lg border border-border bg-muted-bg px-3 text-sm font-semibold tabular-nums">
                      {k.stokMiktari.toLocaleString("tr-TR")}
                      <Link href="/mukellef/stok/depo-hareketleri" className="text-[11px] font-semibold text-primary hover:underline">
                        Hareket gir
                      </Link>
                    </div>
                  </Alan>
                )}
                <Alan etiket={`Kritik Eşik (${k.birim})`} ipucu="Altına düşünce uyarı verilir.">
                  <input inputMode="decimal" value={metin(k.kritikStok)} onChange={(e) => g({ kritikStok: sayi(e.target.value) })} placeholder="0" className={inputClass} />
                </Alan>
              </div>
              <p className="rounded-lg border border-dashed border-border px-3 py-2 text-[11px] text-muted-text">
                Satış faturası kesildiğinde stok düşer, alış faturasında artar; iadeler ters yönde işlenir. Stok değeri, alış
                maliyeti (KDV hariç) üzerinden hesaplanır.
              </p>
            </>
          ) : (
            <p className="text-xs text-muted-text">Stok takibi kapalı: faturalarda miktar kontrolü yapılmaz (ör. sipariş üzerine temin edilen ürünler).</p>
          )}
        </Bolum>
      ) : null}

      <Bolum baslik="Diğer">
        <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
          <span className="text-sm font-medium text-foreground">Aktif</span>
          <Toggle checked={k.aktif} onChange={() => g({ aktif: !k.aktif })} label="Aktif" />
        </div>
        <Alan etiket="Notlar">
          <textarea value={k.notlar} onChange={(e) => g({ notlar: e.target.value })} rows={2} className={`${inputClass} resize-y`} />
        </Alan>
      </Bolum>

      <div className="sticky bottom-0 -mx-1 flex gap-2 bg-card/95 px-1 pb-1 pt-2 backdrop-blur">
        {onVazgec ? (
          <button type="button" onClick={onVazgec} className="flex-1 rounded-lg border border-border py-2.5 text-sm font-semibold text-foreground/80 hover:border-primary sm:flex-none sm:px-5">
            Vazgeç
          </button>
        ) : null}
        <button type="button" onClick={kaydet} className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]">
          {yeni ? `${urun ? "Ürünü" : "Hizmeti"} Kaydet` : "Değişiklikleri Kaydet"}
        </button>
      </div>
    </div>
  );
}

function Satir({ ad, deger, renk, kalin }: { ad: string; deger: string; renk?: string; kalin?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 ${kalin ? "text-[15px] font-bold" : ""}`}>
      <span className={kalin ? "text-foreground" : "text-foreground/80"}>{ad}</span>
      <span className={`tabular-nums ${renk ?? "text-foreground"}`}>{deger}</span>
    </div>
  );
}

export function UrunKartiModal({
  duzenlenen,
  varsayilanTur,
  onClose,
}: {
  duzenlenen?: Record<string, string> | null;
  varsayilanTur?: UrunTuru;
  onClose: () => void;
}) {
  const tur = duzenlenen ? karttanOku(duzenlenen).tur : (varsayilanTur ?? "Ürün");
  return (
    <Modal title={duzenlenen ? `${tur} Düzenle` : `Yeni ${tur}`} onClose={onClose} maxWidth="max-w-3xl">
      <UrunKartiFormu duzenlenen={duzenlenen} varsayilanTur={varsayilanTur} onKaydedildi={onClose} onVazgec={onClose} />
    </Modal>
  );
}
