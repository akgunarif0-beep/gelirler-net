/**
 * Üretim / imalat maliyet modülü — saf hesap ve veri dönüşümleri.
 *
 * Maliyet modeli (Tek Düzen Hesap Planı'ndaki 7/A ayrımıyla uyumlu):
 *   710 Direkt İlk Madde ve Malzeme = Σ reçete miktarı × birim fiyat
 *       (+ fire: miktar × fire% × birim fiyat — ayrı satırda gösterilir)
 *   720 Direkt İşçilik   = Σ operasyon süresi (saat) × kişi × iş merkezi işçilik saat ücreti
 *       Makine payı      = Σ operasyon süresi (saat) × iş merkezi makine saat maliyeti
 *                          (amortisman + enerji + bakım; GÜG içinde ayrıca izlenir)
 *   730 Genel Üretim Giderleri = seçilen dağıtım anahtarına göre yükleme
 *       (direkt maliyetin %'si / işçilik saati / makine saati / birim başına)
 *   + Ek giderler (ambalaj, fason, nakliye…; birim veya parti başına)
 *
 * Reçete "parti miktarı" (ör. 1 adet, 100 kg) için yazılır; hazırlık süresi ve
 * parti başı giderler partiye yayılır, birim maliyet = toplam / parti miktarı.
 * Çok seviyeli reçete: bir hammadde satırı, aktif reçetesi olan bir yarı mamulse
 * fiyatı o reçetenin birim maliyetinden (özyinelemeli) gelir.
 */

import { karHesapla, karttanOku, sayiCoz, type UrunKarti } from "@/lib/urun-karti";

/** Üretim sekmelerinin adres parçaları. Sunucu bileşeni olan sayfa yönlendiricisi
 * de kullandığı için istemci (client) modülü olmayan bu dosyada durur. */
export const URETIM_SLUGLARI = ["maliyet-analizi", "receteler", "is-emirleri", "is-merkezleri", "uretim-raporu"] as const;

export const RECETELER_KEY = "uretim/receteler";
export const IS_MERKEZLERI_KEY = "uretim/is-merkezleri";
export const IS_EMIRLERI_KEY = "uretim/is-emirleri";
export const ALIS_FATURALARI_KEY = "giderler/alis-faturalari";

/* ------------------------------------------------------------------ */
/* Tipler                                                              */
/* ------------------------------------------------------------------ */

export interface IsMerkezi {
  rowId?: string;
  ad: string;
  tur: "İşçilik" | "Makine" | "Karma";
  /** ₺ / kişi-saat (SGK işveren payı, yan haklar dahil) */
  iscilikSaat: number;
  /** ₺ / makine-saati (amortisman + enerji + bakım) */
  makineSaat: number;
  /** Aylık kullanılabilir kapasite (saat) — doluluk raporu için */
  aylikKapasite: number;
  aciklama: string;
  aktif: boolean;
}

export type FiyatKaynagi = "kart" | "sonAlis";

export interface MalzemeSatiri {
  id: string;
  stokRowId?: string;
  ad: string;
  birim: string;
  /** Parti miktarı için gereken net miktar */
  miktar: number;
  /** Fire / zayiat yüzdesi */
  fire: number;
  /** Elle girilmiş birim fiyat (KDV hariç). null → kaynaktan otomatik */
  elleFiyat: number | null;
}

export interface OperasyonSatiri {
  id: string;
  ad: string;
  isMerkeziId: string;
  /** Parti başına hazırlık / ayar süresi (dk) */
  hazirlikDk: number;
  /** 1 birim mamul için işlem süresi (dk) */
  birimDk: number;
  kisi: number;
}

export interface EkGiderSatiri {
  id: string;
  ad: string;
  tip: "birim" | "parti";
  tutar: number;
}

export type GugYontemi = "yok" | "yuzde" | "iscilikSaat" | "makineSaat" | "birim";

export interface Recete {
  rowId?: string;
  mamulRowId?: string;
  mamulAd: string;
  birim: string;
  partiMiktari: number;
  versiyon: string;
  durum: "Aktif" | "Taslak" | "Pasif";
  fiyatKaynagi: FiyatKaynagi;
  malzemeler: MalzemeSatiri[];
  operasyonlar: OperasyonSatiri[];
  ekGiderler: EkGiderSatiri[];
  gugYontemi: GugYontemi;
  gugOran: number;
  /** Satış üzerinden hedef kâr marjı (%) */
  hedefMarj: number;
  aciklama: string;
}

