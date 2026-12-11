// /kayit-ol akışı için paylaşılan sabitler/tipler — src/app/actions/kayit.ts
// yalnızca async server action'lar export edebildiğinden ("use server"
// kısıtlaması), sabit/tip/yardımcı fonksiyonlar buraya ayrıldı.

/** Bekleyen kaydın sunucudaki numarasını (kayit_bekleyen.id) tutan çerez.
 * Kodlar ve şifre ARTIK çerezde değil — bkz. src/lib/kayit-store.ts. */
export const PENDING_KAYIT_COOKIE = "gn_pending_kayit";
export const PENDING_KAYIT_MAX_AGE = 60 * 30; // 30 dk

/** Doğrulama kodlarının geçerlilik süresi. */
export const KOD_GECERLILIK_DK = 10;
/** Bir bekleyen kayıt için izin verilen en fazla yanlış kod denemesi. */
export const MAX_DENEME = 5;
/** Aynı bekleyen kayıt için en fazla kod gönderimi (ilk gönderim dahil). */
export const MAX_GONDERIM = 5;
/** Yeniden gönderim için beklenmesi gereken süre (saniye). */
export const YENIDEN_GONDERIM_BEKLEME_SN = 60;

export interface KayitProfili {
  hesapTuru: "sahis" | "tuzel";
  adSoyadUnvan: string;
  vknTckn: string;
  vergiDairesi: string;
  /** Kayıt formunda seçilen panel — hesap doğrulanınca bu role doğrudan
   * yönlendirilir (bkz. src/lib/kullanicilar-store.ts, createKayit). */
  rol: "mukellef" | "smmm";
}

/**
 * Doğrulanan yeni kayıtların kurucu/kurucu paneline "yeni kayıt" olarak
 * düşmesi için kullanılan cookie. Next.js'in Server Action / Server Component
 * katmanları aynı process içinde bile ayrı modül grafikleri derleyebildiğinden
 * (Turbopack), src/lib/mock-data.ts'teki paylaşılan bir diziyi doğrudan
 * mutasyona uğratmak kurucu tarafında güvenilir şekilde görünmüyor — bunun
 * yerine bu cookie, gerçek istek/response döngüsü üzerinden HER ZAMAN taze
 * okunur (bkz. src/app/kurucu/layout.tsx). Yalnızca bu tarayıcıda kayıt
 * olanlar için anlamlıdır; gerçek bir kullanıcı tablosu bağlandığında bu
 * cookie tamamen kaldırılabilir.
 */
export const YENI_KAYIT_COOKIE = "gn_yeni_kayitlar";
export const YENI_KAYIT_MAX_AGE = 60 * 60 * 24 * 400; // ~400 gün

export interface YeniKayitKaydi {
  [key: string]: string;
  name: string;
  email: string;
  type: string;
  date: string;
  status: string;
  vkn: string;
}
