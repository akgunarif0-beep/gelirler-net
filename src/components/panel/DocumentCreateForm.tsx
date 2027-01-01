"use client";

import { useId, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  User,
  FileText,
  Plus,
  Copy,
  Trash2,
  Check,
  ChevronRight,
  Search,
  Loader2,
  CircleCheck,
  CircleAlert,
  TriangleAlert,
  Send,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMukellefStore } from "@/lib/mukellef-store";
import { Modal } from "@/components/ui/Modal";
import {
  KDV_OPTIONS,
  PRODUCT_CATALOG,
  BIRIM_OPTIONS,
  type DocumentModuleConfig,
  type FormField,
} from "@/lib/document-modules";
import { CARI_LISTESI_STORE_KEY, buildSeedCariRows } from "@/app/mukellef/_components/cari/CariEkle";
import {
  gibMukellefSorgula,
  gibSonucOzeti,
  numaraTipiVeGecerliligi,
  ORNEK_TCKN,
  ORNEK_VKN,
  type GibKimlikSonucu,
} from "@/lib/gib-kimlik-servisi";
import { isnetBelgeGonder } from "@/lib/isnet-efatura-servisi";
import { kurDegeri } from "@/lib/doviz-kuru-yardimci";
import { isnetIrsaliyeGonder } from "@/lib/isnet-eirsaliye-servisi";
import { karttanOku } from "@/lib/urun-karti";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "@/app/mukellef/_components/stok/StokKartiEkle";
import { KATEGORILI_FATURA_MODULLERI } from "@/app/mukellef/_components/stok/Kategoriler";
import { KategoriSecici } from "./KategoriSecici";
import { STOK_YONU, belgeStokunuGuncelle } from "./belge-stok";
import { OdemeDurumuSecici, tutarCoz, useOdemeHesaplari, type OdemeSecimi } from "./OdemeDurumuSecici";
import { CariSecici, type CariSecenek } from "./CariSecici";
import { bagliFirmaCoz } from "./BelgeNotHucresi";
import { SON_ODEME_HESABI_KEY, odemeKayitlariniYansit } from "@/lib/odeme-hesap";
import { bugunIso, odemeEtiketi, odemeKayitlari, odemeYonu, type OdemeKaydi, type OdemeKodu } from "@/lib/odeme-durumu";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

/** Formun "Diğer Bilgiler" sekmesindeki cari seçim alanları — seçenekler kullanıcının carilerinden gelir. */
const CARI_ALANLARI = new Set(["musteri", "musteriTedarikci"]);

function nowLocal() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatDateInput(value?: string): string {
  if (!value) return "";
  const datePart = value.split("T")[0];
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(datePart);
  if (!m) return "";
  return `${m[3]}.${m[2]}.${m[1]}`;
}

/** Sayı alanları (type="number") noktalı ondalık verir ("2083.3333"); elle/eski kayıtlarda
 * Türkçe biçim ("2.083,33") de olabilir. Virgül varsa nokta binlik ayırıcıdır, yoksa ondalıktır. */
function parseNum(v: string): number {
  const s = (v ?? "0").trim();
  const n = s.includes(",") ? parseFloat(s.replace(/\./g, "").replace(",", ".")) : parseFloat(s);
  return Number.isNaN(n) ? 0 : n;
}