export interface Senaryo {
  malzeme: number;
  iscilik: number;
  makine: number;
  gug: number;
  ek: number;
}
export const SENARYO_YOK: Senaryo = { malzeme: 0, iscilik: 0, makine: 0, gug: 0, ek: 0 };

export interface MalzemeSonucu {
  satir: MalzemeSatiri;
  birimFiyat: number;
  fiyatKaynak: "elle" | "recete" | "sonAlis" | "kart" | "yok";
  netTutar: number;
  fireTutar: number;
  brutMiktar: number;
  /** Stok kartı stok takibinde mi (MRP / stok düşümü için) */
  stokTakibi: boolean;
  stokMiktari: number;
}

export interface OperasyonSonucu {
  satir: OperasyonSatiri;
  merkez?: IsMerkezi;
  sureSaat: number;
  iscilik: number;
  makine: number;
}

export interface MaliyetSonucu {
  parti: number;
  malzemeler: MalzemeSonucu[];
  operasyonlar: OperasyonSonucu[];
  malzemeNet: number;
  fire: number;
  malzeme: number;
  iscilik: number;
  makine: number;
  ek: number;
  direkt: number;
  gug: number;
  toplam: number;
  birim: number;
  iscilikSaat: number;
  makineSaat: number;
  hedefSatis: number;
  mevcutSatis: number;
  mevcutMarj: number | null;
  eksikFiyat: string[];
}

/* ------------------------------------------------------------------ */
/* Yardımcılar                                                         */
/* ------------------------------------------------------------------ */

