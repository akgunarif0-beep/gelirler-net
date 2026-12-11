"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Shared Market product catalog — consumed by the Mükellef panel's Market
 * page (read-only, "storefront" view) and the Kurucu panel's Market
 * Yönetimi page (admin: edit prices, add/remove products).
 *
 * There is no real multi-tenant backend in this demo, so "tüm kullanıcılar"
 * is implemented as a single shared catalog persisted to this browser's
 * localStorage (plus an in-memory subscriber list for instant same-tab
 * updates and a `storage` listener for cross-tab sync). A price change made
 * from the Kurucu panel is therefore immediately visible on the Mükellef
 * Market page the next time it renders, in this same browser — the
 * architecture (one shared catalog object, read by every consumer) is the
 * same shape a real backend-backed catalog would have.
 */

export type MarketProductKind = "modul" | "entegrasyon" | "kontor" | "sertifika";

export const MARKET_KIND_LABELS: Record<MarketProductKind, string> = {
  modul: "Modül",
  entegrasyon: "Entegrasyon",
  kontor: "Kontör Paketi",
  sertifika: "Sertifika",
};

export interface KontorTier {
  id: string;
  miktar: number;
  fiyat: number;
}

export interface MarketProduct {
  id: string;
  kind: MarketProductKind;
  name: string;
  description: string;
  /** Icon key resolved to a lucide-react component by each consumer. */
  icon: string;
  /** Single price (TRY) for modul/entegrasyon/sertifika kinds. */
  price?: number;
  /** Billing/unit suffix shown after the price, e.g. "/ay", "/yıl". */
  unit?: string;
  /** Tiered pricing for kontor kind. */
  tiers?: KontorTier[];
  /** Whether the product is currently offered in the Market. */
  active: boolean;
  custom?: boolean;
  /** true ise, Mükellef Market sayfasında doğrudan "Etkinleştir" yerine
   * (veya onun yanında) bir "Teklif Al" akışı sunulur — bkz. teklif-talep-store.ts.
   * Personel sayısına göre fiyatlandırılan Park KEP-İK gibi ürünler için
   * kullanılır; sabit fiyatlı ürünlerde bu alan atlanır. */
  teklifIleSatilir?: boolean;
}

function kontorTiers(prices: Record<number, number>): KontorTier[] {
  return Object.entries(prices).map(([miktar, fiyat]) => ({
    id: `t-${miktar}`,
    miktar: Number(miktar),
    fiyat,
  }));
}

export const DEFAULT_MARKET_PRODUCTS: MarketProduct[] = [
  {
    id: "uretim",
    kind: "modul",
    name: "Üretim Yönetimi",
    description: "Reçete (BOM) tabanlı üretim emri takibi.",
    icon: "Factory",
    price: 149,
    active: true,
  },
  {
    id: "barkod",
    kind: "modul",
    name: "Barkod & QR Entegrasyonu",
    description: "El terminali ile stok okuma ve etiket basımı.",
    icon: "QrCode",
    price: 79,
    active: true,
  },
  {
    id: "crm",
    kind: "modul",
    name: "CRM Modülü",
    description: "Müşteri adayı takibi ve satış hunisi.",
    icon: "Users2",
    price: 249,
    active: true,
  },
  {
    id: "ileri-raporlama",
    kind: "modul",
    name: "İleri Raporlama",
    description: "Özelleştirilebilir pano ve KPI raporları.",
    icon: "BarChart4",
    price: 129,
    active: true,
  },
  {
    id: "lojistik",
    kind: "modul",
    name: "Lojistik Takip",
    description: "Sevkiyat rotası ve araç takip entegrasyonu.",
    icon: "Truck",
    price: 179,
    active: true,
  },
  {
    id: "mobil-satis",
    kind: "modul",
    name: "Mobil Satış Uygulaması",
    description: "Saha ekibi için sipariş alma uygulaması.",
    icon: "Smartphone",
    price: 99,
    active: true,
  },
  {
    id: "sanal-pos",
    kind: "entegrasyon",
    name: "Sanal POS Entegrasyonu",
    description: "iyzico, PayTR, Param POS ve Sipay ile online tahsilat.",
    icon: "CreditCard",
    price: 99,
    active: true,
  },
  {
    id: "e-ticaret",
    kind: "entegrasyon",
    name: "e-Ticaret Entegrasyonu",
    description: "Pazaryeri ve e-ticaret sitesi sipariş/stok senkronizasyonu.",
    icon: "Boxes",
    price: 299,
    active: true,
  },
  {
    id: "sms-kontor",
    kind: "kontor",
    name: "SMS Kontör",
    description: "Hatırlatma ve bildirim SMS'leri için kontör paketleri.",
    icon: "MessageSquare",
    unit: "kontör",
    active: true,
    tiers: kontorTiers({ 100: 45, 250: 105, 500: 195, 1000: 360, 2500: 840, 5000: 1560 }),
  },
  {
    id: "efatura-kontor",
    kind: "kontor",
    name: "e-Belge Kontör",
    description: "e-Fatura / e-Arşiv / e-İrsaliye gönderimi için kontör paketleri.",
    icon: "Receipt",
    unit: "kontör",
    active: true,
    tiers: kontorTiers({ 100: 60, 250: 140, 500: 260, 1000: 480, 2500: 1100, 5000: 2050 }),
  },
  {
    id: "eimza-1yil",
    kind: "sertifika",
    name: "1 Yıllık e-İmza",
    description: "Nitelikli elektronik imza sertifikası — 1 yıl geçerlilik.",
    icon: "Signature",
    price: 890,
    active: true,
  },
  {
    id: "eimza-3yil",
    kind: "sertifika",
    name: "3 Yıllık e-İmza",
    description: "Nitelikli elektronik imza sertifikası — 3 yıl geçerlilik.",
    icon: "Signature",
    price: 2190,
    active: true,
  },
  {
    id: "mali-muhur-3yil",
    kind: "sertifika",
    name: "3 Yıllık Mali Mühür",
    description: "Kurumsal mali mühür sertifikası — 3 yıl geçerlilik.",
    icon: "Stamp",
    price: 2490,
    active: true,
  },
  {
    id: "park-kep-ik",
    kind: "modul",
    name: "Park KEP-İK — Bordro & KEP Gönderim",
    description:
      "Bordroları e-imza ile imzalayıp KEP (Kayıtlı Elektronik Posta) ile toplu gönderin; teslim kanıtı ve elektronik arşiv ile SGK denetimlerine hazır olun.",
    icon: "Mail",
    price: 199,
    unit: "/ay",
    active: true,
    teklifIleSatilir: true,
  },
  {
    id: "park-entegrasyon-efatura",
    kind: "entegrasyon",
    name: "Park Entegrasyon — e-Fatura Bağlantısı",
    description:
      "Park Entegrasyon'un e-Fatura/e-Arşiv/e-İrsaliye REST API'si ile entegratör bağlantısı (kullanıcı adı/şifre → Bearer token).",
    icon: "Plug",
    price: 59,
    unit: "/ay",
    active: true,
  },
  {
    id: "hizli-teknoloji-econnect",
    kind: "entegrasyon",
    name: "Hızlı Teknoloji e-Connect Bağlantısı",
    description:
      "Hızlı Teknoloji e-Connect API'si ile entegratör bağlantısı (ApiKey + şifrelenmiş kullanıcı adı/şifre).",
    icon: "Zap",
    price: 59,
    unit: "/ay",
    active: true,
  },
  {
    id: "luca-turmob-efatura",
    kind: "entegrasyon",
    name: "Luca / TÜRMOB e-Fatura Bağlantısı",
    description:
      "Luca'nın TÜRMOB üyelerine özel e-Fatura API'si ile entegratör bağlantısı (TC Kimlik No + şifre → yetkili firma listesi).",
    icon: "Landmark",
    price: 49,
    unit: "/ay",
    active: true,
  },
  {
    id: "kep-kontoru",
    kind: "kontor",
    name: "KEP Gönderim Kontörü",
    description: "Bordro > KEP ile Gönderim ekranından yapılan toplu KEP gönderimleri için kontör paketleri.",
    icon: "Send",
    unit: "gönderim",
    active: true,
    tiers: kontorTiers({ 50: 75, 100: 140, 250: 320, 500: 600, 1000: 1100 }),
  },
];

