"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FileText, ImagePlus, Pencil, Plus, RefreshCw, Save, Search, User, UserPlus, X } from "lucide-react";
import { urunGorseliKucult } from "@/lib/logo";
import { Card } from "@/components/ui/Card";
import { CARI_STORE_KEY, useMukellefStore, type CariSecenek } from "@/lib/mukellef-store";
import { PRODUCT_CATALOG, BIRIM_OPTIONS, KDV_OPTIONS, CURRENCY_OPTIONS } from "@/lib/document-modules";
import {
  formatSayi,
  hesaplaTeklif,
  sonrakiTeklifNo,
  type TeklifKalemVerisi,
  type TeklifMusteri,
  type TeklifVerisi,
} from "@/lib/teklif";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { STOK_LISTESI_STORE_KEY } from "../stok/StokKartiEkle";
import { teklifPdfAc, useTeklifTasarim, verenBilgisi } from "./teklif-ortak";
import { TeklifVerenKarti } from "./TeklifTasarimi";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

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
  /** İsteğe bağlı ürün görseli (data URL) */
  gorsel: string;
}

function yeniKalem(kdvOran = 20): KalemForm {
  return {
    id: `tk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    urun: "",
    aciklama: "",
    gorsel: "",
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

const BOS_MUSTERI: TeklifMusteri = {
  unvan: "",
  yetkili: "",
  adres: "",
  ilIlce: "",
  vkn: "",
  vergiDairesi: "",
  telefon: "",
  eposta: "",
};

function cariyiMusteriyeCevir(m: CariSecenek): TeklifMusteri {
  return {
    unvan: m.name,
    yetkili: m.yetkili ?? "",
    adres: m.adres ?? "",
    ilIlce: m.ilIlce ?? "",
    vkn: m.vkn ?? "",
    vergiDairesi: m.vergiDairesi ?? "",
    telefon: m.telefon ?? "",
    eposta: m.eposta ?? "",
  };
}

const kucukInput =
  "rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary";

/** Kayıtlı teklifin form alanlarına çevrilmiş hali */
function kalemFormlari(v: TeklifVerisi): KalemForm[] {
  const k = v.kalemler.map((x) => ({
    ...yeniKalem(x.kdvOran),
    urun: x.urun,
    aciklama: x.aciklama,
    birim: x.birim,
    miktar: String(x.miktar),
    birimFiyat: String(x.birimFiyat),
    iskontoOran: x.iskontoOran ? String(x.iskontoOran) : "",
    gorsel: x.gorsel ?? "",
  }));
  return k.length ? k : [yeniKalem()];
}

/** /mukellef/teklif/teklif-olustur?duzenle=<kayıt> ile kayıtlı teklif düzenlenir. */
export function TeklifOlustur() {
  const duzenleId = useSearchParams().get("duzenle");
  return <TeklifFormu key={duzenleId ?? "yeni"} duzenleId={duzenleId} />;
}

function TeklifFormu({ duzenleId }: { duzenleId: string | null }) {
  const store = useMukellefStore();
  const router = useRouter();
  const demo = store?.demo ?? true;
  const [tasarim] = useTeklifTasarim();

  // Düzenlenen kayıt (varsa) — form yalnızca açılışta bundan doldurulur.
  const [duzenlenen] = useState<{ rowId: string; veri: TeklifVerisi } | null>(() => {
    if (!duzenleId) return null;
    const row = (store?.getExtraRows(TEKLIF_LISTESI_STORE_KEY, []) ?? []).find((r) => r.__rowId === duzenleId);
    if (!row?.Veri) return null;
    try {
      return { rowId: duzenleId, veri: JSON.parse(row.Veri) as TeklifVerisi };
    } catch {
      return null;
    }
  });
  const ilk = duzenlenen?.veri ?? null;

  const mevcutNolar = useMemo(
    () =>
      (store?.getExtraRows(TEKLIF_LISTESI_STORE_KEY, []) ?? [])
        .filter((r) => r.__rowId !== duzenlenen?.rowId)
        .map((r) => r["Teklif No"] ?? ""),
    [store, duzenlenen?.rowId],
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

  // Teklif Alan (müşteri): cariden seçilebilir ya da elle girilebilir
  const [alan, setAlan] = useState<TeklifMusteri>(() => ilk?.musteri ?? BOS_MUSTERI);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [cariyeKaydet, setCariyeKaydet] = useState(true);
  const musteriQuery = alan.unvan;
  const kayitliCari = useMemo(
    () =>
      (store?.cariler ?? []).find(
        (c) => c.name.toLocaleLowerCase("tr-TR") === alan.unvan.trim().toLocaleLowerCase("tr-TR"),
      ) ?? null,
    [store?.cariler, alan.unvan],
  );
  const yeniMusteri = alan.unvan.trim().length > 0 && !kayitliCari;
  const alanGuncelle = (patch: Partial<TeklifMusteri>) => setAlan((a) => ({ ...a, ...patch }));

  const [teklifNo, setTeklifNo] = useState(() => ilk?.teklifNo ?? sonrakiTeklifNo(mevcutNolar));
  const [teklifTarihi, setTeklifTarihi] = useState(() => ilk?.teklifTarihi ?? yerelSimdi());
  const [vadeSecim, setVadeSecim] = useState(ilk ? -1 : 7);
  const [vadeTarihi, setVadeTarihi] = useState(() => ilk?.vadeTarihi ?? gunEkle(yerelSimdi(), 7));
  const [dovizIdx, setDovizIdx] = useState(() => Math.max(0, CURRENCY_OPTIONS.indexOf(ilk?.doviz ?? "TRY")));
  const [proje, setProje] = useState(ilk?.proje ?? "Genel");
  const [temsilci, setTemsilci] = useState(ilk?.temsilci ?? store?.genelAyarlar?.contactName ?? "");
  const [lokasyon, setLokasyon] = useState(ilk?.lokasyon ?? "Merkez");
  const [termin, setTermin] = useState(ilk?.termin ?? "");
  const [gecerlilikSure, setGecerlilikSure] = useState(ilk ? String(ilk.gecerlilikSure) : "7");
  const [gecerlilikBirim, setGecerlilikBirim] = useState<"İş Günü" | "Gün">(ilk?.gecerlilikBirim ?? "İş Günü");
  const [kalemler, setKalemler] = useState<KalemForm[]>(() => (ilk ? kalemFormlari(ilk) : [yeniKalem()]));
  const [altIskonto, setAltIskonto] = useState(ilk?.altIskonto ? String(ilk.altIskonto) : "");
  const [aciklama, setAciklama] = useState(() => ilk?.aciklama ?? tasarim.varsayilanAciklama ?? "");
  const [odemeBilgileri, setOdemeBilgileri] = useState(
    () => ilk?.odemeBilgileri ?? tasarim.varsayilanOdemeBilgileri ?? "",
  );

  const doviz = CURRENCY_OPTIONS[dovizIdx];

  const eslesen = useMemo(() => {
    const q = musteriQuery.trim().toLocaleLowerCase("tr-TR");
    const liste = store?.cariler ?? [];
    return (q ? liste.filter((m) => m.name.toLocaleLowerCase("tr-TR").includes(q)) : liste).slice(0, 8);
  }, [musteriQuery, store?.cariler]);

  const musteriSec = (m: CariSecenek) => {
    setAlan(cariyiMusteriyeCevir(m));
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
    veren: verenBilgisi(tasarim),
    musteri: {
      unvan: alan.unvan.trim(),
      yetkili: alan.yetkili.trim(),
      adres: alan.adres.trim(),
      ilIlce: alan.ilIlce.trim(),
      vkn: alan.vkn.trim(),
      vergiDairesi: alan.vergiDairesi.trim(),
      telefon: alan.telefon.trim(),
      eposta: alan.eposta.trim(),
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
        ...(k.gorsel ? { gorsel: k.gorsel } : {}),
      })),
    altIskonto: sayi(altIskonto),
    aciklama: aciklama.trim(),
    odemeBilgileri: odemeBilgileri.trim(),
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
      store?.pushToast("Lütfen teklif alan firmanın ünvanını girin ya da cariden seçin.", "destructive");
      return null;
    }
    if (v.kalemler.length === 0) {
      store?.pushToast("Lütfen en az bir ürün/hizmet satırı girin.", "destructive");
      return null;
    }
    return v;
  };

  const sifirla = () => {
    setAlan(BOS_MUSTERI);
    setCariyeKaydet(true);
    setTeklifTarihi(yerelSimdi());
    setVadeSecim(7);
    setVadeTarihi(gunEkle(yerelSimdi(), 7));
    setDovizIdx(0);
    setTermin("");
    setKalemler([yeniKalem()]);
    setAltIskonto("");
    setAciklama(tasarim.varsayilanAciklama ?? "");
    setOdemeBilgileri(tasarim.varsayilanOdemeBilgileri ?? "");
  };

  /** Teklifteki yeni müşteriyi Cari Listesi'ne ekler. */
  const cariOlarakKaydet = (m: TeklifMusteri) => {
    if (!store) return;
    const mevcut = store.getExtraRows(CARI_STORE_KEY, []);
    const [ilce, il] = m.ilIlce.includes("/") ? m.ilIlce.split("/").map((x) => x.trim()) : ["", m.ilIlce.trim()];
    store.addExtraRow(
      CARI_STORE_KEY,
      {
        __rowId: `cari-${Date.now()}`,
        "Cari Kodu": `2025${String(mevcut.length + 1).padStart(8, "0")}`,
        "Cari Ünvan": m.unvan,
        Yetkili: m.yetkili || "—",
        Tip: m.vkn.replace(/\D/g, "").length === 11 ? "Bireysel" : "Kurumsal",
        "Kart Tipi": "Müşteri",
        Bakiye: "0,00 ₺",
        "Bakiye Durum": "—",
        "Bakiye Sayi": "0",
        "Vergi/TC Kimlik No": m.vkn || "—",
        "MERSİS No": "—",
        "Vergi Dairesi": m.vergiDairesi || "—",
        "E-Fatura Mükellefi": "—",
        "İskonto Oranı": "—",
        Adres: m.adres || "—",
        "İl": il || "—",
        "İlçe": ilce || "—",
        Telefon: m.telefon || "—",
        GSM: "—",
        "E-posta": m.eposta || "—",
      },
      [],
    );
  };

  const kaydet = (pdfAc: boolean) => {
    const v = dogrula();
    if (!v || !store) return;
    if (mevcutNolar.includes(v.teklifNo)) {
      store.pushToast(`${v.teklifNo} numaralı bir teklif zaten var. Lütfen farklı bir numara girin.`, "destructive");
      return;
    }
    if (yeniMusteri && cariyeKaydet) cariOlarakKaydet(v.musteri);
    const t = hesaplaTeklif(v);
    const vade = new Date(v.vadeTarihi);
    const alanlar = {
        Tarih: new Date(v.teklifTarihi).toLocaleDateString("tr-TR"),
        "Teklif No": v.teklifNo,
        "Cari Hesap": v.musteri.unvan,
        "Vade Tarihi": Number.isNaN(vade.getTime()) ? "—" : vade.toISOString(),
        "Vade Tarihi Görünen": Number.isNaN(vade.getTime())
          ? "—"
          : `${vade.toLocaleDateString("tr-TR")} ${vade.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" })}`,
        Tutar: formatTutar(t.genelToplam, v.doviz),
        Not: v.aciklama ? v.aciklama.slice(0, 80) : "—",
        Veri: JSON.stringify(v),
    };
    if (duzenlenen) {
      store.updateExtraRow(TEKLIF_LISTESI_STORE_KEY, duzenlenen.rowId, alanlar, []);
      store.pushToast(`${v.teklifNo} numaralı teklif güncellendi.`, "success");
      if (pdfAc) void teklifPdfAc(v, tasarim, store);
      router.push("/mukellef/teklif/teklif-listesi");
      return;
    }
    store.addExtraRow(
      TEKLIF_LISTESI_STORE_KEY,
      { __rowId: `teklif-${Date.now()}`, ...alanlar, Durum: "Onay Bekliyor" },
      [],
    );
    store.pushToast(
      `${v.teklifNo} numaralı teklif oluşturuldu.${yeniMusteri && cariyeKaydet ? " Müşteri cari listesine eklendi." : ""}`,
      "success",
    );
    if (pdfAc) void teklifPdfAc(v, tasarim, store);
    setTeklifNo(sonrakiTeklifNo([...mevcutNolar, v.teklifNo]));
    sifirla();
  };

  const onizle = () => {
    const v = dogrula();
    if (v) void teklifPdfAc(v, tasarim, store);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        kaydet(false);
      }}
      className="flex flex-col gap-4 pb-4"
    >
      {duzenleId ? (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-sm ${
            duzenlenen ? "border-[#BFDBFE] bg-[#EFF6FF] text-primary" : "border-[#FECACA] bg-destructive-bg text-destructive-text"
          }`}
        >
          <span className="flex items-center gap-2 font-semibold">
            <Pencil size={14} />
            {duzenlenen
              ? `${duzenlenen.veri.teklifNo} numaralı teklifi düzenliyorsunuz.`
              : "Düzenlenecek teklif bulunamadı ya da bu teklif eski sürümde oluşturulduğu için düzenlenemiyor."}
          </span>
          <Link href="/mukellef/teklif/teklif-listesi" className="text-xs font-semibold underline-offset-2 hover:underline">
            Teklif listesine dön
          </Link>
        </div>
      ) : null}
      <TeklifVerenKarti />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
                <User size={16} />
              </span>
              <div>
                <h2 className="text-sm font-bold text-foreground">Teklif Alan (Müşteri)</h2>
                <p className="text-xs text-muted-text">Cariden seçin ya da yeni müşteri bilgilerini yazın.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setAlan(BOS_MUSTERI);
                setCariyeKaydet(true);
                setDropdownOpen(false);
              }}
              className={`${secondaryButtonClass} shrink-0`}
              title="Formu temizleyip yeni müşteri bilgisi girin"
            >
              <UserPlus size={13} />
              Yeni Müşteri
            </button>
          </div>

          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-text" />
            <input
              value={musteriQuery}
              onChange={(e) => {
                alanGuncelle({ unvan: e.target.value });
                setDropdownOpen(true);
              }}
              onFocus={() => setDropdownOpen(true)}
              onBlur={() => setTimeout(() => setDropdownOpen(false), 150)}
              placeholder="Firma ünvanı — cari ara ya da yeni ünvan yaz"
              className="w-full rounded-lg border border-border bg-background py-2.5 pl-8 pr-3 text-sm font-semibold outline-none focus:border-primary"
            />
            {dropdownOpen && eslesen.length > 0 ? (
              <div className="absolute left-0 top-[calc(100%+4px)] z-20 max-h-64 w-full overflow-y-auto rounded-lg border border-border bg-card shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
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

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {(
              [
                ["yetkili", "Yetkili"],
                ["telefon", "Telefon"],
                ["vergiDairesi", "Vergi Dairesi"],
                ["vkn", "VKN / TCKN"],
                ["eposta", "E-posta"],
                ["ilIlce", "İlçe / İl"],
              ] as [keyof TeklifMusteri, string][]
            ).map(([k, etiket]) => (
              <label key={k} className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-muted-text">{etiket}</span>
                <input
                  value={alan[k]}
                  onChange={(e) => alanGuncelle({ [k]: e.target.value })}
                  className={`${kucukInput} py-2 text-sm`}
                />
              </label>
            ))}
            <label className="flex flex-col gap-1 text-xs sm:col-span-2">
              <span className="font-medium text-muted-text">Adres</span>
              <input
                value={alan.adres}
                onChange={(e) => alanGuncelle({ adres: e.target.value })}
                className={`${kucukInput} py-2 text-sm`}
              />
            </label>
          </div>

          {kayitliCari ? (
            <p className="rounded-lg bg-success-bg px-3 py-2 text-[11.5px] text-success-text">
              Kayıtlı cari seçildi. Buradaki değişiklikler yalnızca bu teklifte kullanılır.
            </p>
          ) : yeniMusteri ? (
            <label className="flex items-center gap-2 rounded-lg bg-[#EFF6FF] px-3 py-2 text-[11.5px] text-primary">
              <input
                type="checkbox"
                checked={cariyeKaydet}
                onChange={(e) => setCariyeKaydet(e.target.checked)}
                className="h-3.5 w-3.5 accent-primary"
              />
              Yeni müşteri — teklif oluşturulunca cari listesine de kaydet
            </label>
          ) : null}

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
        <YatayKaydirma>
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
                    <div className="flex gap-2">
                    <KalemGorseli
                      gorsel={k.gorsel}
                      onChange={(gorsel) => guncelle(k.id, { gorsel })}
                      onHata={(m) => store?.pushToast(m, "destructive")}
                    />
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
        </YatayKaydirma>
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
            placeholder={"Her satır PDF'te ayrı bir madde olarak yazdırılır, ör.\nTüm sistemler anlaşma sonrasında 7 iş günü içinde kurulur.\nPersonel eğitimi verilecektir."}
            className={`${inputClass} resize-y`}
          />
          <span className="text-[11px] text-muted-text">Her satır teklif çıktısında ayrı bir madde (•) olarak görünür.</span>
          <span className="mt-2 text-sm font-bold text-foreground">Ödeme Bilgileri</span>
          <textarea
            value={odemeBilgileri}
            onChange={(e) => setOdemeBilgileri(e.target.value)}
            rows={3}
            maxLength={1500}
            placeholder={"Ör.\nBanka: Örnek Bankası — Şube: Trabzon\nIBAN: TR00 0000 0000 0000 0000 0000 00\nHesap Sahibi: Firma Ünvanı"}
            className={`${inputClass} resize-y font-mono text-[13px]`}
          />
          <span className="text-[11px] text-muted-text">
            Teklif çıktısının en altında ayrı bir kutuda görünür. Varsayılanını Teklif Tasarımı&apos;ndan ayarlayabilirsiniz.
          </span>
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
          {duzenlenen ? "Değişiklikleri Kaydet" : "Teklif Oluştur"}
        </button>
      </div>
    </form>
  );
}

/** Kalem satırındaki isteğe bağlı ürün görseli kutusu. Görsel yalnızca PDF'te
 * en başta "Görsel" sütunu olarak çıkar; hiçbir kalemde görsel yoksa sütun
 * hiç görünmez. */
function KalemGorseli({
  gorsel,
  onChange,
  onHata,
}: {
  gorsel: string;
  onChange: (gorsel: string) => void;
  onHata: (mesaj: string) => void;
}) {
  const [yukleniyor, setYukleniyor] = useState(false);
  const sec = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return onHata("Lütfen bir görsel dosyası seçin (JPG, PNG, WEBP).");
    if (file.size > 15 * 1024 * 1024) return onHata("Görsel en fazla 15 MB olabilir.");
    setYukleniyor(true);
    try {
      onChange(await urunGorseliKucult(file));
    } catch {
      onHata("Görsel okunamadı.");
    } finally {
      setYukleniyor(false);
    }
  };

  if (gorsel) {
    return (
      <div className="group relative h-[60px] w-[60px] shrink-0 overflow-hidden rounded-lg border border-border bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element -- yerel data URL önizlemesi */}
        <img src={gorsel} alt="Ürün görseli" className="h-full w-full object-contain" />
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Görseli kaldır"
          title="Görseli kaldır"
          className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100"
        >
          <X size={11} />
        </button>
      </div>
    );
  }
  return (
    <label
      title="Ürün görseli ekle (isteğe bağlı)"
      className="relative flex h-[60px] w-[60px] shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border border-dashed border-border text-[10px] text-muted-text transition-colors hover:border-primary hover:text-primary"
    >
      <ImagePlus size={16} />
      {yukleniyor ? "..." : "Görsel"}
      <input
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          void sec(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </label>
  );
}