const n = (v: unknown) => {
  const x = typeof v === "number" ? v : Number(v);
  return Number.isFinite(x) ? x : 0;
};
export const yuvarla = (v: number, b = 4) => Math.round(v * 10 ** b) / 10 ** b;
export const tl = (v: number) =>
  `${v.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
export const sayiBicim = (v: number, b = 3) => v.toLocaleString("tr-TR", { maximumFractionDigits: b });
let idSayac = 0;
export const yeniId = (onek = "u") => `${onek}-${Date.now().toString(36)}-${(++idSayac).toString(36)}`;
const kucuk = (s: string) => s.trim().toLocaleLowerCase("tr-TR");

/* ------------------------------------------------------------------ */
/* Saklama (panel_verileri satırları)                                  */
/* ------------------------------------------------------------------ */

export function merkezOku(r: Record<string, string>): IsMerkezi {
  const tur = r["Tür"] === "Makine" || r["Tür"] === "Karma" ? r["Tür"] : "İşçilik";
  return {
    rowId: r.__rowId,
    ad: r["İş Merkezi"] ?? "",
    tur,
    iscilikSaat: n(r.__iscilikSaat ?? sayiCoz(r["İşçilik ₺/saat"])),
    makineSaat: n(r.__makineSaat ?? sayiCoz(r["Makine ₺/saat"])),
    aylikKapasite: n(r.__aylikKapasite ?? sayiCoz(r["Aylık Kapasite"])),
    aciklama: r.Açıklama && r.Açıklama !== "—" ? r.Açıklama : "",
    aktif: r.Durum !== "Pasif",
  };
}

export function merkezYaz(m: IsMerkezi): Record<string, string> {
  return {
    "İş Merkezi": m.ad.trim(),
    "Tür": m.tur,
    "İşçilik ₺/saat": m.iscilikSaat ? tl(m.iscilikSaat) : "—",
    "Makine ₺/saat": m.makineSaat ? tl(m.makineSaat) : "—",
    "Aylık Kapasite": m.aylikKapasite ? `${sayiBicim(m.aylikKapasite, 1)} saat` : "—",
    Açıklama: m.aciklama.trim() || "—",
    Durum: m.aktif ? "Aktif" : "Pasif",
    __iscilikSaat: String(m.iscilikSaat),
    __makineSaat: String(m.makineSaat),
    __aylikKapasite: String(m.aylikKapasite),
  };
}

export const bosRecete = (): Recete => ({
  mamulAd: "",
  birim: "Adet",
  partiMiktari: 1,
  versiyon: "V1",
  durum: "Aktif",
  fiyatKaynagi: "kart",
  malzemeler: [],
  operasyonlar: [],
  ekGiderler: [],
  gugYontemi: "yuzde",
  gugOran: 0,
  hedefMarj: 25,
  aciklama: "",
});

export function receteOku(r: Record<string, string>): Recete {
  let v: Partial<Recete> = {};
  try {
    v = r.__veri ? (JSON.parse(r.__veri) as Partial<Recete>) : {};
  } catch {
    v = {};
  }
  const b = bosRecete();
  return {
    ...b,
    ...v,
    rowId: r.__rowId,
    mamulAd: v.mamulAd ?? r.Mamul ?? "",
    malzemeler: Array.isArray(v.malzemeler) ? v.malzemeler : [],
    operasyonlar: Array.isArray(v.operasyonlar) ? v.operasyonlar : [],
    ekGiderler: Array.isArray(v.ekGiderler) ? v.ekGiderler : [],
    partiMiktari: n(v.partiMiktari) > 0 ? n(v.partiMiktari) : 1,
  };
}

export function receteYaz(rc: Recete, sonuc: MaliyetSonucu | null): Record<string, string> {
  const { rowId: _rowId, ...veri } = rc;
  void _rowId;
  return {
    Mamul: rc.mamulAd.trim(),
    Versiyon: rc.versiyon.trim() || "V1",
    "Parti": `${sayiBicim(rc.partiMiktari)} ${rc.birim}`,
    "Malzeme Sayısı": String(rc.malzemeler.length),
    "Birim Maliyet": sonuc ? tl(sonuc.birim) : "—",
    Durum: rc.durum,
    "Güncelleme": new Date().toLocaleDateString("tr-TR"),
    __birimMaliyet: sonuc ? String(yuvarla(sonuc.birim, 4)) : "",
    __veri: JSON.stringify(veri),
  };
}

/* ------------------------------------------------------------------ */
/* Fiyat kaynakları                                                    */
/* ------------------------------------------------------------------ */

export interface FiyatBaglami {
  kartlar: { r: Record<string, string>; k: UrunKarti }[];
  merkezler: IsMerkezi[];
  receteler: Recete[];
  /** stokRowId veya küçük harf ürün adı → son alış birim fiyatı (₺, KDV hariç) ve tarihi */
  sonAlis: Map<string, { fiyat: number; tarih: string }>;
}

/** Alış faturalarının kalemlerinden her ürünün en son alış birim fiyatını çıkarır. */
export function sonAlisFiyatlari(faturalar: Record<string, string>[]): Map<string, { fiyat: number; tarih: string }> {
  const m = new Map<string, { fiyat: number; tarih: string }>();
  for (const f of faturalar) {
    if (!f.__form) continue;
    let items: { urun?: string; birimFiyat?: string; stokRowId?: string }[] = [];
    try {
      items = (JSON.parse(f.__form) as { items?: typeof items }).items ?? [];
    } catch {
      continue;
    }
    const tarih = (f.__tarih ?? "").slice(0, 10);
    const kur = f.__doviz && f.__doviz !== "TRY" && f.__doviz !== "TL" ? n(f.__kur) || 1 : 1;
    for (const it of items) {
      const fiyat = sayiCoz(it.birimFiyat) * kur;
      if (!(fiyat > 0)) continue;
      for (const anahtar of [it.stokRowId, it.urun ? kucuk(it.urun) : undefined]) {
        if (!anahtar) continue;
        const eski = m.get(anahtar);
        if (!eski || tarih >= eski.tarih) m.set(anahtar, { fiyat, tarih });
      }
    }
  }
  return m;
}

export function baglamOlustur(
  stokSatirlari: Record<string, string>[],
  merkezSatirlari: Record<string, string>[],
  receteSatirlari: Record<string, string>[],
  alisFaturalari: Record<string, string>[],
): FiyatBaglami {
  return {
    kartlar: stokSatirlari.map((r) => ({ r, k: karttanOku(r) })),
    merkezler: merkezSatirlari.map(merkezOku),
    receteler: receteSatirlari.map(receteOku),
    sonAlis: sonAlisFiyatlari(alisFaturalari),
  };
}

export function kartBul(b: FiyatBaglami, stokRowId?: string, ad?: string) {
  return (
    (stokRowId ? b.kartlar.find((x) => x.r.__rowId === stokRowId) : undefined) ??
    (ad ? b.kartlar.find((x) => kucuk(x.k.ad) === kucuk(ad)) : undefined)
  );
}

/** Bir mamulün aktif reçetesi (aynı mamule birden çok aktif varsa ilki). */
export function aktifRecete(b: FiyatBaglami, mamulRowId?: string, mamulAd?: string, haric?: string) {
  return b.receteler.find(
    (r) =>
      r.durum === "Aktif" &&
      r.rowId !== haric &&
      ((mamulRowId && r.mamulRowId === mamulRowId) || (!!mamulAd && kucuk(r.mamulAd) === kucuk(mamulAd))),
  );
}

/* ------------------------------------------------------------------ */
/* Maliyet hesabı                                                      */
/* ------------------------------------------------------------------ */

export function maliyetHesapla(
  rc: Recete,
  b: FiyatBaglami,
  senaryo: Senaryo = SENARYO_YOK,
  _yigin: string[] = [],
): MaliyetSonucu {
  const parti = n(rc.partiMiktari) > 0 ? n(rc.partiMiktari) : 1;
  const yigin = [..._yigin, rc.rowId ?? `#${rc.mamulAd}`];
  const eksikFiyat: string[] = [];

  const malzemeler: MalzemeSonucu[] = rc.malzemeler.map((s) => {
    const kart = kartBul(b, s.stokRowId, s.ad);
    let birimFiyat = 0;
    let fiyatKaynak: MalzemeSonucu["fiyatKaynak"] = "yok";
    if (s.elleFiyat != null && s.elleFiyat >= 0) {
      birimFiyat = s.elleFiyat;
      fiyatKaynak = "elle";
    } else {
      const alt = aktifRecete(b, kart?.r.__rowId ?? s.stokRowId, kart?.k.ad ?? s.ad, rc.rowId);
      if (alt && !yigin.includes(alt.rowId ?? `#${alt.mamulAd}`)) {
        birimFiyat = maliyetHesapla(alt, b, SENARYO_YOK, yigin).birim;
        fiyatKaynak = "recete";
      } else {
        const son = rc.fiyatKaynagi === "sonAlis" ? (s.stokRowId && b.sonAlis.get(s.stokRowId)) || b.sonAlis.get(kucuk(s.ad)) : undefined;
        if (son) {
          birimFiyat = son.fiyat;
          fiyatKaynak = "sonAlis";
        } else if (kart) {
          birimFiyat = karHesapla(kart.k).toplamMaliyet;
          fiyatKaynak = birimFiyat > 0 ? "kart" : "yok";
        }
      }
    }
    if (!(birimFiyat > 0) && s.ad.trim()) eksikFiyat.push(s.ad.trim());
    const miktar = n(s.miktar);
    const fireOran = Math.max(0, n(s.fire)) / 100;
    return {
      satir: s,
      birimFiyat,
      fiyatKaynak,
      netTutar: miktar * birimFiyat,
      fireTutar: miktar * fireOran * birimFiyat,
      brutMiktar: miktar * (1 + fireOran),
      stokTakibi: !!kart && kart.k.tur === "Ürün" && kart.k.stokTakibi,
      stokMiktari: kart?.k.stokMiktari ?? 0,
    };
  });

  const operasyonlar: OperasyonSonucu[] = rc.operasyonlar.map((o) => {
    const merkez = b.merkezler.find((m) => m.rowId === o.isMerkeziId);
    const sureSaat = (Math.max(0, n(o.hazirlikDk)) + Math.max(0, n(o.birimDk)) * parti) / 60;
    const kisi = Math.max(0, n(o.kisi));
    return {
      satir: o,
      merkez,
      sureSaat,
      iscilik: sureSaat * kisi * (merkez?.iscilikSaat ?? 0),
      makine: sureSaat * (merkez?.makineSaat ?? 0),
    };
  });

  const k = (v: number) => 1 + v / 100;
  const malzemeNet = malzemeler.reduce((t, m) => t + m.netTutar, 0) * k(senaryo.malzeme);
  const fire = malzemeler.reduce((t, m) => t + m.fireTutar, 0) * k(senaryo.malzeme);
  const malzeme = malzemeNet + fire;
  const iscilik = operasyonlar.reduce((t, o) => t + o.iscilik, 0) * k(senaryo.iscilik);
  const makine = operasyonlar.reduce((t, o) => t + o.makine, 0) * k(senaryo.makine);
  const ek = rc.ekGiderler.reduce((t, e) => t + (e.tip === "birim" ? n(e.tutar) * parti : n(e.tutar)), 0) * k(senaryo.ek);
  const iscilikSaat = operasyonlar.reduce((t, o) => t + o.sureSaat * Math.max(0, n(o.satir.kisi)), 0);
  const makineSaat = operasyonlar.filter((o) => (o.merkez?.makineSaat ?? 0) > 0).reduce((t, o) => t + o.sureSaat, 0);
  const direkt = malzeme + iscilik + makine;
  const gugHam = gugHesapla(rc.gugYontemi, rc.gugOran, { direkt, iscilikSaat, makineSaat, miktar: parti });
  const gug = gugHam * k(senaryo.gug);
  const toplam = direkt + ek + gug;
  const birim = toplam / parti;
  const marj = Math.min(95, Math.max(0, n(rc.hedefMarj)));
  const mamul = kartBul(b, rc.mamulRowId, rc.mamulAd);
  const mevcutSatis = mamul?.k.satisFiyati ?? 0;
  return {
    parti,
    malzemeler,
    operasyonlar,
    malzemeNet,
    fire,
    malzeme,
    iscilik,
    makine,
    ek,
    direkt,
    gug,
    toplam,
    birim,
    iscilikSaat,
    makineSaat,
    hedefSatis: birim > 0 ? birim / (1 - marj / 100) : 0,
    mevcutSatis,
    mevcutMarj: mevcutSatis > 0 ? ((mevcutSatis - birim) / mevcutSatis) * 100 : null,
    eksikFiyat,
  };
}