// Bumped to v5 çünkü park-kep-ik ürününe `teklifIleSatilir: true` eklendi —
// v4'te cache'lenmiş bir tarayıcı bu alanı göremezdi (Market sayfasında
// "Teklif Al" butonu çıkmazdı), sürüm bump'ı o tarayıcıyı yeniden seed'ler.
// (Önceki bump: v3 -> v4, Bordro/KEP ve entegratör ürünleri eklendiğinde;
// v1/v2 -> v3, "e-Fatura Kontör" adı "e-Belge Kontör" olarak
// değiştirildiğinde.)
const STORAGE_KEY = "gelirler-net:market-catalog:v5";

let cache: MarketProduct[] | null = null;
const listeners = new Set<() => void>();

function safeParse(raw: string): MarketProduct[] | null {
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed as MarketProduct[];
  } catch {
    /* ignore malformed storage */
  }
  return null;
}

function load(): MarketProduct[] {
  if (cache) return cache;
  if (typeof window === "undefined") return DEFAULT_MARKET_PRODUCTS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    cache = (raw && safeParse(raw)) || DEFAULT_MARKET_PRODUCTS;
  } catch {
    cache = DEFAULT_MARKET_PRODUCTS;
  }
  return cache;
}

function persist(next: MarketProduct[]) {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable (private mode etc.) — in-memory cache still updates */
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

function getServerSnapshot() {
  return DEFAULT_MARKET_PRODUCTS;
}

export function useMarketCatalog() {
  // useSyncExternalStore renders the server snapshot (the default catalog)
  // during SSR and initial hydration, then re-renders with the real
  // localStorage-backed snapshot right after — this is the pattern React
  // recommends for an external store like this one, and avoids the
  // hydration mismatch a plain useState+useEffect approach would cause
  // when a viewer's stored catalog differs from the default.
  const products = useSyncExternalStore(subscribe, load, getServerSnapshot);

  const updateProduct = useCallback((id: string, patch: Partial<MarketProduct>) => {
    persist(load().map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const updateTierPrice = useCallback((productId: string, tierId: string, fiyat: number) => {
    persist(
      load().map((p) =>
        p.id === productId && p.tiers
          ? { ...p, tiers: p.tiers.map((t) => (t.id === tierId ? { ...t, fiyat } : t)) }
          : p,
      ),
    );
  }, []);

  const addProduct = useCallback((product: MarketProduct) => {
    persist([product, ...load()]);
  }, []);

  const removeProduct = useCallback((id: string) => {
    persist(load().filter((p) => p.id !== id));
  }, []);

  const resetCatalog = useCallback(() => {
    persist(DEFAULT_MARKET_PRODUCTS.map((p) => ({ ...p })));
  }, []);

  return { products, updateProduct, updateTierPrice, addProduct, removeProduct, resetCatalog };
}