function formatAmount(n: number, currency: string) {
  const formatted = new Intl.NumberFormat("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
  return `${formatted} ${currency}`;
}

interface LineItem {
  id: string;
  urun: string;
  birim: string;
  miktar: string;
  birimFiyat: string;
  tutarManual: string;
  kdvRate: number | null;
  /** Bu mükellefin Tanımlar > Vergiler'de tanımladığı özel vergilerden
   * biri (örn. bir otelin "Konaklama Vergisi"si) — bkz. VergiTanimi. */
  ozelVergiId: string | null;
  aciklama: string;
  /** Ürün/Hizmet kartından seçildiyse kartın satır id'si (stok hareketi için). */
  stokRowId?: string;
}

/** Düzenleme için belgeyle birlikte saklanan form durumu (`__form`). */
interface FormKaydi {
  fields: Record<string, string>;
  partyType: string;
  partySelection: string;
  items: LineItem[];
  autoCalc: boolean;
  grupKodu: string;
  ozelKod: string;
  kategori: string;
  notlar: string;
  odeme: OdemeSecimi;
}

const bos = (v?: string) => (v && v !== "—" ? v : "");

/** Kayıtlı belgeden form durumunu çıkarır. `__form` yoksa (eski kayıt) satır
 * alanlarından ve KDV dağılımından özet kalemler üretilir. */
/** Ödeme durumu listeden de değiştirilebildiği için her zaman satırın güncel
 * alanlarından okunur (formla saklanan kopya eskimiş olabilir). */
function odemeCoz(r: Record<string, string>): OdemeSecimi {
  const kod = r.__odeme === "tam" || r.__odeme === "kismi" ? r.__odeme : "bekliyor";
  return {
    kod,
    odenen: kod === "kismi" ? String(Number(r.__odenen) || 0).replace(".", ",") : "",
    tarih: r.__odemeTarihi || bugunIso(),
    // Ödenmiş ama hesaba bağlanmamış eski kayıtlar, düzenlenince kendiliğinden bir hesaba işlenmesin
    hesapId: kod === "bekliyor" ? undefined : (r.__odemeHesapId ?? ""),
  };
}

function formuCoz(r: Record<string, string>, initialFields: Record<string, string>, varsayilanParti: string): FormKaydi & { eski: boolean } {
  if (r.__form) {
    try {
      const f = JSON.parse(r.__form) as FormKaydi;
      return { ...f, fields: { ...initialFields, ...f.fields }, odeme: odemeCoz(r), eski: false };
    } catch {
      /* eski kayıt gibi devam */
    }
  }
  const fields = { ...initialFields };
  const no = bos(r.faturaNo) || bos(r.irsaliyeSeriNo);
  if ("faturaSeriNo" in fields) fields.faturaSeriNo = no;
  if ("seriSiraNo" in fields) fields.seriSiraNo = no;
  if (r.__tarih) {
    if ("faturaTarihi" in fields) fields.faturaTarihi = `${r.__tarih.slice(0, 10)}T12:00`;
    if ("belgeTarihi" in fields) fields.belgeTarihi = `${r.__tarih.slice(0, 10)}T12:00`;
  }
  if ("vadeTarihi" in fields && r.__vade) fields.vadeTarihi = r.__vade.slice(0, 10);
  if ("dovizCinsi" in fields && r.__doviz) fields.dovizCinsi = r.__doviz;
  if ("dovizKuru" in fields && r.__kur) fields.dovizKuru = r.__kur;
  if ("faturaTipi" in fields && bos(r.faturaTipi)) fields.faturaTipi = r.faturaTipi;
  let dagilim: Record<string, { matrah: number; kdv: number }> = {};
  try {
    dagilim = r.__kdvDagilimi ? JSON.parse(r.__kdvDagilimi) : {};
  } catch {
    dagilim = {};
  }
  const items: LineItem[] = Object.entries(dagilim).map(([oran, d], i) => ({
    ...makeEmptyItem(`li-eski-${i}`),
    urun: `Fatura kalemi (KDV %${oran})`,
    birim: "Adet",
    birimFiyat: String(Math.round(d.matrah * 100) / 100),
    kdvRate: Number(oran) / 100,
  }));
  if (!items.length) {
    items.push({ ...makeEmptyItem("li-eski-0"), urun: "Fatura kalemi", birim: "Adet", birimFiyat: String(Number(r.__matrah) || 0) });
  }
  return {
    fields,
    partyType: varsayilanParti,
    partySelection: bos(r.musteri) || bos(r.musteriTedarikci),
    items,
    autoCalc: true,
    grupKodu: bos(r.grupKodu) === "Genel" ? "" : bos(r.grupKodu),
    ozelKod: bos(r.ozelKod),
    kategori: r.__kategori ?? "",
    notlar: bos(r.aciklama),
    odeme: odemeCoz(r),
    eski: true,
  };
}

/** Düzenlemede belgenin kendi durumundan gelen (formda olmayan) alanlar korunur. */
const KORUNAN_ALANLAR = ["durum", "ettn", "iptalItiraz", "muhasebelesmeDurumu", "faturalasma", "kabulDurumu", "faturaTuru"];

const YENI_OZEL_VERGI = "__yeni__";
const BOS_SATIRLAR: Record<string, string>[] = [];

function makeEmptyItem(id?: string): LineItem {
  return {
    // Sunucu tarafında oluşturulan ilk satırın id'si, çağrı yerinde sabit bir
    // id verilmediği sürece Date.now()/Math.random() kullanır — bu, yalnızca
    // kullanıcı etkileşimiyle (satır ekleme/sıfırlama) istemci tarafında
    // tetiklenen çağrılar için güvenlidir. İlk render'daki satır ise
    // hydration uyuşmazlığını önlemek için useId() tabanlı sabit bir id alır
    // (bkz. DocumentCreateForm içindeki useState çağrısı).
    id: id ?? `li-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    urun: "",
    birim: "",
    miktar: "1",
    birimFiyat: "0",
    tutarManual: "0",
    kdvRate: null,
    ozelVergiId: null,
    aciklama: "",
  };
}

export function DocumentCreateForm({
  config,
  listTitle,
  listHref,
  duzenleId,
}: {
  config: DocumentModuleConfig;
  listTitle: string;
  listHref: string;
  /** Verilirse kayıtlı belge açılır ve kaydedince güncellenir. */
  duzenleId?: string;
}) {
  const store = useMukellefStore();
  const router = useRouter();
  const form = config.createForm!;
  // useId() sunucu ve istemci render'ları arasında aynı sonucu verir; ilk
  // satırın id'sini bundan türetmek, Date.now()/Math.random() tabanlı bir
  // id ile oluşan "hydration mismatch" hatasını (datalist id/list
  // niteliklerinde) önler.
  const formInstanceId = useId();

  const initialFields = useMemo(() => {
    const values: Record<string, string> = {};
    for (const tab of form.tabs) {
      for (const f of tab.fields) {
        if (f.type === "datetime") values[f.key] = nowLocal();
        else if (CARI_ALANLARI.has(f.key)) values[f.key] = "";
        else if (f.type === "select") values[f.key] = f.defaultValue ?? (f.placeholder ? "" : f.options?.[0] ?? "");
        else values[f.key] = f.defaultValue ?? "";
      }
    }
    return values;
  }, [form]);

  // Düzenleme: kayıtlı belge bir kez okunur, form durumu ondan başlatılır.
  const [mevcut] = useState(() =>
    duzenleId ? store?.getDocumentRows(config.key).find((r) => r.__rowId === duzenleId) : undefined,
  );
  const [baslangic] = useState(() => (mevcut ? formuCoz(mevcut, initialFields, form.party.radioOptions[0]) : null));
  const eskiNo = mevcut ? bos(mevcut.faturaNo) || bos(mevcut.irsaliyeSeriNo) : "";

  const [activeTab, setActiveTab] = useState(form.tabs[0].key);
  const [partyType, setPartyType] = useState(baslangic?.partyType ?? form.party.radioOptions[0]);
  const [partySelection, setPartySelection] = useState(baslangic?.partySelection ?? "");
  const [fields, setFields] = useState<Record<string, string>>(baslangic?.fields ?? initialFields);
  const [items, setItems] = useState<LineItem[]>(() => baslangic?.items ?? [
    makeEmptyItem(`li-${formInstanceId}-0`),
  ]);
  const [autoCalc, setAutoCalc] = useState(baslangic?.autoCalc ?? true);
  const [grupKodu, setGrupKodu] = useState(baslangic?.grupKodu ?? "");
  const [ozelKod, setOzelKod] = useState(baslangic?.ozelKod ?? "");
  const [kategori, setKategori] = useState(baslangic?.kategori ?? "");
  const odemeYon = odemeYonu(config.key);
  const { varsayilan: odemeHesapVarsayilan } = useOdemeHesaplari();
  const [odeme, setOdeme] = useState<OdemeSecimi>(() => baslangic?.odeme ?? { kod: "bekliyor", odenen: "", tarih: bugunIso() });
  const [notlar, setNotlar] = useState(baslangic?.notlar ?? "");

  // "KDV"nin yanındaki Özel Vergi alanı için hızlı tanım ekleme modalı —
  // satırdan çıkmadan yeni bir vergi tanımlayıp kalıcı olarak kaydedebilme.
  const [quickAddItemId, setQuickAddItemId] = useState<string | null>(null);
  const [qaAd, setQaAd] = useState("");
  const [qaOran, setQaOran] = useState("0");

  const aktifVergiTanimlari = useMemo(
    () => (store?.vergiTanimlari ?? []).filter((v) => v.aktif),
    [store?.vergiTanimlari],
  );

  const isBuying = form.party.fieldLabel === "Tedarikçi";
  // Yalnızca Ayarlar > E-Fatura Entegratör Ayarları'nda bağlanan entegratör gösterilir.
  const aktifEntegrator = store?.eFaturaEntegrator?.aktif ? store.eFaturaEntegrator.saglayici : "";
  // Bayi listesi: Kullanıcı > Bayilik Başvuruları'nda onaylanan bayiler (yoksa alan gizlenir).
  const bayilikSatirlari = store?.getExtraRows("bayilik-basvurulari", BOS_SATIRLAR) ?? BOS_SATIRLAR;
  const bayiler = useMemo(
    () =>
      [...new Set(bayilikSatirlari.filter((r) => r.Durum === "Onaylandı").map((r) => (r["Firma/Kişi"] ?? "").trim()).filter(Boolean))],
    [bayilikSatirlari],
  );
  // Grup kodu: daha önce bu belge türünde kullanılan kodlar önerilir, yeni kod yazılabilir.
  const oncekiGrupKodlari = useMemo(
    () =>
      [...new Set((store?.getDocumentRows(config.key) ?? []).map((r) => r.grupKodu).filter((g) => g && g !== "—" && g !== "Genel"))].slice(0, 30),
    [store, config.key],
  );
  const kategoriTuru = KATEGORILI_FATURA_MODULLERI.Gelir.includes(config.key)
    ? ("Gelir" as const)
    : KATEGORILI_FATURA_MODULLERI.Gider.includes(config.key)
      ? ("Gider" as const)
      : null;

  // Ürün/Hizmet kartları (Stok > Stok Kartları ile aynı kaynak).
  const stokSeed = useMemo(() => buildSeedStokRows(), []);
  const stokSatirlari = store?.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed) ?? stokSeed;
  const urunKartlari = useMemo(
    () => stokSatirlari.map((r) => ({ rowId: r.__rowId, k: karttanOku(r) })).filter(({ k }) => k.aktif && k.ad),
    [stokSatirlari],
  );

  // Alıcı/Satıcı seçimi artık örnek bir isim listesi değil, gerçek Cari
  // Listesi'nden (Tanımlar > Cari ile aynı kaynak) besleniyor — Cari
  // ekranında GİB'den sorgulanıp kaydedilen bir mükellef, buradan da
  // doğrudan seçilebilir. Aranabilir seçimin en üstündeki (ve yanındaki) "Yeni ... ekle", bu ekrandan
  // hiç ayrılmadan TCKN/VKN ile GİB sorgusu yapıp yeni bir cari kartı
  // oluşturmayı sağlar (bkz. Özel Vergi hızlı ekleme ile aynı desen).
  const cariSeed = useMemo(() => buildSeedCariRows(), []);
  const cariRows = store?.getExtraRows(CARI_LISTESI_STORE_KEY, cariSeed) ?? cariSeed;
  const partyOptions = useMemo(() => {
    const tipFiltre = isBuying ? "Tedarikçi" : "Müşteri";
    const isimler = cariRows
      .filter((r) => (r["Kart Tipi"] ?? "").includes(tipFiltre))
      .map((r) => r["Cari Ünvan"])
      .filter((n): n is string => Boolean(n));
    return Array.from(new Set(isimler));
  }, [cariRows, isBuying]);

  // Aranabilir seçim için: ad + bağlı SMMM/VKN + aramada telefon/e-posta. En son eklenenler listenin başında.
  const cariSecenekleri = useMemo<CariSecenek[]>(() => {
    const kart = new Map(cariRows.map((r) => [r["Cari Ünvan"], r]));
    const dolu = (v?: string) => (v && v !== "—" ? v : "");
    return partyOptions.map((ad) => {
      const r = kart.get(ad) ?? {};
      const vkn = dolu(r["Vergi/TC Kimlik No"]);
      const alt = [bagliFirmaCoz(r.Notlar), vkn ? `VKN/TCKN ${vkn}` : ""].filter(Boolean).join(" · ");
      return { ad, alt, arama: [vkn, dolu(r.Telefon), dolu(r.GSM), dolu(r["E-posta"]), dolu(r["Cari Kodu"])].join(" ") };
    });
  }, [cariRows, partyOptions]);

  const tumCariAdlari = useMemo(
    () => Array.from(new Set(cariRows.map((r) => r["Cari Ünvan"]).filter((n): n is string => Boolean(n)))),
    [cariRows],
  );

  const [cariQuickAddOpen, setCariQuickAddOpen] = useState(false);
  const [caTcVkn, setCaTcVkn] = useState("");
  const [caSorgulaniyor, setCaSorgulaniyor] = useState(false);
  const [caSorguHata, setCaSorguHata] = useState("");
  const [caSorguSonucu, setCaSorguSonucu] = useState<GibKimlikSonucu | null>(null);
  const [caUnvan, setCaUnvan] = useState("");
  const [caVergiDairesi, setCaVergiDairesi] = useState("");
  const [caMersisNo, setCaMersisNo] = useState("");
  const [caAdres, setCaAdres] = useState("");

  const openCariQuickAdd = () => {
    setCaTcVkn("");
    setCaSorguHata("");
    setCaSorguSonucu(null);
    setCaUnvan("");
    setCaVergiDairesi("");
    setCaMersisNo("");
    setCaAdres("");
    setCariQuickAddOpen(true);
  };

  const cariQuickAddSorgula = async () => {
    const { tip, temiz } = numaraTipiVeGecerliligi(caTcVkn);
    if (!tip) {
      setCaSorguHata("Numara 11 haneli T.C. Kimlik No veya 10 haneli Vergi Kimlik No olmalıdır.");
      setCaSorguSonucu(null);
      return;
    }
    setCaSorgulaniyor(true);
    setCaSorguHata("");
    setCaSorguSonucu(null);
    const sonuc = await gibMukellefSorgula(temiz);
    setCaSorgulaniyor(false);
    if (!sonuc.ok) {
      setCaSorguHata(sonuc.hata);
      return;
    }
    const data = sonuc.data;
    setCaSorguSonucu(data);
    if (data.kayitli && data.adSoyadVeyaUnvan) setCaUnvan(data.adSoyadVeyaUnvan);
  };

  const saveCariQuickAdd = () => {
    if (!caUnvan.trim()) {
      store?.pushToast("Lütfen önce GİB'den sorgulayın veya ünvanı girin.", "destructive");
      return;
    }
    const cariKodu = `2025${String(cariRows.length + 1).padStart(8, "0")}`;
    store?.addExtraRow(
      CARI_LISTESI_STORE_KEY,
      {
        __rowId: `cari-${Date.now()}`,
        "Cari Kodu": cariKodu,
        "Cari Ünvan": caUnvan.trim(),
        Yetkili: caSorguSonucu?.tip === "gercek" ? caUnvan.trim() : "—",
        Tip: caSorguSonucu?.tip === "tuzel" ? "Kurumsal" : "Bireysel",
        "Kart Tipi": isBuying ? "Tedarikçi" : "Müşteri",
        Bakiye: "0,00 ₺",
        "Bakiye Durum": "—",
        "Bakiye Sayi": "0",
        "Vergi/TC Kimlik No": caTcVkn.replace(/\D/g, "") || "—",
        "MERSİS No": caMersisNo.trim() || "—",
        "Vergi Dairesi": caVergiDairesi.trim() || "—",
        "E-Fatura Mükellefi": caSorguSonucu ? (caSorguSonucu.eFaturaMukellefi ? "Evet" : "Hayır") : "—",
        "E-Fatura Etiketi": caSorguSonucu?.pkEtiketleri[0] ?? "—",
        Adres: caAdres.trim() || "—",
      },
      cariSeed,
    );
    setPartySelection(caUnvan.trim());
    setCariQuickAddOpen(false);
    store?.pushToast(
      `"${caUnvan.trim()}" cari kartı oluşturuldu ve ${form.party.fieldLabel.toLowerCase()} olarak seçildi.`,
      "success",
    );
  };
  const currency = fields.dovizCinsi || "TRY";

  const setField = (key: string, value: string) => {
    if (key === "dovizCinsi") {
      // Döviz seçilince kur, Ayarlar > Döviz Kuru Ayarları'ndaki (TCMB) kurdan doldurulur.
      const kur = value === "TRY" ? 1 : kurDegeri(store?.genelAyarlar?.kurlar, value);
      setFields((prev) => ({
        ...prev,
        dovizCinsi: value,
        ...(kur ? { dovizKuru: kur.toLocaleString("tr-TR", { maximumFractionDigits: 4 }) } : {}),
      }));
      return;
    }
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const computeItem = (item: LineItem) => {
    const miktar = parseNum(item.miktar);
    const birimFiyat = parseNum(item.birimFiyat);
    const tutar = autoCalc ? miktar * birimFiyat : parseNum(item.tutarManual);
    const kdvRate = item.kdvRate ?? 0;
    const kdvTutar = tutar * kdvRate;
    const ozelVergi = item.ozelVergiId
      ? (store?.vergiTanimlari ?? []).find((v) => v.id === item.ozelVergiId)
      : null;
    const ozelVergiTutar = ozelVergi ? tutar * (ozelVergi.oran / 100) : 0;
    const toplam = tutar + kdvTutar + ozelVergiTutar;
    return { tutar, kdvTutar, ozelVergi, ozelVergiTutar, toplam };
  };

  const totals = useMemo(() => {
    let malHizmet = 0;
    let kdvToplam = 0;
    let ozelVergiToplam = 0;
    let genelToplam = 0;
    for (const item of items) {
      const c = computeItem(item);
      malHizmet += c.tutar;
      kdvToplam += c.kdvTutar;
      ozelVergiToplam += c.ozelVergiTutar;
      genelToplam += c.toplam;
    }
    return { malHizmet, kdvToplam, ozelVergiToplam, genelToplam };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, autoCalc, store?.vergiTanimlari]);

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  };

  const selectProduct = (id: string, name: string) => {
    const aranan = name.trim().toLocaleLowerCase("tr-TR");
    const kart = aranan ? urunKartlari.find(({ k }) => k.ad.toLocaleLowerCase("tr-TR") === aranan || k.kod.toLocaleLowerCase("tr-TR") === aranan) : undefined;
    if (kart) {
      const { k } = kart;
      // Kart fiyatları TL ve KDV hariç tutulur; döviz faturada kura bölünür.
      const kur = currency === "TRY" ? 1 : parseNum(fields.dovizKuru ?? "");
      const tl = isBuying ? k.alisFiyati : k.satisFiyati;
      const fiyat = kur > 0 ? tl / kur : tl;
      const kdv = (isBuying ? k.alisKdv : k.satisKdv) / 100;
      updateItem(id, {
        urun: k.ad,
        stokRowId: kart.rowId,
        birim: k.birim || "",
        birimFiyat: fiyat ? String(Math.round(fiyat * 10000) / 10000) : "0",
        kdvRate: KDV_OPTIONS.some((o) => o.rate === kdv) ? kdv : null,
      });
      return;
    }
    const match = store?.demo ? PRODUCT_CATALOG.find((p) => p.name === name) : undefined;
    if (match) {
      updateItem(id, { urun: name, stokRowId: undefined, birim: match.birim, birimFiyat: String(match.fiyat) });
    } else {
      updateItem(id, { urun: name, stokRowId: undefined });
    }
  };

  /** Belgenin stok etkisini (yeni, düzenlenmiş) uygular; önceki hareketler geri alınır. */
  const stokuIsle = (belgeId: string, belgeNo: string) => {
    if (!store || !STOK_YONU[config.key]) return;
    const eksiye = belgeStokunuGuncelle(store, {
      moduleKey: config.key,
      docNoun: config.docNoun,
      belgeId,
      eskiNo: eskiNo || undefined,
      yeniNo: belgeNo,
      cari: partySelection,
      kalemler: items.map((it) => ({ stokRowId: it.stokRowId, urun: it.urun, miktar: parseNum(it.miktar) })),
    });
    if (eksiye.length) {
      store.pushToast(`Stok eksiye düştü: ${eksiye.join(", ")}. Alış faturası veya sayım ile düzeltin.`, "destructive");
    }
  };

  /** Yeni belgeyi ekler ya da düzenlenen belgeyi günceller. */
  const belgeyiYaz = (row: Record<string, string>) => {
    if (!store) return;
    if (odemeYon) {
      // Tahsilat/ödeme seçilen kasa-banka hesabına yansır; düzenlemede eski yansıma geri alınır.
      // Listeden girilmiş kısmi tahsilatlar (taksitler) korunur: formdaki toplam artırılırsa fark yeni bir
      // tahsilat olarak eklenir, "tamamı" seçilirse kalan tutar son tahsilat olur.
      const hesapId = odeme.hesapId ?? odemeHesapVarsayilan;
      const kod = row.__odeme === "tam" || row.__odeme === "kismi" ? row.__odeme : "bekliyor";
      const toplam = Number(row.__toplam) || 0;
      const hedef = kod === "tam" ? toplam : kod === "kismi" ? Number(row.__odenen) || 0 : 0;
      const tarih = (row.__odemeTarihi || bugunIso()).slice(0, 10);
      const onceki = mevcut ? odemeKayitlari(mevcut) : [];
      const oncekiToplam = onceki.reduce((t, k) => t + k.tutar, 0);
      const yuv = (n: number) => Math.round(n * 100) / 100;
      let kayitlar: OdemeKaydi[];
      if (hedef <= 0) kayitlar = [];
      else if (onceki.length && Math.abs(hedef - oncekiToplam) < 0.005) kayitlar = onceki;
      else if (onceki.length && hedef > oncekiToplam) kayitlar = [...onceki, { id: `k${Date.now().toString(36)}`, tarih, tutar: yuv(hedef - oncekiToplam), hesapId }];
      else kayitlar = [{ id: `k${Date.now().toString(36)}`, tarih, tutar: yuv(hedef), hesapId }];
      Object.assign(
        row,
        odemeKayitlariniYansit(store, {
          belgeId: row.__rowId,
          yon: odemeYon,
          toplam,
          kayitlar,
          kur: row.__doviz && row.__doviz !== "TRY" ? Number(row.__kur) || 1 : 1,
          belgeNo: row.faturaNo && row.faturaNo !== "—" ? row.faturaNo : "",
          belgeTuru: config.docNoun,
          cari: partySelection,
        }),
      );
      row.odemeDurumu = odemeEtiketi(row.__odeme as OdemeKodu, odemeYon);
      if (hesapId && kod !== "bekliyor") store.setOzelVeri(SON_ODEME_HESABI_KEY, () => hesapId);
    }
    if (mevcut) {
      for (const k of KORUNAN_ALANLAR) {
        if (mevcut[k] === undefined) continue;
        // Düzenleme sırasında e-belge yeniden gönderildiyse yeni durum/ETTN geçerlidir.
        if ((k === "durum" || k === "ettn") && row.ettn && row.ettn !== mevcut.ettn) continue;
        row[k] = mevcut[k];
      }
      store.updateDocumentRow(config.key, mevcut.__rowId, row);
    } else {
      store.addDocumentRow(config.key, row);
    }
  };

  const addItem = () => setItems((prev) => [...prev, makeEmptyItem()]);
  const duplicateItem = (id: string) =>
    setItems((prev) => {
      const idx = prev.findIndex((it) => it.id === id);
      if (idx === -1) return prev;
      const copy: LineItem = { ...prev[idx], id: `li-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` };
      return [...prev.slice(0, idx + 1), copy, ...prev.slice(idx + 1)];
    });
  const removeItem = (id: string) =>
    setItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));

  const openQuickAddVergi = (itemId: string) => {
    setQaAd("");
    setQaOran("0");
    setQuickAddItemId(itemId);
  };

  const saveQuickAddVergi = () => {
    const n = Number(qaOran);
    if (!qaAd.trim() || Number.isNaN(n) || n < 0) {
      store?.pushToast("Lütfen geçerli bir vergi adı ve oran girin.", "destructive");
      return;
    }
    const id = `vergi-${Date.now()}`;
    store?.addVergiTanimi({ id, ad: qaAd.trim(), kod: "ÖZEL", oran: n, aktif: true });
    if (quickAddItemId) updateItem(quickAddItemId, { ozelVergiId: id });
    setQuickAddItemId(null);
  };

  const [generatedNo] = useState(
    () => `${form.noSuffix}-${2026}${String(1000 + Math.floor(Math.random() * 8999))}`,
  );

  // "E-Fatura Gönder" yalnızca satış yönünde (alıcı bir Müşteri olan) ve
  // fatura tipi satırlara sahip ekranlarda anlamlıdır — Alış/Tedarikçi
  // faturaları ve İrsaliye ekranlarında gösterilmez.
  const canSendEFatura = !isBuying && form.lineItemStyle === "fatura";
  const [efaturaGonderiliyor, setEfaturaGonderiliyor] = useState(false);

  // "İrsaliye Gönder" — yalnızca satış yönünde (alıcı bir Müşteri olan)
  // irsaliye ekranlarında anlamlıdır; malı biz gönderiyoruzdur, dolayısıyla
  // e-İrsaliye'yi biz göndeririz (bkz. isnet-eirsaliye-servisi.ts —
  // İsNet'in SendDespatchAdviceXml servisini model alır).
  const canSendEIrsaliye = !isBuying && form.lineItemStyle === "irsaliye";
  const [eirsaliyeGonderiliyor, setEirsaliyeGonderiliyor] = useState(false);

  const buildRow = () => {
    const noValue = fields.faturaSeriNo?.trim() || fields.seriSiraNo?.trim() || eskiNo || generatedNo;
    const today = formatDateInput(nowLocal());
    const row: Record<string, string> = {
      __rowId: mevcut?.__rowId ?? `doc-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    };
    for (const col of config.listColumns) {
      switch (col.key) {
        case "faturaNo":
        case "irsaliyeSeriNo":
          row[col.key] = noValue;
          break;
        case "musteri":
        case "musteriTedarikci":
          row[col.key] = partySelection || "—";
          break;
        case "faturaTuru":
          row[col.key] = "e-Fatura";
          break;
        case "faturaTipi":
          row[col.key] = fields.faturaTipi || (isBuying ? "Alış" : "Satış");
          break;
        case "irsaliyeTipi":
          row[col.key] = fields.irsaliyeTipi || "SEVK";
          break;
        case "senaryoTipi":
          row[col.key] = fields.irsaliyeSenaryosu || "Temel";
          break;
        case "tutar":
        case "odenecekTutar":
          row[col.key] = formatAmount(totals.genelToplam, currency);
          break;
        case "kdvTutari":
          row[col.key] = formatAmount(totals.kdvToplam, currency);
          break;
        case "dovizCinsi":
        case "dovizKodu":
          row[col.key] = currency;
          break;
        case "durum":
          row[col.key] = "Taslak";
          break;
        case "iptalItiraz":
          row[col.key] = "—";
          break;
        case "vadeTarihi":
          row[col.key] = formatDateInput(fields.vadeTarihi) || "—";
          break;
        case "evrakTarihi":
        case "tarih":
          row[col.key] = formatDateInput(fields.faturaTarihi || fields.belgeTarihi) || today;
          break;
        case "sevkTarihi":
          row[col.key] = formatDateInput(fields.sevkTarihi || fields.fiiliSevkTarihi) || "—";
          break;
        case "muhasebelesmeDurumu":
          row[col.key] = "Muhasebeleşmedi";
          break;
        case "faturalasma":
          row[col.key] = "Faturalaşmadı";
          break;
        case "grupKodu":
          row[col.key] = grupKodu.trim() || "—";
          break;
        case "ozelKod":
          row[col.key] = ozelKod.trim() || "—";
          break;
        case "aciklama":
          row[col.key] = notlar.trim() || "—";
          break;
        case "tip":
          row[col.key] = "Mal";
          break;
        case "entegrasyonTipi":
          row[col.key] = aktifEntegrator || "—";
          break;
        default:
          row[col.key] = fields[col.key] || "—";
      }
    }
    // Raporlar (Satış, KDV, Cari Yaşlandırma) için ham değerler — listede gösterilmez.
    const kdvDagilimi: Record<string, { matrah: number; kdv: number }> = {};
    for (const it of items) {
      if (!it.urun.trim()) continue;
      const c = computeItem(it);
      const oran = String(Math.round((it.kdvRate ?? 0) * 100));
      const d = (kdvDagilimi[oran] ??= { matrah: 0, kdv: 0 });
      d.matrah += c.tutar;
      d.kdv += c.kdvTutar;
    }
    row.__matrah = String(totals.malHizmet);
    row.__kdv = String(totals.kdvToplam);
    row.__toplam = String(totals.genelToplam);
    row.__doviz = currency;
    row.__kur = String(parseNum(fields.dovizKuru || "1") || 1);
    row.__tarih = (fields.faturaTarihi || fields.belgeTarihi || nowLocal()).slice(0, 10);
    row.__vade = fields.vadeTarihi || "";
    row.__proje = fields.projeKodu || "";
    if (kategoriTuru && kategori) row.__kategori = kategori;
    if (odemeYon) {
      const odenenTutar = tutarCoz(odeme.odenen);
      // Kısmi tutar toplamı karşılıyorsa belge tamamen ödenmiş sayılır.
      const kod = odeme.kod === "kismi" && odenenTutar >= totals.genelToplam ? "tam" : odeme.kod === "kismi" && odenenTutar <= 0 ? "bekliyor" : odeme.kod;
      row.__odeme = kod;
      row.__odenen = kod === "kismi" ? String(odenenTutar) : kod === "tam" ? String(totals.genelToplam) : "0";
      row.__odemeTarihi = kod === "bekliyor" ? "" : odeme.tarih;
      row.odemeDurumu = odemeEtiketi(kod, odemeYon);
    }
    row.__kdvDagilimi = JSON.stringify(kdvDagilimi);
    row.__not = notlar.trim(); // listede cari adının altında görünen not (bkz. BelgeNotHucresi)
    const kayit: FormKaydi = { fields, partyType, partySelection, items, autoCalc, grupKodu, ozelKod, kategori, notlar, odeme };
    row.__form = JSON.stringify(kayit);
    if (mevcut) row.__guncelleme = new Date().toISOString();
    return row;
  };

  const resetForm = () => {
    setFields(initialFields);
    setPartySelection("");
    setPartyType(form.party.radioOptions[0]);
    setItems([makeEmptyItem()]);
    setGrupKodu("");
    setKategori("");
    setOdeme({ kod: "bekliyor", odenen: "", tarih: bugunIso() });
    setOzelKod("");
    setNotlar("");
    setActiveTab(form.tabs[0].key);
    setCariQuickAddOpen(false);
  };

  const submit = (mode: "close" | "new") => {
    if (!partySelection) {
      store?.pushToast(`Lütfen ${form.party.fieldLabel.toLowerCase()} seçiniz.`, "destructive");
      return;
    }
    const hasProduct = items.some((it) => it.urun.trim());
    if (!hasProduct) {
      store?.pushToast("Lütfen en az bir ürün/hizmet kalemi ekleyiniz.", "destructive");
      return;
    }
    const row = buildRow();
    belgeyiYaz(row);
    stokuIsle(row.__rowId, fields.faturaSeriNo?.trim() || fields.seriSiraNo?.trim() || eskiNo || generatedNo);
    store?.pushToast(mevcut ? `${config.docNoun} güncellendi.` : `${config.docNoun} oluşturuldu.`, "success");
    if (mevcut) {
      router.push(listHref);
      return;
    }
    if (mode === "close") {
      router.push(listHref);
    } else {
      resetForm();
    }
  };

  /**
   * İsNet SaveDocument uç noktasını model alan mock gönderim akışı (bkz.
   * src/lib/isnet-efatura-servisi.ts). Faturayı önce kendi listesine kaydeder
   * (submit() ile aynı satırı üretir), ardından alıcının GİB kimlik/MERSİS
   * sorgusundan (veya cari kaydından) gelen "E-Fatura Mükellefi" bilgisine
   * göre Giden E-Faturalar ya da e-Arşiv Faturaları listesine bir ETTN'li
   * kayıt ekler. Gerçek bir GİB/entegratör bağlantısı yoktur — bu tamamen
   * simülasyondur (bkz. Ayarlar > E-Fatura Entegratör Ayarları'ndaki uyarı).
   */
  const sendEFatura = async () => {
    if (!partySelection) {
      store?.pushToast(`Lütfen ${form.party.fieldLabel.toLowerCase()} seçiniz.`, "destructive");
      return;
    }
    const hasProduct = items.some((it) => it.urun.trim());
    if (!hasProduct) {
      store?.pushToast("Lütfen en az bir ürün/hizmet kalemi ekleyiniz.", "destructive");
      return;
    }

    const cari = cariRows.find((r) => r["Cari Ünvan"] === partySelection);
    const aliciEFaturaMukellefi = cari?.["E-Fatura Mükellefi"] === "Evet";
    const faturaNo = fields.faturaSeriNo?.trim() || fields.seriSiraNo?.trim() || eskiNo || generatedNo;

    setEfaturaGonderiliyor(true);
    const sonuc = await isnetBelgeGonder({
      faturaNo,
      entegrator: store?.eFaturaEntegrator.saglayici ?? "İsnet",
      aliciUnvan: partySelection,
      aliciVknTckn: cari?.["Vergi/TC Kimlik No"],
      aliciEFaturaMukellefi,
      toplamTutar: totals.genelToplam,
      paraBirimi: currency,
    });
    setEfaturaGonderiliyor(false);

    if (!sonuc.ok) {
      store?.pushToast(sonuc.hata, "destructive");
      return;
    }

    const kendiSatir = buildRow();
    kendiSatir.durum = sonuc.durum;
    kendiSatir.ettn = sonuc.ettn;
    belgeyiYaz(kendiSatir);
    stokuIsle(kendiSatir.__rowId, faturaNo);

    const hedefModulKey =
      sonuc.belgeTipi === "e-Fatura" ? "e-faturalar/giden-e-faturalar" : "e-arsiv-faturalari/giden-e-arsiv-faturalari";
    store?.addDocumentRow(hedefModulKey, {
      __rowId: `efat-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      faturaNo: sonuc.belgeNo,
      musteri: partySelection,
      faturaTipi: fields.faturaTipi || "Satış",
      senaryoTipi: fields.irsaliyeSenaryosu || "Temel",
      odenecekTutar: formatAmount(totals.genelToplam, currency),
      kdvTutari: formatAmount(totals.kdvToplam, currency),
      dovizKodu: currency,
      dovizCinsi: currency,
      durum: sonuc.durum,
      ettn: sonuc.ettn,
      tarih: formatDateInput(nowLocal()),
    });

    store?.pushToast(
      `${sonuc.belgeTipi} olarak gönderildi (demo) — ETTN: ${sonuc.ettn}. Bu bir simülasyondur, GİB'e gerçek belge iletilmedi.`,
      "success",
    );
    router.push(listHref);
  };

  /**
   * İsNet'in SendDespatchAdviceXml uç noktasını model alan mock gönderim
   * akışı (bkz. src/lib/isnet-eirsaliye-servisi.ts). İrsaliyeyi önce kendi
   * listesine kaydeder (submit() ile aynı satırı üretir), ardından Giden
   * e-İrsaliyeler listesine bir ETTN'li kayıt ekler. Gerçek bir GİB/İsNet
   * bağlantısı yoktur — bu tamamen simülasyondur.
   */
  const sendEIrsaliye = async () => {
    if (!partySelection) {
      store?.pushToast(`Lütfen ${form.party.fieldLabel.toLowerCase()} seçiniz.`, "destructive");
      return;
    }
    const hasProduct = items.some((it) => it.urun.trim());
    if (!hasProduct) {
      store?.pushToast("Lütfen en az bir ürün/hizmet kalemi ekleyiniz.", "destructive");
      return;
    }

    const cari = cariRows.find((r) => r["Cari Ünvan"] === partySelection);
    const irsaliyeNo = fields.seriSiraNo?.trim() || generatedNo;

    setEirsaliyeGonderiliyor(true);
    const sonuc = await isnetIrsaliyeGonder({
      irsaliyeNo,
      aliciUnvan: partySelection,
      aliciVknTckn: cari?.["Vergi/TC Kimlik No"],
      toplamTutar: totals.genelToplam,
      paraBirimi: currency,
    });
    setEirsaliyeGonderiliyor(false);

    if (!sonuc.ok) {
      store?.pushToast(sonuc.hata, "destructive");
      return;
    }

    const kendiSatir = buildRow();
    kendiSatir.durum = sonuc.durum;
    kendiSatir.ettn = sonuc.ettn;
    belgeyiYaz(kendiSatir);

    store?.addDocumentRow("e-irsaliyeler/giden-e-irsaliyeler", {
      __rowId: `eirs-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      irsaliyeSeriNo: sonuc.belgeNo,
      musteriTedarikci: partySelection,
      irsaliyeTipi: fields.irsaliyeTipi || "SEVK",
      senaryoTipi: fields.irsaliyeSenaryosu || "Temel",
      dovizCinsi: currency,
      durum: sonuc.durum,
      ettn: sonuc.ettn,
      tarih: formatDateInput(nowLocal()),
    });

    store?.pushToast(
      `e-İrsaliye olarak gönderildi (demo) — ETTN: ${sonuc.ettn}. Bu bir simülasyondur, alıcıya gerçek belge iletilmedi.`,
      "success",
    );
    router.push(listHref);
  };

  const lineItemLabels =
    form.lineItemStyle === "irsaliye"
      ? { kdvTutar: "Vergi Tutarı" }
      : { kdvTutar: "KDV Tutarı" };

  const PartyIcon = isBuying ? Building2 : User;

  return (
    <div className="flex flex-col gap-4 pb-24">
      <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-text">
        <Link href="/mukellef" className="hover:text-primary">
          Ana Sayfa
        </Link>
        <ChevronRight size={12} />
        <Link href={listHref} className="hover:text-primary">
          {listTitle}
        </Link>
        <ChevronRight size={12} />
        <span className="font-semibold text-foreground">{mevcut ? `Düzenle — ${eskiNo || "belge"}` : "Yeni"}</span>
      </div>

      {duzenleId && !mevcut ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
          Düzenlenecek belge bulunamadı; kaydederseniz yeni belge olarak oluşturulur.
        </div>
      ) : null}
      {mevcut ? (
        <div className="flex flex-col gap-1 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5 text-xs text-foreground/80">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Pencil size={14} className="text-primary" />
            {eskiNo || config.docNoun} düzenleniyor
          </span>
          {mevcut.ettn ? (
            <span className="text-amber-800">
              Bu belge e-belge olarak gönderilmiş görünüyor (ETTN {mevcut.ettn}). Gönderilmiş e-fatura GİB&apos;de değiştirilemez;
              gerçek düzeltme için iptal veya iade faturası gerekir. Buradaki değişiklik yalnızca kendi kayıtlarınızı günceller.
            </span>
          ) : null}
          {baslangic?.eski ? (
            <span>
              Bu belge önceki sürümde kaydedildiği için kalemleri KDV oranına göre özet olarak açıldı. Kalemleri gerektiği gibi
              düzenleyebilirsiniz; tutar ve KDV toplamları korunur.
            </span>
          ) : null}
          {STOK_YONU[config.key] ? <span>Kaydettiğinizde stok hareketleri de yeni kalemlere göre düzeltilir.</span> : null}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Party card */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
              <PartyIcon size={16} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground">{form.party.cardTitle}</h2>
              <p className="text-xs text-muted-text">{form.party.cardSubtitle}</p>
            </div>
          </div>
          <div className="mb-3 flex flex-wrap gap-4">
            {form.party.radioOptions.map((opt) => (
              <label key={opt} className="flex items-center gap-1.5 text-sm text-foreground">
                <input
                  type="radio"
                  name="party-type"
                  checked={partyType === opt}
                  onChange={() => setPartyType(opt)}
                  className="accent-primary"
                />
                {opt}
              </label>
            ))}
          </div>
          <CariSecici
            secenekler={cariSecenekleri}
            value={partySelection}
            onChange={setPartySelection}
            onYeni={openCariQuickAdd}
            placeholder={form.party.selectPlaceholder}
            yeniEtiketi={`Yeni ${form.party.fieldLabel.toLocaleLowerCase("tr-TR")} ekle`}
          />
          <p className="mt-1.5 text-[11px] text-muted-text">
            Liste, Müşteri/Tedarikçi &gt; Cari Listesi ile aynı kayıtları gösterir.
          </p>
        </div>

        {/* Info card with tabs */}
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
              <FileText size={16} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground">{form.infoCardTitle}</h2>
              <p className="text-xs text-muted-text">{form.infoCardSubtitle}</p>
            </div>
          </div>

          <div className="mb-4 flex flex-wrap gap-1 rounded-xl bg-muted-bg p-1">
            {form.tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                  activeTab === tab.key
                    ? "bg-card text-primary shadow-sm"
                    : "text-muted-text hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {form.tabs.map((tab) =>
            tab.key === activeTab ? (
              <div key={tab.key} className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {tab.fields.map((f) =>
                  f.key === "entegrasyonTipi" ? (
                    <div key={f.key} className="flex flex-col gap-1.5 text-sm">
                      <span className="font-medium text-foreground">{f.label}</span>
                      {aktifEntegrator ? (
                        <div className="flex items-center gap-2 rounded-lg border border-border bg-muted-bg/60 px-3 py-2 text-sm text-foreground">
                          <span className="h-2 w-2 shrink-0 rounded-full bg-success" />
                          <span className="truncate">{aktifEntegrator}</span>
                          <span className="ml-auto shrink-0 text-[11px] text-muted-text">
                            {store?.eFaturaEntegrator.ortam === "canli" ? "Canlı" : "Test"}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-text">
                          Aktif entegratör yok
                          <Link href="/mukellef/ayarlar/e-fatura-entegrator-ayarlari" className="shrink-0 font-semibold text-primary hover:underline">
                            Entegratör tanımla
                          </Link>
                        </div>
                      )}
                    </div>
                  ) : f.key === "bayi" && bayiler.length === 0 ? null : (
                    <FieldInput
                      key={f.key}
                      field={
                        CARI_ALANLARI.has(f.key)
                          ? { ...f, options: tumCariAdlari, placeholder: tumCariAdlari.length ? "Cari seçin" : "Önce cari ekleyin" }
                          : f.key === "bayi"
                            ? { ...f, options: bayiler }
                            : f
                      }
                      value={fields[f.key] ?? ""}
                      onChange={(v) => setField(f.key, v)}
                    />
                  ),
                )}
              </div>
            ) : null,
          )}
        </div>
      </div>

      {/* Line items */}
      <YatayKaydirma className="rounded-xl border border-border">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-muted-bg">
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">Ürün</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">Birim</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">Miktar</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">Birim Fiyat</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">Tutar</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">KDV</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">Özel Vergi</th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">
                {lineItemLabels.kdvTutar}
              </th>
              <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">Toplam Tutar</th>
              {form.lineItemStyle === "irsaliye" ? (
                <th className="px-3 py-2.5 text-left text-xs font-semibold text-muted-text">Açıklama</th>
              ) : null}
              <th className="px-3 py-2.5 text-right text-xs font-semibold text-muted-text">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const c = computeItem(item);
              return (
                <tr key={item.id} className="border-t border-border">
                  <td className="px-3 py-2">
                    <input
                      list={`urunler-${item.id}`}
                      value={item.urun}
                      onChange={(e) => selectProduct(item.id, e.target.value)}
                      placeholder="Ürün seçin veya yeni ürün ekleyiniz"
                      className="w-[220px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                    />
                    {(() => {
                      const kayit = item.stokRowId ? urunKartlari.find((x) => x.rowId === item.stokRowId) : undefined;
                      if (!kayit || !kayit.k.stokTakibi || kayit.k.tur !== "Ürün" || !STOK_YONU[config.key]) return null;
                      const yetersiz = STOK_YONU[config.key].yon < 0 && parseNum(item.miktar) > kayit.k.stokMiktari;
                      return (
                        <span className={cn("mt-1 block text-[10px]", yetersiz ? "font-semibold text-destructive-text" : "text-muted-text")}>
                          Stokta: {kayit.k.stokMiktari.toLocaleString("tr-TR")} {kayit.k.birim}
                          {yetersiz ? " — yetersiz" : ""}
                        </span>
                      );
                    })()}
                    <datalist id={`urunler-${item.id}`}>
                      {urunKartlari.map(({ rowId, k }) => (
                        <option key={rowId} value={k.ad}>
                          {`${k.kod}${k.stokTakibi && k.tur === "Ürün" ? ` · Stok: ${k.stokMiktari.toLocaleString("tr-TR")} ${k.birim}` : ""}`}
                        </option>
                      ))}
                      {store?.demo
                        ? PRODUCT_CATALOG.filter((p) => !urunKartlari.some(({ k }) => k.ad === p.name)).map((p) => (
                            <option key={p.name} value={p.name} />
                          ))
                        : null}
                    </datalist>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={item.birim}
                      onChange={(e) => updateItem(item.id, { birim: e.target.value })}
                      className="w-[100px] rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                    >
                      <option value="">Birim seçin</option>
                      {item.birim && !BIRIM_OPTIONS.includes(item.birim) ? (
                        <option value={item.birim}>{item.birim}</option>
                      ) : null}
                      {BIRIM_OPTIONS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      value={item.miktar}
                      onChange={(e) => updateItem(item.id, { miktar: e.target.value })}
                      className="w-[70px] rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      value={item.birimFiyat}
                      onChange={(e) => updateItem(item.id, { birimFiyat: e.target.value })}
                      className="w-[90px] rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      value={autoCalc ? c.tutar.toFixed(2) : item.tutarManual}
                      disabled={autoCalc}
                      onChange={(e) => updateItem(item.id, { tutarManual: e.target.value })}
                      className="w-[90px] rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary disabled:bg-muted-bg disabled:text-muted-text"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={item.kdvRate == null ? "" : String(item.kdvRate)}
                      onChange={(e) =>
                        updateItem(item.id, { kdvRate: e.target.value === "" ? null : Number(e.target.value) })
                      }
                      className="w-[100px] rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                    >
                      <option value="">KDV seçin</option>
                      {KDV_OPTIONS.map((k) => (
                        <option key={k.label} value={k.rate}>
                          {k.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={item.ozelVergiId ?? ""}
                      onChange={(e) => {
                        if (e.target.value === YENI_OZEL_VERGI) {
                          openQuickAddVergi(item.id);
                          return;
                        }
                        updateItem(item.id, { ozelVergiId: e.target.value || null });
                      }}
                      className="w-[160px] rounded-lg border border-border bg-background px-2 py-1.5 text-xs outline-none focus:border-primary"
                    >
                      <option value="">Özel vergi yok</option>
                      {aktifVergiTanimlari.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.ad} (%{v.oran})
                        </option>
                      ))}
                      <option value={YENI_OZEL_VERGI}>+ Yeni özel vergi tanımla...</option>
                    </select>
                    {c.ozelVergi ? (
                      <div className="mt-1 text-[11px] font-medium text-muted-text">
                        +{c.ozelVergiTutar.toFixed(2)} {currency}
                      </div>
                    ) : null}
                  </td>
                  <td className="px-3 py-2 text-xs text-foreground">{c.kdvTutar.toFixed(2)}</td>
                  <td className="px-3 py-2 text-xs font-semibold text-foreground">{c.toplam.toFixed(2)}</td>
                  {form.lineItemStyle === "irsaliye" ? (
                    <td className="px-3 py-2">
                      <input
                        value={item.aciklama}
                        onChange={(e) => updateItem(item.id, { aciklama: e.target.value })}
                        placeholder="Açıklama"
                        className="w-[140px] rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs outline-none focus:border-primary"
                      />
                    </td>
                  ) : null}
                  <td className="px-3 py-2">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={addItem}
                        aria-label="Yeni satır ekle"
                        title="Yeni satır ekle"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
                      >
                        <Plus size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateItem(item.id)}
                        aria-label="Satırı çoğalt"
                        title="Satırı çoğalt"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
                      >
                        <Copy size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        disabled={items.length <= 1}
                        aria-label="Satırı sil"
                        title="Satırı sil"
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </YatayKaydirma>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <button
            type="button"
            role="switch"
            aria-checked={autoCalc}
            onClick={() => setAutoCalc((v) => !v)}
            className={cn(
              "relative flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
              autoCalc ? "bg-primary" : "bg-[#CBD5E1]",
            )}
          >
            <span
              className={cn(
                "inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform",
                autoCalc ? "translate-x-[18px]" : "translate-x-0.5",
              )}
            />
          </button>
          Otomatik hesaplama
        </label>
        <button
          type="button"
          onClick={addItem}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Plus size={13} />
          {form.lineItemButtonLabel}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-1 text-sm font-bold text-foreground">{config.docNoun} Detay Bilgileri</h3>
          <p className="mb-4 text-xs text-muted-text">{config.docNoun} detay bilgilerini düzenleyebilirsiniz.</p>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {odemeYon ? (
              <div className="col-span-full flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">{odemeYon === "tahsilat" ? "Tahsilat Durumu" : "Ödeme Durumu"}</span>
                <OdemeDurumuSecici
                  yon={odemeYon}
                  deger={odeme}
                  onChange={setOdeme}
                  toplam={totals.genelToplam}
                  paraBirimi={currency}
                />
                <span className="text-[11px] text-muted-text">
                  Vade tarihi geçen ve {odemeYon === "tahsilat" ? "tahsil edilmeyen" : "ödenmeyen"} faturalar listede otomatik &quot;Gecikmiş&quot; görünür.
                </span>
              </div>
            ) : null}
            {kategoriTuru ? (
              <label className="col-span-full flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">{kategoriTuru} Kategorisi</span>
                <KategoriSecici
                  tur={kategoriTuru}
                  value={kategori}
                  onChange={setKategori}
                  bosEtiket="Kategori seçin (boşsa Kategorisiz)"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <span className="text-[11px] text-muted-text">Raporlar &gt; Gelir-Gider Raporu bu kategoriye göre gruplar.</span>
              </label>
            ) : null}
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Grup Kodu</span>
              <input
                value={grupKodu}
                onChange={(e) => setGrupKodu(e.target.value)}
                list={`grup-kodlari-${formInstanceId}`}
                placeholder="İsteğe bağlı (ör. bölge, şube)"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <datalist id={`grup-kodlari-${formInstanceId}`}>
                {oncekiGrupKodlari.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">{config.docNoun} Özel Kod</span>
              <input
                value={ozelKod}
                onChange={(e) => setOzelKod(e.target.value)}
                placeholder={`${config.docNoun} Özel Kod`}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <label className="col-span-full flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Notlar</span>
              <textarea
                value={notlar}
                onChange={(e) => setNotlar(e.target.value)}
                placeholder="Notlar"
                rows={4}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <h3 className="mb-4 text-xs font-bold tracking-wide text-foreground">{form.summaryTitle}</h3>
          <div className="flex flex-col gap-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-text">Mal Hizmet Toplam Tutarı:</span>
              <span className="font-semibold text-foreground">{formatAmount(totals.malHizmet, currency)}</span>
            </div>
            {totals.ozelVergiToplam > 0 ? (
              <div className="flex items-center justify-between">
                <span className="text-muted-text">Özel Vergiler:</span>
                <span className="font-semibold text-foreground">{formatAmount(totals.ozelVergiToplam, currency)}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-between">
              <span className="text-muted-text">Vergiler Dahil Toplam Tutar:</span>
              <span className="font-semibold text-foreground">{formatAmount(totals.genelToplam, currency)}</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-2.5">
              <span className="font-bold text-foreground">Tutar:</span>
              <span className="font-bold text-primary">{formatAmount(totals.genelToplam, currency)}</span>
            </div>
          </div>
        </div>
      </div>

      {canSendEFatura ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>E-Fatura Gönder (demo):</strong> Sağ alttaki yeşil gönder butonu, Ayarlar &gt; E-Fatura
            Entegratör Ayarları&apos;ndan seçtiğiniz entegratöre İsNet SaveDocument API&apos;sini model alan bir
            gönderim simülasyonu yapar; bir ETTN üretir ve belgeyi, alıcının e-Fatura mükellefiyet bilgisine göre
            otomatik olarak Giden E-Faturalar veya e-Arşiv Faturaları listesine ekler. Gerçek bir entegratör
            hesabı/GİB bağlantısı olmadığından <strong>belge gerçekte iletilmez.</strong>
          </span>
        </div>
      ) : null}

      {canSendEIrsaliye ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>İrsaliye Gönder — e-İrsaliye (demo):</strong> Sağ alttaki mavi gönder butonu, İsNet&apos;in
            SendDespatchAdviceXml servisini model alan bir gönderim simülasyonu yapar; bir ETTN üretir ve belgeyi
            Giden e-İrsaliyeler listesine ekler. Alıcı tarafın irsaliye yanıtı (ReceiptAdvice) bu demo ortamında
            Gelen e-İrsaliyeler ekranındaki Kabul Et/Reddet paneliyle simüle edilebilir. Gerçek bir GİB/İsNet
            bağlantısı olmadığından <strong>belge gerçekte iletilmez.</strong>
          </span>
        </div>
      ) : null}

      <div className="fixed bottom-6 right-6 z-[80] flex flex-col gap-2.5">
        {canSendEFatura ? (
          <button
            type="button"
            onClick={sendEFatura}
            disabled={efaturaGonderiliyor}
            aria-label="E-Fatura Gönder (demo)"
            title="E-Fatura Gönder — demo/simülasyon, GİB'e gerçek belge iletilmez"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-white shadow-[0_14px_30px_-10px_rgba(5,150,105,0.6)] transition-colors hover:bg-emerald-700 disabled:opacity-60"
          >
            {efaturaGonderiliyor ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
          </button>
        ) : null}
        {canSendEIrsaliye ? (
          <button
            type="button"
            onClick={sendEIrsaliye}
            disabled={eirsaliyeGonderiliyor}
            aria-label="İrsaliye Gönder (demo)"
            title="İrsaliye Gönder — demo/simülasyon, alıcıya gerçek belge iletilmez"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-600 text-white shadow-[0_14px_30px_-10px_rgba(2,132,199,0.6)] transition-colors hover:bg-sky-700 disabled:opacity-60"
          >
            {eirsaliyeGonderiliyor ? <Loader2 size={17} className="animate-spin" /> : <Send size={17} />}
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => submit("new")}
          aria-label="Kaydet ve Yeni Ekle"
          title="Kaydet ve Yeni Ekle"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-white shadow-[0_14px_30px_-10px_rgba(30,64,175,0.6)] transition-colors hover:bg-[#2f6fe0]"
        >
          <Copy size={17} />
        </button>
        <button
          type="button"
          onClick={() => submit("close")}
          aria-label="Kaydet ve Kapat"
          title="Kaydet ve Kapat"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-primary text-white shadow-[0_14px_30px_-10px_rgba(30,64,175,0.6)] transition-colors hover:bg-[#1B3696]"
        >
          <Check size={18} />
        </button>
      </div>

      {quickAddItemId ? (
        <Modal title="Yeni Özel Vergi Tanımla" onClose={() => setQuickAddItemId(null)}>
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted-text">
              Burada tanımladığınız vergi kalıcı olarak kaydedilir; bundan sonra oluşturacağınız tüm faturalarda
              KDV&apos;nin yanındaki listede hazır seçenek olarak görünür — her seferinde yeniden girmeniz gerekmez.
              (Örn. bir otel için &quot;Konaklama Vergisi&quot;.)
            </p>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Vergi Adı
              <input
                value={qaAd}
                onChange={(e) => setQaAd(e.target.value)}
                placeholder="Örn. Konaklama Vergisi"
                autoFocus
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Oran (%)
              <input
                type="number"
                min="0"
                step="0.01"
                value={qaOran}
                onChange={(e) => setQaOran(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickAddItemId(null)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted-bg"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={saveQuickAddVergi}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
              >
                Kaydet ve Seç
              </button>
            </div>
          </div>
        </Modal>
      ) : null}

      {cariQuickAddOpen ? (
        <Modal
          title={`Yeni ${form.party.fieldLabel} Ekle (GİB'den Sorgula)`}
          onClose={() => setCariQuickAddOpen(false)}
        >
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted-text">
              T.C. Kimlik No veya Vergi Kimlik No girip GİB e-Fatura kayıtlı kullanıcı listesinden ünvanı ve
              e-Fatura durumunu çekin; vergi dairesi ve adresi elle girin. Kaydettiğinizde bu kişi/kurum kalıcı bir cari kartı olarak
              Müşteri/Tedarikçi &gt; Cari Listesi&apos;ne eklenir ve bu faturada {form.party.fieldLabel.toLowerCase()} olarak seçilir.
            </p>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              T.C. Kimlik No / Vergi Kimlik No
              <div className="flex gap-2">
                <input
                  value={caTcVkn}
                  onChange={(e) => setCaTcVkn(e.target.value)}
                  placeholder={`Örn. ${ORNEK_TCKN} veya ${ORNEK_VKN}`}
                  inputMode="numeric"
                  autoFocus
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={cariQuickAddSorgula}
                  disabled={caSorgulaniyor}
                  className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:opacity-60"
                >
                  {caSorgulaniyor ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
                  {caSorgulaniyor ? "Sorgulanıyor..." : "GİB'den Sorgula"}
                </button>
              </div>
            </label>
            {caSorguHata ? (
              <span className="flex items-center gap-1.5 text-xs font-medium text-destructive-text">
                <CircleAlert size={13} />
                {caSorguHata}
              </span>
            ) : caSorguSonucu ? (
              <span
                className={`flex items-start gap-1.5 text-xs font-medium ${caSorguSonucu.kayitli ? "text-success" : "text-amber-700"}`}
              >
                {caSorguSonucu.kayitli ? (
                  <CircleCheck size={13} className="mt-px shrink-0" />
                ) : (
                  <TriangleAlert size={13} className="mt-px shrink-0" />
                )}
                {gibSonucOzeti(caSorguSonucu)}
              </span>
            ) : null}
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Ünvan / Ad Soyad
              <input
                value={caUnvan}
                onChange={(e) => setCaUnvan(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
                Vergi Dairesi
                <input
                  value={caVergiDairesi}
                  onChange={(e) => setCaVergiDairesi(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
                MERSİS No
                <input
                  value={caMersisNo}
                  onChange={(e) => setCaMersisNo(e.target.value)}
                  placeholder="Yalnızca kurumsal"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Adres
              <input
                value={caAdres}
                onChange={(e) => setCaAdres(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCariQuickAddOpen(false)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted-bg"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={saveCariQuickAdd}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
              >
                Kaydet ve Seç
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: FormField;
  value: string;
  onChange: (v: string) => void;
}) {
  const wrapClass = field.type === "textarea" ? "sm:col-span-2" : "";
  return (
    <label className={cn("flex flex-col gap-1.5 text-sm", wrapClass)}>
      <span className="font-medium text-foreground">{field.label}</span>
      {field.type === "select" ? (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        >
          {field.placeholder ? <option value="">{field.placeholder}</option> : null}
          {field.options?.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      ) : field.type === "textarea" ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          rows={3}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      ) : field.type === "datetime" ? (
        <input
          type="datetime-local"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      ) : field.type === "date" ? (
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      )}
    </label>
  );
}