/* ------------------------------------------------------------------ */
/* İş emirleri                                                         */
/* ------------------------------------------------------------------ */

export const EMIR_DURUMLARI = ["Planlandı", "Üretimde", "Tamamlandı", "İptal"] as const;
export type EmirDurumu = (typeof EMIR_DURUMLARI)[number];

export interface TuketimSatiri {
  stokRowId?: string;
  ad: string;
  birim: string;
  /** Planlanan (fire dahil brüt) miktar */
  plan: number;
  /** Gerçekleşen tüketim */
  gercek: number;
  birimFiyat: number;
}

export interface SureSatiri {
  ad: string;
  isMerkeziId: string;
  planSaat: number;
  gercekSaat: number;
  kisi: number;
}

export interface MaliyetOzeti {
  malzeme: number;
  iscilik: number;
  makine: number;
  ek: number;
  gug: number;
  toplam: number;
}

export interface IsEmri {
  rowId?: string;
  no: string;
  receteId: string;
  mamulRowId?: string;
  mamulAd: string;
  birim: string;
  planMiktar: number;
  uretilen: number;
  /** Hurdaya ayrılan / ikinci kalite mamul */
  hurda: number;
  durum: EmirDurumu;
  baslangic: string;
  bitis: string;
  ilgili: string;
  lot: string;
  notlar: string;
  tuketim: TuketimSatiri[];
  sureler: SureSatiri[];
  ekGerceklesen: number;
  /** Bu emre bağlı gider kayıtları (Gider > İş Emri No) gerçekleşen maliyete eklensin mi */
  bagliGiderEkle: boolean;
  plan: MaliyetOzeti;
  /** Reçetenin dağıtım bilgisi — gerçekleşen GÜG'ü aynı anahtarla hesaplamak için */
  gugYontemi: GugYontemi;
  gugOran: number;
}

