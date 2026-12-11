"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Market ürünleri için "Teklif Al" talepleri — Mükellef panelinin Market
 * sayfasında gönderilir, Kurucu panelinin Market Yönetimi > Teklifler
 * sekmesinde karşılanır, Kurucu'nun fiyat + açıklama ile cevaplamasının
 * ardından tekrar Mükellef'in Market sayfasına ve bildirim ziline düşer.
 *
 * market-catalog.ts ile aynı mimari: bu demoda gerçek bir çok-kiracılı
 * backend olmadığından, "iki panel arasında paylaşılan veri" bu tarayıcının
 * localStorage'ına yazılan tek bir liste olarak uygulanır (artı aynı sekme
 * içi anlık güncelleme için bellek-içi dinleyiciler, artı sekmeler arası
 * senkron için bir `storage` dinleyicisi). Gerçek bir backend'de bu liste
 * sunucuda tutulur ve her iki panel de ona HTTP ile erişirdi — buradaki tek
 * paylaşılan nesne şekli aynıdır.
 */

export type TeklifDurumu = "Beklemede" | "Yanıtlandı" | "Kabul Edildi" | "Reddedildi" | "Ödendi";

export type TeklifSuresi = "1 Yıl" | "3 Yıl";

export interface MarketTeklifTalebi {
  id: string;
  urunId: string;
  urunAdi: string;
  urunAciklama: string;
  sure: TeklifSuresi;
  personelSayisi: number;
  not?: string;
  // Firma ticari bilgileri (talep anında Ayarlar > Firma Bilgileri'nden anlık kopyalanır)
  firmaUnvani: string;
  vergiNo: string;
  vergiDairesi: string;
  // İletişim bilgileri
  yetkiliAdSoyad: string;
  telefon: string;
  eposta: string;
  durum: TeklifDurumu;
  olusturmaTarihi: string;
  // Kurucu'nun cevabı
  teklifFiyati?: number;
  aciklama?: string;
  yanitTarihi?: string;
  // Ödeme
  odemeTarihi?: string;
  /** Mükellef, "Yanıtlandı" durumundaki teklifi bildirim zilinden veya Market
   * sayfasından görüntüledi mi — bildirim zilindeki kırmızı noktayı/listeyi
   * kontrol eder. */
  musteriGordu: boolean;
}

export type YeniTeklifTalebiInput = Omit<
  MarketTeklifTalebi,
  "id" | "durum" | "olusturmaTarihi" | "teklifFiyati" | "aciklama" | "yanitTarihi" | "odemeTarihi" | "musteriGordu"
>;

const STORAGE_KEY = "gelirler-net:market-teklifleri:v1";

let cache: MarketTeklifTalebi[] | null = null;
const listeners = new Set<() => void>();

function safeParse(raw: string): MarketTeklifTalebi[] | null {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as MarketTeklifTalebi[];
  } catch {
    /* ignore malformed storage */
  }
  return null;
}

function load(): MarketTeklifTalebi[] {
  if (cache) return cache;
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cache = (raw && safeParse(raw)) || [];
  } catch {
    cache = [];
  }
  return cache;
}

function persist(next: MarketTeklifTalebi[]) {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable (private mode vb.) — bellek-içi önbellek yine de güncellenir */
  }
  listeners.forEach((l) => l());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      callback();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

// useSyncExternalStore, getServerSnapshot'ın her çağrıda AYNI referansı
// döndürmesini bekler — her seferinde yeni bir `[]` döndürmek (referansı
// her render'da "değişmiş" gibi görünür) "getServerSnapshot should be
// cached" sonsuz döngü uyarısına yol açar (bkz. market-catalog.ts'teki
// getServerSnapshot, orada da aynı nedenle sabit DEFAULT_MARKET_PRODUCTS
// döner). Burada da tek, modül düzeyinde sabit bir boş dizi kullanılır.
const EMPTY_TEKLIFLER: MarketTeklifTalebi[] = [];

function getServerSnapshot(): MarketTeklifTalebi[] {
  return EMPTY_TEKLIFLER;
}

function yeniTeklifNo(): string {
  const yil = new Date().getFullYear();
  return `TKL-${yil}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function useMarketTeklifleri() {
  const teklifler = useSyncExternalStore(subscribe, load, getServerSnapshot);

  const talepOlustur = useCallback((input: YeniTeklifTalebiInput) => {
    const teklif: MarketTeklifTalebi = {
      ...input,
      id: yeniTeklifNo(),
      durum: "Beklemede",
      olusturmaTarihi: new Date().toISOString(),
      musteriGordu: true,
    };
    persist([teklif, ...load()]);
    return teklif.id;
  }, []);

  const teklifYanitla = useCallback((id: string, cevap: { teklifFiyati: number; aciklama: string }) => {
    persist(
      load().map((t) =>
        t.id === id
          ? {
              ...t,
              durum: "Yanıtlandı",
              teklifFiyati: cevap.teklifFiyati,
              aciklama: cevap.aciklama,
              yanitTarihi: new Date().toISOString(),
              musteriGordu: false,
            }
          : t,
      ),
    );
  }, []);

  const teklifKabulEt = useCallback((id: string) => {
    persist(load().map((t) => (t.id === id ? { ...t, durum: "Kabul Edildi", musteriGordu: true } : t)));
  }, []);

  const teklifReddet = useCallback((id: string) => {
    persist(load().map((t) => (t.id === id ? { ...t, durum: "Reddedildi", musteriGordu: true } : t)));
  }, []);

  const teklifOdendi = useCallback((id: string) => {
    persist(
      load().map((t) =>
        t.id === id ? { ...t, durum: "Ödendi", odemeTarihi: new Date().toISOString(), musteriGordu: true } : t,
      ),
    );
  }, []);

  const teklifGorulduIsaretle = useCallback((id: string) => {
    persist(load().map((t) => (t.id === id ? { ...t, musteriGordu: true } : t)));
  }, []);

  return {
    teklifler,
    talepOlustur,
    teklifYanitla,
    teklifKabulEt,
    teklifReddet,
    teklifOdendi,
    teklifGorulduIsaretle,
  };
}
