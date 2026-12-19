import { cache } from "react";
import { cookies } from "next/headers";
import { TRIAL_DAYS, LICENSE_DAYS } from "@/lib/lisans";
import type { RoleSlug } from "@/lib/roles";
import { kurucuImzasiGecerli } from "@/lib/kurucu-imza";
import { createClient as createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export { TRIAL_DAYS, LICENSE_DAYS };
export {
  ROLES,
  getRole,
  KAYIT_ROLLERI,
  isKayitRolu,
  type RoleSlug,
  type RoleDefinition,
} from "@/lib/roles";
export const USER_COOKIE = "gn_user";
export const ROLE_COOKIE = "gn_role";
/** Kayıt olup e-posta+SMS doğrulaması tamamladıktan sonra ilk oturum açışta
 * damgalanan ISO tarih — 7 günlük deneme süresinin başlangıcı (bkz. login()
 * server action ve getLisansDurumu()). */
export const TRIAL_COOKIE = "gn_trial_start";
/** Ödeme (mock) tamamlandığında activateLicense() tarafından yazılan, 365 gün
 * sonrasını gösteren ISO tarih — bu tarihten önce lisans "aktif" sayılır. */
export const LICENSE_COOKIE = "gn_license_until";
/**
 * Yalnızca loginAsKurucu() tarafından "1" olarak yazılan, gerçek kimliğin
 * dahili Kurucu (founder/admin) hesabı olduğunu işaretleyen çerez.
 *
 * ROLE_COOKIE, Kurucu /rol-secimi üzerinden başka bir paneli (ör. mükellef)
 * ÖNİZLERKEN de o panelin slug'ına ("mukellef") geçici olarak değişir — yani
 * ROLE_COOKIE tek başına "gerçek kimlik kurucu mu?" sorusuna cevap veremez.
 * Bu çerez, önizlenen rol ne olursa olsun kurucu kimliğini sabit tutar; bu
 * sayede (a) getSession() kurucu için Supabase oturum kontrolünü doğru
 * şekilde atlayabilir ve (b) selectRole() yalnızca gerçek kurucuya izin
 * verebilir — ikisi de hangi panel şu an önizleniyor olursa olsun.
 */
export const KURUCU_IDENTITY_COOKIE = "gn_kurucu_identity";

export interface Session {
  email: string;
  name: string;
  role: RoleSlug;
  /** bkz. TRIAL_COOKIE */
  trialStartedAt?: string;
  /** bkz. LICENSE_COOKIE */
  licenseUntil?: string;
  /** bkz. KURUCU_IDENTITY_COOKIE — true ise gerçek kimlik Kurucu'dur (role
   * alanı şu an önizlenen panele göre farklı bir değer taşıyor olabilir). */
  isKurucu: boolean;
}

/** Gerçek oturum: ROLE/TRIAL/LICENSE çerezleri yalnızca iş mantığı için
 * (görüntüleme amaçlı) tutulur — gerçek müşteri hesapları için güvenlik
 * sınırı Supabase'in kendi oturumudur. Bu nedenle burada sadece çerezlere
 * bakmak YETERLİ DEĞİLDİR: bir saldırganın gn_user/gn_role çerezlerini elle
 * taklit etmesiyle sahte bir oturum oluşturmasını engellemek için
 * Supabase oturum belirtecinin (JWT) imzası doğrulanır ve içindeki e-postanın
 * çerezdekiyle eşleştiği kontrol edilir.
 *
 * Performans: doğrulama supabase.auth.getClaims() ile yapılır. Projemiz
 * asimetrik (ES256) JWT imzalama anahtarı kullandığından imza, Supabase'in
 * yayınladığı açık anahtarla SUNUCU İÇİNDE doğrulanır (açık anahtar
 * süreç belleğinde önbelleklenir) — eskiden kullanılan getUser() her
 * çağrıda İrlanda'daki Supabase Auth sunucusuna gidip geliyordu. Bunun
 * bedeli: Supabase panelinden silinen/oturumu kapatılan bir kullanıcının
 * mevcut belirteci, süresi dolana kadar (varsayılan 1 saat) geçerli sayılır.
 * Ayrıca React cache() sayesinde aynı sayfa isteği içinde (ör. layout +
 * page) getSession() birden çok kez çağrılsa da doğrulama yalnızca bir kez
 * yapılır.
 *
 * İstisna: Kurucu (dahili ekip) kimliği Supabase Auth'tan tamamen bağımsız,
 * kendi (env-var parola + başarısız deneme kilitlemesi ile korunan) iç ekip
 * giriş mekanizmasını kullanır (bkz. loginAsKurucu) — bu kimlik için Supabase
 * oturumu hiç oluşturulmadığından, bu kontrol KURUCU_IDENTITY_COOKIE
 * mevcutken atlanır (role o an "mukellef" gibi önizlenen başka bir değer
 * olsa bile). */
export const getSession = cache(async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const email = store.get(USER_COOKIE)?.value;
  const role = store.get(ROLE_COOKIE)?.value as RoleSlug | undefined;
  if (!email || !role) return null;

  // İmzalı kurucu kimliği (bkz. lib/kurucu-imza.ts). İmza tutmuyorsa çerez
  // yok sayılır ve oturum normal müşteri oturumu gibi doğrulanır.
  const isKurucu = await kurucuImzasiGecerli(store.get(KURUCU_IDENTITY_COOKIE)?.value, email);

  if (!isKurucu && isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.getClaims();
    const claimEmail = data?.claims?.email;
    // Supabase e-postaları küçük harfe çevirerek saklar; kullanıcı girişte
    // büyük harf kullanmış olabileceğinden karşılaştırma harf duyarsızdır.
    if (error || !claimEmail || claimEmail.toLowerCase() !== email.toLowerCase()) {
      return null;
    }
  }

  const name = email.split("@")[0]?.replace(/[._]/g, " ") || "Kullanıcı";
  return {
    email,
    name: name.charAt(0).toUpperCase() + name.slice(1),
    role,
    trialStartedAt: store.get(TRIAL_COOKIE)?.value,
    licenseUntil: store.get(LICENSE_COOKIE)?.value,
    isKurucu,
  };
});

/** Header'daki deneme/lisans rozetini ve ödeme linkini besler. Kurucu (dahili
 * ekip) rolünde çağrılmaz — yalnızca müşteri panelleri (mükellef/SMMM vb.)
 * için anlamlıdır. Gerçek hesaplama next/headers'a bağımlı olmayan
 * src/lib/lisans.ts'te yaşar (böylece "use client" header bileşenleri de
 * bunu doğrudan import edebilir) — burada yalnızca geriye dönük uyumluluk
 * için re-export edilir. */
export { getLisansDurumu, type LisansDurumu } from "@/lib/lisans";

export function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}