export function emirOku(r: Record<string, string>): IsEmri {
  let v: Partial<IsEmri> = {};
  try {
    v = r.__veri ? (JSON.parse(r.__veri) as Partial<IsEmri>) : {};
  } catch {
    v = {};
  }
  const durum = (EMIR_DURUMLARI as readonly string[]).includes(r.Durum) ? (r.Durum as EmirDurumu) : "Planlandı";
  return {
    no: r["Emir No"] ?? "",
    receteId: "",
    mamulAd: r.Mamul ?? "",
    birim: "Adet",
    planMiktar: 0,
    uretilen: 0,
    hurda: 0,
    baslangic: "",
    bitis: "",
    ilgili: "",
    lot: "",
    notlar: "",
    tuketim: [],
    sureler: [],
    ekGerceklesen: 0,
    bagliGiderEkle: true,
    plan: { malzeme: 0, iscilik: 0, makine: 0, ek: 0, gug: 0, toplam: 0 },
    gugYontemi: "yok",
    gugOran: 0,
    ...v,
    durum,
    rowId: r.__rowId,
  };
}

export function emirYaz(e: IsEmri, gercek: MaliyetOzeti | null): Record<string, string> {
  const { rowId: _rowId, ...veri } = e;
  void _rowId;
  const trT = (iso: string) => (iso ? new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("tr-TR") : "—");
  return {
    "Emir No": e.no,
    Mamul: e.mamulAd,
    Miktar: `${sayiBicim(e.planMiktar)} ${e.birim}`,
    "Üretilen": e.durum === "Tamamlandı" ? `${sayiBicim(e.uretilen)} ${e.birim}` : "—",
    "Başlangıç": trT(e.baslangic),
    "Bitiş": trT(e.bitis),
    "Planlanan Maliyet": tl(e.plan.toplam),
    "Gerçekleşen Maliyet": gercek ? tl(gercek.toplam) : "—",
    Durum: e.durum,
    "İlgili": e.ilgili.trim() || "—",
    __tarih: (e.bitis || e.baslangic).slice(0, 10),
    __veri: JSON.stringify(veri),
  };
}

