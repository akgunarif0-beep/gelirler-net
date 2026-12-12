"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { mukellefler } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { OFIS_ENTEGRASYONLARI } from "@/lib/ofis-entegrasyonlari";

/**
 * SMMM paneli için "Toplu İletişim Merkezi" durumu (bkz. Ayarlar dışı yeni
 * kategori: İletişim Merkezi > Toplu Gönderim / Gönderim Geçmişi /
 * Zamanlanmış Gönderimler / Mesaj Şablonları).
 *
 * e-mükellef.com.tr/ozellikler incelemesinde tespit edilen ve gelirler.net'in
 * SMMM panelinde hiç bulunmayan bir kategori: mükelleflere e-posta/SMS/
 * WhatsApp üzerinden TOPLU evrak/duyuru gönderimi, her alıcı için görülme
 * (okunma) durumu takibi (cihaz/IP/zaman) ve ileri tarihli (zamanlanmış)
 * gönderim.
 *
 * Bu dosyadaki hiçbir fonksiyon GERÇEK bir e-posta/SMS/WhatsApp göndermez —
 * `topluGonder` yalnızca ağ gecikmesini simüle edip her alıcı için
 * deterministik olmayan (Math.random tabanlı) ama gerçekçi bir teslim/görülme
 * durumu üretir. Gerçek bir e-posta/SMS/WhatsApp sağlayıcı hesabınız
 * olduğunda bu katman gerçek bir sunucu tarafı entegrasyonla değiştirilebilir.
 */

export type IletisimKanali = "E-posta" | "SMS" | "WhatsApp";

export interface MesajSablonu {
  id: string;
  ad: string;
  kanal: IletisimKanali;
  /** Yalnızca E-posta şablonlarında kullanılır. */
  konu?: string;
  icerik: string;
}

const DEFAULT_SABLONLAR: MesajSablonu[] = [
  {
    id: "sablon-1",
    ad: "Vergi Levhası Bildirimi",
    kanal: "E-posta",
    konu: "2026 Yılı Vergi Levhanız Hazır",
    icerik:
      "Sayın Mükellefimiz, 2026 yılına ait vergi levhanız onaylanmış ve hesabınıza yüklenmiştir. Mükellef Portalı'ndan indirebilirsiniz.",
  },
  {
    id: "sablon-2",
    ad: "Borç Hatırlatma",
    kanal: "SMS",
    icerik:
      "Sayın mükellefimiz, yaklaşan vergi/SGK ödeme tarihiniz bulunmaktadır. Detaylar için lütfen ofisimizle iletişime geçin.",
  },
  {
    id: "sablon-3",
    ad: "Genel Duyuru",
    kanal: "WhatsApp",
    icerik: "Merhaba, önemli bir duyurumuz var. Detaylar için mesajlarınızı kontrol edebilir misiniz?",
  },
];

export interface AliciDurumu {
  mukellefAdi: string;
  kanal: IletisimKanali;
  durum: "İletildi" | "Görüldü" | "Başarısız";
  gorulmeZamani?: string;
  cihaz?: string;
  ip?: string;
}

export interface GonderimKaydi {
  id: string;
  kanallar: IletisimKanali[];
  konu: string;
  mesajOzeti: string;
  aliciSayisi: number;
  aliciDurumlari: AliciDurumu[];
  gonderimZamani: string;
}

export interface ZamanlanmisGonderim {
  id: string;
  kanallar: IletisimKanali[];
  konu: string;
  mesaj: string;
  aliciAdlari: string[];
  /** "gg.aa.yyyy ss:dd" biçiminde, görüntülemeye hazır. */
  planlananZaman: string;
  durum: "Bekliyor" | "Gönderildi" | "İptal Edildi";
}

interface ToastMsg {
  id: number;
  message: string;
  tone: "success" | "info" | "destructive";
}

/** Ayarlar > Genel sekmesi — ofis adı ve iletişim e-postası. Daha önce bu
 * form yalnızca uncontrolled `defaultValue` kullanıyor ve Kaydet butonunun
 * hiçbir onClick'i yoktu; artık bu store üzerinden kalıcı hale getirilir. */
