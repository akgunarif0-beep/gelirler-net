// /kayit-ol akışı için paylaşılan sabitler/tipler — src/app/actions/kayit.ts
// yalnızca async server action'lar export edebildiğinden ("use server"
// kısıtlaması), sabit/tip/yardımcı fonksiyonlar buraya ayrıldı.

export const PENDING_KAYIT_COOKIE = "gn_pending_kayit";
export const PENDING_KAYIT_MAX_AGE = 60 * 30; // 30 dk

export interface PendingKayit {
  hesapTuru: "sahis" | "tuzel";
  adSoyadUnvan: string;
  vknTckn: string;
  vergiDairesi: string;
  email: string;
  telefon: string;
  /** Kayıt formunda seçilen panel — hesap doğrulanınca bu role doğrudan
   * yönlendirilir (bkz. src/lib/kullanicilar-store.ts, createKayit). */
  rol: "mukellef" | "smmm";
  emailKodu: string;
  smsKodu: string;
  /** Kullanıcının seçtiği parola — yalnızca bu httpOnly, 30 dk ömürlü cookie
   * içinde geçici olarak tutulur. E-posta+SMS doğrulaması başarılı olduğunda
   * Supabase Auth hesabını oluşturmak için bir kez kullanılır ve ardından bu
   * cookie silinir — hiçbir yerde düz metin olarak kalıcı saklanmaz (bkz.
   * src/app/actions/kayit.ts). */
  sifre: string;
}

export function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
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