export function sonrakiEmirNo(satirlar: Record<string, string>[], yil = new Date().getFullYear()): string {
  const onek = `UE${yil}`;
  const enBuyuk = satirlar.reduce((m, r) => {
    const x = new RegExp(`^${onek}(\\d+)$`).exec(r["Emir No"] ?? "");
    return Math.max(m, x ? Number(x[1]) : 0);
  }, 0);
  return `${onek}${String(enBuyuk + 1).padStart(4, "0")}`;
}

/** Reçete maliyetini emir miktarına ölçekler; tüketim ve süre planını üretir. */
export function emirPlaniOlustur(rc: Recete, s: MaliyetSonucu, miktar: number) {
  const kat = miktar / s.parti;
  const tuketim: TuketimSatiri[] = s.malzemeler
    .filter((m) => m.satir.ad.trim())
    .map((m) => ({
      stokRowId: m.satir.stokRowId,
      ad: m.satir.ad,
      birim: m.satir.birim,
      plan: yuvarla(m.brutMiktar * kat),
      gercek: yuvarla(m.brutMiktar * kat),
      birimFiyat: yuvarla(m.birimFiyat, 4),
    }));
  const sureler: SureSatiri[] = s.operasyonlar.map((o) => {
    const saat = (Math.max(0, n(o.satir.hazirlikDk)) + Math.max(0, n(o.satir.birimDk)) * miktar) / 60;
    return { ad: o.satir.ad, isMerkeziId: o.satir.isMerkeziId, planSaat: yuvarla(saat), gercekSaat: yuvarla(saat), kisi: n(o.satir.kisi) };
  });
  // Hazırlık süresi parti başına olduğundan ölçeklemeyi yeniden hesapla (doğrusal değil)
  const iscilik = sureler.reduce((t, x) => t + x.planSaat * x.kisi * (s.operasyonlar.find((o) => o.satir.ad === x.ad && o.satir.isMerkeziId === x.isMerkeziId)?.merkez?.iscilikSaat ?? 0), 0);
  const makine = sureler.reduce((t, x) => t + x.planSaat * (s.operasyonlar.find((o) => o.satir.ad === x.ad && o.satir.isMerkeziId === x.isMerkeziId)?.merkez?.makineSaat ?? 0), 0);
  const malzeme = s.malzeme * kat;
  const ekParti = rc.ekGiderler.filter((e) => e.tip === "parti").reduce((t, e) => t + n(e.tutar), 0);
  const ekBirim = rc.ekGiderler.filter((e) => e.tip === "birim").reduce((t, e) => t + n(e.tutar), 0);
  const ek = ekBirim * miktar + ekParti * Math.max(1, Math.ceil(kat));
  const gug = gugHesapla(rc.gugYontemi, rc.gugOran, {
    direkt: malzeme + iscilik + makine,
    iscilikSaat: sureler.reduce((t, x) => t + x.planSaat * x.kisi, 0),
    makineSaat: sureler.filter((x) => (s.operasyonlar.find((o) => o.satir.isMerkeziId === x.isMerkeziId)?.merkez?.makineSaat ?? 0) > 0).reduce((t, x) => t + x.planSaat, 0),
    miktar,
  });
  const plan: MaliyetOzeti = { malzeme, iscilik, makine, ek, gug, toplam: malzeme + iscilik + makine + ek + gug };
  // Reçetedeki ek giderler (ambalaj, fason…) gerçekleşene varsayılan olarak taşınır
  return { tuketim, sureler, plan, ekGerceklesen: yuvarla(ek, 2) };
}