export interface OfisAyarlari {
  ofisAdi: string;
  iletisimEpostasi: string;
}

const DEFAULT_OFIS_AYARLARI: OfisAyarlari = {
  ofisAdi: "Örnek Mali Müşavirlik",
  iletisimEpostasi: "arif@gelirler.net",
};

/** Ayarlar > Bildirim Tercihleri sekmesi — her satır daha önce controlled
 * olmayan bir checkbox'tı (state yoktu, kaydet butonu da yoktu). */
export const BILDIRIM_TERCIHLERI_ETIKETLERI = [
  "Beyanname son tarih hatırlatmaları",
  "Yeni mükellef mesajı",
  "SGK tebligat bildirimi",
  "Haftalık özet e-postası",
] as const;

function buildDefaultBildirimTercihleri(): Record<string, boolean> {
  return Object.fromEntries(BILDIRIM_TERCIHLERI_ETIKETLERI.map((label) => [label, true]));
}

/** Ayarlar > Mükellef Grupları sekmesi — mükellefleri etiketlemek için
 * serbest metin grup listesi (ör. "VIP Müşteriler", "Kurumlar Vergisi").
 * Mükellef Portal'daki eşdeğerinin basitleştirilmiş hali: burada gruplar
 * yalnızca adlandırılır, mükellef ataması bu sürümde yoktur. */
const DEFAULT_MUKELLEF_GRUPLARI = ["VIP Müşteriler", "Kurumlar Vergisi Mükellefleri", "Yeni Kayıtlar"];

/**
 * Ayarlar > Entegrasyon Ayarları ekranındaki ofis-düzeyi kurum bağlantıları
 * (SGK e-Bildirge, GİB e-Beyanname, e-Fatura Entegratörü, e-Tebligat,
 * e-Defter). Bkz. src/lib/ofis-entegrasyonlari.ts — gerçek bir kuruma
 * bağlanılmaz, yalnızca form alanları ve "bağlı" durumu simüle edilir.
 */
export interface OfisEntegrasyonBaglantisi {
  bagli: boolean;
  alanlar: Record<string, string>;
  /** "gg.aa.yyyy ss:dd" biçiminde, bağlantının (demo) kurulduğu an. */
  baglantiTarihi?: string;
}

function buildDefaultOfisEntegrasyonlari(): Record<string, OfisEntegrasyonBaglantisi> {
  const kayit: Record<string, OfisEntegrasyonBaglantisi> = {};
  for (const tanim of OFIS_ENTEGRASYONLARI) {
    kayit[tanim.key] = { bagli: false, alanlar: {} };
  }
  return kayit;
}

const CIHAZLAR = ["iPhone 15 · Safari", "Samsung Galaxy S24 · Chrome", "Windows · Chrome", "Mac · Safari", "iPad · Safari"];

function sahteIp(seed: number) {
  return `${85 + (seed % 40)}.${100 + ((seed * 7) % 120)}.${1 + ((seed * 13) % 250)}.${1 + ((seed * 29) % 250)}`;
}

function formatTarihSaat(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Mükelleflerim listesindeki bir kaydın DÜZENLENEBİLİR hali — mock-data.ts'deki
 * `mukellefler` temel alanlarına (name/vkn/type/status/nextDue), "Mükellefi
 * Düzenle" formunda görüntülenen genişletilmiş alanlar (vergi dairesi,
 * adres, MERSİS/ticaret sicil no, iletişim bilgileri) eklenir. `id` kaydın
 * ilk oluşturulduğu andaki dizindeki sabit kimliğidir — VKN alanı GİB
 * sorgusuyla değişse bile kaydın kendisini bulmak için kullanılır.
 */
export interface Mukellef {
  id: string;
  name: string;
  vkn: string;
  type: string;
  status: string;
  nextDue: string;
  vergiDairesi: string;
  il: string;
  ilce: string;
  adres: string;
  ePosta: string;
  telefon: string;
  mersisNo: string;
  ticaretSicilNo: string;