export function gugHesapla(
  yontem: GugYontemi,
  oran: number,
  x: { direkt: number; iscilikSaat: number; makineSaat: number; miktar: number },
) {
  const o = Math.max(0, n(oran));
  if (yontem === "yuzde") return (x.direkt * o) / 100;
  if (yontem === "iscilikSaat") return x.iscilikSaat * o;
  if (yontem === "makineSaat") return x.makineSaat * o;
  if (yontem === "birim") return x.miktar * o;
  return 0;
}

/** Emrin gerçekleşen maliyeti (tamamlanınca girilen tüketim ve sürelerden). */
export function gerceklesenMaliyet(e: IsEmri, merkezler: IsMerkezi[], bagliGider: number): MaliyetOzeti {
  const malzeme = e.tuketim.reduce((t, x) => t + n(x.gercek) * n(x.birimFiyat), 0);
  const merkez = (id: string) => merkezler.find((m) => m.rowId === id);
  const iscilik = e.sureler.reduce((t, x) => t + n(x.gercekSaat) * n(x.kisi) * (merkez(x.isMerkeziId)?.iscilikSaat ?? 0), 0);
  const makine = e.sureler.reduce((t, x) => t + n(x.gercekSaat) * (merkez(x.isMerkeziId)?.makineSaat ?? 0), 0);
  const ek = n(e.ekGerceklesen) + (e.bagliGiderEkle ? bagliGider : 0);
  const gug = gugHesapla(e.gugYontemi, e.gugOran, {
    direkt: malzeme + iscilik + makine,
    iscilikSaat: e.sureler.reduce((t, x) => t + n(x.gercekSaat) * n(x.kisi), 0),
    makineSaat: e.sureler.filter((x) => (merkez(x.isMerkeziId)?.makineSaat ?? 0) > 0).reduce((t, x) => t + n(x.gercekSaat), 0),
    miktar: n(e.uretilen),
  });
  return { malzeme, iscilik, makine, ek, gug, toplam: malzeme + iscilik + makine + ek + gug };
}

/** Planı gerçekleşen üretim miktarına ölçekler (standart maliyet × fiili miktar). */
export function planiOlcekle(e: IsEmri): MaliyetOzeti {
  const kat = e.planMiktar > 0 ? n(e.uretilen) / e.planMiktar : 0;
  const p = e.plan;
  return {
    malzeme: p.malzeme * kat,
    iscilik: p.iscilik * kat,
    makine: p.makine * kat,
    ek: p.ek * kat,
    gug: p.gug * kat,
    toplam: p.toplam * kat,
  };
}

/** Gider listesinde "İş Emri No" alanı bu emre bağlanmış kayıtların toplamı. */
export function bagliGiderToplami(giderler: Record<string, string>[], emirNo: string): number {
  if (!emirNo) return 0;
  return giderler
    .filter((g) => (g.__isEmriNo ?? "").trim().toLocaleUpperCase("tr-TR") === emirNo.toLocaleUpperCase("tr-TR"))
    .reduce((t, g) => t + sayiCoz(g.Tutar) - sayiCoz(g["KDV Tutarı"]), 0);
}