  // --- Mükellef Portal karşılaştırmasıyla eklenen genişletilmiş alanlar ---
  // GİB / SGK bağlı kurum bilgileri (bkz. Mükellef Detay sayfası). Gerçek bir
  // ağ çağrısı yapılmaz — "Bilgileri Doğrula" yalnızca bu alanların dolu
  // olduğunu kontrol edip `gibDogrulandi`/`sgkDogrulandi` damgasını set eder.
  gibKullaniciAdi: string;
  gibParola: string;
  gibSifre: string;
  gibDogrulandi: string;
  sgkIsyeriKodu: string;
  sgkKullaniciKodu: string;
  sgkIsyeriSifresi: string;
  sgkDogrulandi: string;
  // Bağ-Kur (Aylık Ödeme Listesi'nde ayrı bir kalem olarak toplama dahil edilir)
  bagkurNo: string;
  bagkurPrim: string;
  // Hizmet sözleşmesi takibi
  sozlesmeNo: string;
  sozlesmeTarihi: string;
  sozlesmeDurumu: "Aktif" | "Pasif";
}

const SOZLESME_NO_PREFIX = "2026";

function buildDefaultMukellefListesi(): Mukellef[] {
  return mukellefler.map((m, i) => ({
    ...m,
    id: `mukellef-${i}`,
    vergiDairesi: "",
    il: "",
    ilce: "",
    adres: "",
    ePosta: "",
    telefon: "",
    mersisNo: "",
    ticaretSicilNo: "",
    gibKullaniciAdi: "",
    gibParola: "",
    gibSifre: "",
    gibDogrulandi: "",
    sgkIsyeriKodu: "",
    sgkKullaniciKodu: "",
    sgkIsyeriSifresi: "",
    sgkDogrulandi: "",
    bagkurNo: "",
    bagkurPrim: "",
    sozlesmeNo: `${SOZLESME_NO_PREFIX}/${670 + i}`,
    sozlesmeTarihi: "02.01.2026",
    sozlesmeDurumu: "Aktif" as const,
  }));
}

interface SmmmStoreValue {
  destekCevaplananSayisi: number;
  /** Mükelleflerim tablosunda gösterilen ve düzenlenebilen liste; İletişim
   * Merkezi'nde alıcı seçimi için de aynı liste kullanılır. */
  mukellefListesi: Mukellef[];
  updateMukellef: (id: string, patch: Partial<Omit<Mukellef, "id">>) => void;

  gonderimSablonlari: MesajSablonu[];
  addSablon: (sablon: Omit<MesajSablonu, "id">) => void;
  deleteSablon: (id: string) => void;

  gonderimGecmisi: GonderimKaydi[];
  zamanlanmisGonderimler: ZamanlanmisGonderim[];

  topluGonder: (payload: {
    kanallar: IletisimKanali[];
    konu: string;
    mesaj: string;
    aliciAdlari: string[];
  }) => void;
  zamanlaGonder: (payload: {
    kanallar: IletisimKanali[];
    konu: string;
    mesaj: string;
    aliciAdlari: string[];
    planlananZamanRaw: string;
  }) => void;
  zamanlanmisIptalEt: (id: string) => void;

  ofisEntegrasyonlari: Record<string, OfisEntegrasyonBaglantisi>;
  setOfisEntegrasyonu: (key: string, patch: Partial<OfisEntegrasyonBaglantisi>) => void;

  ofisAyarlari: OfisAyarlari;
  setOfisAyarlari: (patch: Partial<OfisAyarlari>) => void;

  bildirimTercihleri: Record<string, boolean>;
  setBildirimTercihi: (etiket: string, deger: boolean) => void;

  mukellefGruplari: string[];
  addMukellefGrubu: (ad: string) => void;
  removeMukellefGrubu: (ad: string) => void;

  pushToast: (message: string, tone?: ToastMsg["tone"]) => void;
}

const SmmmStoreContext = createContext<SmmmStoreValue | null>(null);

export function useSmmmStore() {
  return useContext(SmmmStoreContext);
}

export function SmmmStoreProvider({
  children,
  destekCevaplananSayisi = 0,
}: {
  children: React.ReactNode;
  /** Destek ekibinin yanıtladığı, müşterinin okuması beklenen talep sayısı
   * (bkz. src/app/smmm/layout.tsx) — menüdeki "Destek" rozeti için. */
  destekCevaplananSayisi?: number;
}) {
  const [mukellefListesi, setMukellefListesi] = useState<Mukellef[]>(buildDefaultMukellefListesi);
  const [gonderimSablonlari, setGonderimSablonlari] = useState<MesajSablonu[]>(DEFAULT_SABLONLAR);
  const [gonderimGecmisi, setGonderimGecmisi] = useState<GonderimKaydi[]>([]);
  const [zamanlanmisGonderimler, setZamanlanmisGonderimler] = useState<ZamanlanmisGonderim[]>([]);
  const [ofisEntegrasyonlari, setOfisEntegrasyonlariState] = useState<Record<string, OfisEntegrasyonBaglantisi>>(
    buildDefaultOfisEntegrasyonlari,
  );
  const [ofisAyarlari, setOfisAyarlariState] = useState<OfisAyarlari>(DEFAULT_OFIS_AYARLARI);
  const [bildirimTercihleri, setBildirimTercihleriState] = useState<Record<string, boolean>>(
    buildDefaultBildirimTercihleri,
  );
  const [mukellefGruplari, setMukellefGruplari] = useState<string[]>(DEFAULT_MUKELLEF_GRUPLARI);

  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastId = useRef(0);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    const timer = timers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const pushToast = useCallback<SmmmStoreValue["pushToast"]>((message, tone = "success") => {
    const id = ++toastId.current;
    setToasts((prev) => [...prev, { id, message, tone }]);
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
      timers.current.delete(id);
    }, 3800);
    timers.current.set(id, timer);
  }, []);

  const updateMukellef = useCallback<SmmmStoreValue["updateMukellef"]>((id, patch) => {
    setMukellefListesi((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }, []);

  const addSablon = useCallback<SmmmStoreValue["addSablon"]>((sablon) => {
    setGonderimSablonlari((prev) => [{ ...sablon, id: `sablon-${Date.now()}` }, ...prev]);
    pushToast("Mesaj şablonu kaydedildi.", "success");
  }, [pushToast]);

  const deleteSablon = useCallback<SmmmStoreValue["deleteSablon"]>((id) => {
    setGonderimSablonlari((prev) => prev.filter((s) => s.id !== id));
    pushToast("Şablon silindi.", "info");
  }, [pushToast]);

  const topluGonder = useCallback<SmmmStoreValue["topluGonder"]>(
    (payload) => {
      const aliciDurumlari: AliciDurumu[] = payload.aliciAdlari.flatMap((mukellefAdi, i) =>
        payload.kanallar.map((kanal, k) => {
          const seed = i * 31 + k * 7 + payload.aliciAdlari.length;
          const zar = Math.random();
          const durum: AliciDurumu["durum"] = zar < 0.06 ? "Başarısız" : zar < 0.68 ? "Görüldü" : "İletildi";
          return {
            mukellefAdi,
            kanal,
            durum,
            gorulmeZamani: durum === "Görüldü" ? formatTarihSaat(new Date(Date.now() - seed * 60000)) : undefined,
            cihaz: durum === "Görüldü" ? CIHAZLAR[seed % CIHAZLAR.length] : undefined,
            ip: durum === "Görüldü" ? sahteIp(seed) : undefined,
          };
        }),
      );
      const kayit: GonderimKaydi = {
        id: `gonderim-${Date.now()}`,
        kanallar: payload.kanallar,
        konu: payload.konu,
        mesajOzeti: payload.mesaj.length > 140 ? `${payload.mesaj.slice(0, 140)}…` : payload.mesaj,
        aliciSayisi: payload.aliciAdlari.length,
        aliciDurumlari,
        gonderimZamani: formatTarihSaat(new Date()),
      };
      setGonderimGecmisi((prev) => [kayit, ...prev]);
      pushToast(
        `${payload.aliciAdlari.length} mükellefe ${payload.kanallar.join(" + ")} üzerinden gönderim (demo) tamamlandı — gerçek bir mesaj iletilmedi.`,
        "success",
      );
    },
    [pushToast],
  );

  const zamanlaGonder = useCallback<SmmmStoreValue["zamanlaGonder"]>(
    (payload) => {
      const zaman = new Date(payload.planlananZamanRaw);
      const kayit: ZamanlanmisGonderim = {
        id: `zaman-${Date.now()}`,
        kanallar: payload.kanallar,
        konu: payload.konu,
        mesaj: payload.mesaj,
        aliciAdlari: payload.aliciAdlari,
        planlananZaman: Number.isNaN(zaman.getTime()) ? payload.planlananZamanRaw : formatTarihSaat(zaman),
        durum: "Bekliyor",
      };
      setZamanlanmisGonderimler((prev) => [kayit, ...prev]);
      pushToast("Gönderim planlandı (demo) — belirtilen zamanda otomatik gönderilecek gibi gösterilecektir.", "success");
    },
    [pushToast],
  );

  const zamanlanmisIptalEt = useCallback<SmmmStoreValue["zamanlanmisIptalEt"]>(
    (id) => {
      setZamanlanmisGonderimler((prev) => prev.map((z) => (z.id === id ? { ...z, durum: "İptal Edildi" } : z)));
      pushToast("Zamanlanmış gönderim iptal edildi.", "info");
    },
    [pushToast],
  );

  const setOfisEntegrasyonu = useCallback<SmmmStoreValue["setOfisEntegrasyonu"]>((key, patch) => {
    setOfisEntegrasyonlariState((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? { bagli: false, alanlar: {} }), ...patch },
    }));
  }, []);

  const setOfisAyarlari = useCallback<SmmmStoreValue["setOfisAyarlari"]>((patch) => {
    setOfisAyarlariState((prev) => ({ ...prev, ...patch }));
  }, []);

  const setBildirimTercihi = useCallback<SmmmStoreValue["setBildirimTercihi"]>((etiket, deger) => {
    setBildirimTercihleriState((prev) => ({ ...prev, [etiket]: deger }));
  }, []);

  const addMukellefGrubu = useCallback<SmmmStoreValue["addMukellefGrubu"]>(
    (ad) => {
      const temiz = ad.trim();
      if (!temiz) return;
      setMukellefGruplari((prev) => (prev.includes(temiz) ? prev : [...prev, temiz]));
      pushToast(`"${temiz}" grubu eklendi.`, "success");
    },
    [pushToast],
  );

  const removeMukellefGrubu = useCallback<SmmmStoreValue["removeMukellefGrubu"]>(
    (ad) => {
      setMukellefGruplari((prev) => prev.filter((g) => g !== ad));
      pushToast(`"${ad}" grubu silindi.`, "info");
    },
    [pushToast],
  );

  const value: SmmmStoreValue = {
    destekCevaplananSayisi,
    mukellefListesi,
    updateMukellef,
    gonderimSablonlari,
    addSablon,
    deleteSablon,
    gonderimGecmisi,
    zamanlanmisGonderimler,
    topluGonder,
    zamanlaGonder,
    zamanlanmisIptalEt,
    ofisEntegrasyonlari,
    setOfisEntegrasyonu,
    ofisAyarlari,
    setOfisAyarlari,
    bildirimTercihleri,
    setBildirimTercihi,
    mukellefGruplari,
    addMukellefGrubu,
    removeMukellefGrubu,
    pushToast,
  };

  return (
    <SmmmStoreContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </SmmmStoreContext.Provider>
  );
}

const TOAST_TONE_ICON: Record<ToastMsg["tone"], React.ElementType> = {
  success: CheckCircle2,
  info: Info,
  destructive: XCircle,
};

const TOAST_TONE_CLASSES: Record<ToastMsg["tone"], string> = {
  success: "border-l-success text-success-text",
  info: "border-l-primary text-primary",
  destructive: "border-l-destructive text-destructive-text",
};

function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: ToastMsg[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
      {toasts.map((t) => {
        const Icon = TOAST_TONE_ICON[t.tone];
        return (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex w-[320px] items-start gap-2.5 rounded-xl border-l-4 bg-card px-3.5 py-3 text-sm font-medium shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]",
              TOAST_TONE_CLASSES[t.tone],
            )}
          >
            <Icon size={17} className="mt-0.5 shrink-0" />
            <span className="flex-1 text-foreground">{t.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="shrink-0 text-muted-text hover:text-foreground"
              aria-label="Kapat"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
