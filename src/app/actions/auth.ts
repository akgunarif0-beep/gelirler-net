"use server";

import { istemciIpBul } from "@/lib/istemci-ip";

import { cookies, headers } from "next/headers";
import { kurucuImzasiOlustur } from "@/lib/kurucu-imza";
import { paytrHazirMi } from "@/lib/paytr-ayar";
import { eskiSistemLoglariniTemizle, sistemLoguYaz } from "@/lib/sistem-log-store";
import { redirect } from "next/navigation";
import {
  KURUCU_IDENTITY_COOKIE,
  LICENSE_COOKIE,
  LICENSE_DAYS,
  ROLE_COOKIE,
  TRIAL_COOKIE,
  USER_COOKIE,
  getRole,
  getSession,
  type RoleSlug,
} from "@/lib/auth";
import { getKayitByEmail, activateKayitLicense, recordOdeme } from "@/lib/kullanicilar-store";
import { isKayitRolu } from "@/lib/roles";
import { createClient as createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

const ONE_WEEK = 60 * 60 * 24 * 7;
const ONE_YEAR = 60 * 60 * 24 * 400;
/** Üretim ortamında çerezler yalnızca HTTPS üzerinden gönderilir. Geliştirme
 * ortamında (http://localhost) tarayıcılar "secure" çerezleri http üzerinden
 * kabul etmediğinden, bu bayrak yalnızca NODE_ENV=production iken açılır. */
const SECURE_COOKIE = process.env.NODE_ENV === "production";

/**
 * Kurucu Paneli (/yonetici-girisi) girişi için basit, işlem-belleği içi
 * (in-memory) başarısız deneme kilitlemesi. Bu demo uygulaması tek bir süreçte
 * çalıştığından bu yeterlidir; birden fazla sunucu örneğiyle (örn. serverless/
 * yatay ölçekleme) çalışan gerçek bir üretim dağıtımında bunun yerine paylaşımlı
 * bir depo (örn. Redis) kullanılmalıdır.
 */
const KURUCU_LOGIN_MAX_ATTEMPTS = 5;
const KURUCU_LOGIN_LOCKOUT_MS = 15 * 60 * 1000;
const kurucuLoginAttempts = new Map<string, { count: number; lockedUntil: number }>();

/**
 * Gerçek giriş: Supabase Auth'a karşı e-posta + parola doğrulaması yapar
 * (bkz. src/lib/supabase/server.ts). Artık kayıtsız/misafir giriş YOKTUR —
 * bir hesabın olması ve doğru parolayı girmen gerekir (bkz. /kayit-ol).
 *
 * Supabase'in kendi oturum çerezleri (sb-*) createSupabaseServerClient()
 * tarafından otomatik olarak yazılır — bu, gerçek güvenlik sınırıdır
 * (bkz. src/proxy.ts). ROLE_COOKIE/TRIAL_COOKIE/LICENSE_COOKIE ve USER_COOKIE
 * yalnızca uygulama içi görüntüleme/iş mantığı için tutulan, ayrı ve
 * HTTP-only (ama Supabase'in kendisinden bağımsız) yardımcı çerezlerdir.
 *
 * Başarısız girişlerde, hangi alanın (e-posta mı, parola mı) yanlış
 * olduğunu ayırt etmeyen tek bir genel hata mesajı gösterilir — bu, bir
 * saldırganın hangi e-postaların kayıtlı olduğunu denemesini (user
 * enumeration) zorlaştırmak için kasıtlıdır.
 */
/** Girişten sonra dönülecek iç adres: yalnızca "/" ile başlayan, başka siteye çıkmayan yollar kabul edilir. */
function guvenliDonus(v: FormDataEntryValue | null): string | null {
  const s = String(v ?? "").trim();
  return /^\/(?![\/\\])[\w\-./?=&%]*$/.test(s) && s.length <= 200 ? s : null;
}

export async function login(formData: FormData) {
  const sonra = guvenliDonus(formData.get("sonra"));
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) {
    redirect("/giris?error=eksik-bilgi");
  }
  if (!isSupabaseConfigured) {
    redirect("/giris?error=sunucu-yapilandirilmadi");
  }

  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
  if (signInError) {
    redirect("/giris?error=gecersiz-giris");
  }

  const kayit = await getKayitByEmail(email);
  if (!kayit) {
    // Supabase Auth'ta hesap var ama kullanicilar tablosunda kaydı yok —
    // tutarsız bir veri durumu (örn. kayıt akışı yarıda kesilmiş). Gerçek
    // bir panel rolü olmadan içeri almak yerine oturumu kapat ve net bir
    // hata göster.
    await supabase.auth.signOut();
    redirect("/giris?error=kayit-bulunamadi");
  }
  if (kayit.durum === "pasif" || kayit.durum === "onay_bekliyor") {
    await supabase.auth.signOut();
    redirect(kayit.durum === "pasif" ? "/giris?error=hesap-pasif" : "/giris?error=hesap-onay-bekliyor");
  }

  const store = await cookies();
  store.set(USER_COOKIE, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: ONE_WEEK,
    path: "/",
  });
  store.set(ROLE_COOKIE, kayit.rol satisfies RoleSlug, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: ONE_WEEK,
    path: "/",
  });
  store.set(TRIAL_COOKIE, kayit.trialStartedAt, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: ONE_YEAR,
    path: "/",
  });
  if (kayit.licenseUntil) {
    store.set(LICENSE_COOKIE, kayit.licenseUntil, {
      httpOnly: true,
      sameSite: "lax",
      secure: SECURE_COOKIE,
      maxAge: ONE_YEAR,
      path: "/",
    });
  } else {
    // Önceki bir oturumdan (ör. aynı tarayıcıda farklı bir hesapla
    // giriş yapılmış olmasından) kalan eski bir lisans çerezi varsa,
    // bu hesabın gerçek (lisanssız) durumunu yanlış yansıtmasın.
    store.delete(LICENSE_COOKIE);
  }
  // Aynı tarayıcıda önceden bir Kurucu oturumu açılmış olabilir — bu yeni
  // (gerçek müşteri) girişinin yanlışlıkla Kurucu kimliğini devralmasını
  // engelle.
  store.delete(KURUCU_IDENTITY_COOKIE);
  try {
    const h = await headers();
    await sistemLoguYaz(
      {
        email: kayit.email,
        panel: kayit.rol,
        kullaniciAdi: kayit.adSoyadUnvan,
        kullaniciTipi: "Yönetici",
        ip: istemciIpBul(h),
      },
      [{ modul: "Oturum", islem: "Giriş Yapıldı", aciklama: h.get("user-agent")?.slice(0, 200) ?? undefined }],
    );
    if (Math.random() < 0.05) await eskiSistemLoglariniTemizle(kayit.email);
  } catch {
    // Günlük yazılamasa da giriş engellenmez.
  }
  redirect(sonra ?? `/${kayit.rol}`);
}

/**
 * "İlgili rolünü seçip ödemesini yapsın" akışının son adımı — /lisans-satin-al
 * sayfasındaki (mock) kredi kartı ödemesi başarılı olduğunda çağrılır.
 * Seçilen rolü ROLE_COOKIE'ye yazar ve otomatik 365 günlük lisansı başlatır.
 *
 * planName/tutar/donem verilirse (gerçek lisans satın alma akışında her
 * zaman verilir — bkz. LisansSatinAlForm.tsx), bu aynı zamanda kullanıcının
 * Supabase kaydını (plan, lisans bitiş tarihi) günceller ve bir tahsilat
 * kaydı oluşturur — böylece Kurucu Paneli > Kullanıcılar/Lisanslar/Ödemeler
 * bölümlerinde gerçek zamanlı görünür (bkz. src/lib/kullanicilar-store.ts).
 */
export async function activateLicense(
  roleSlug: string,
  planName?: string,
  tutar?: number,
  donem?: "aylik" | "yillik",
) {
  // Ödemesiz lisans aktivasyonu yalnızca kurucu önizlemesinde ya da (PayTR
  // bağlı değilken) geliştirme ortamında mümkündür. Canlıda lisans yalnızca
  // PayTR'nin doğrulanmış ödeme bildirimiyle tanımlanır — aksi halde herkes
  // bu işlemi doğrudan çağırıp ücretsiz lisans alabilirdi.
  const oturum = await getSession();
  if (!oturum || !(oturum.isKurucu || (process.env.NODE_ENV !== "production" && !(await paytrHazirMi())))) {
    redirect("/lisans-satin-al?error=odeme-gerekli");
  }
  const role = getRole(roleSlug);
  if (!role || !role.implemented) {
    redirect("/lisans-satin-al?error=gecersiz-rol");
  }
  const store = await cookies();
  store.set(ROLE_COOKIE, role.slug satisfies RoleSlug, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: ONE_WEEK,
    path: "/",
  });
  const bitis = new Date();
  bitis.setDate(bitis.getDate() + LICENSE_DAYS);
  const bitisIso = bitis.toISOString();
  store.set(LICENSE_COOKIE, bitisIso, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: ONE_YEAR,
    path: "/",
  });

  // E-posta, sahte olabilecek USER_COOKIE'den değil, gerçek Supabase
  // oturumundan alınır — böylece bu ödeme/lisans aktivasyonu yalnızca
  // oturum açmış gerçek hesabı günceller.
  let email = store.get(USER_COOKIE)?.value;
  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    email = user?.email ?? undefined;
  }
  if (email && planName && isKayitRolu(role.slug)) {
    await activateKayitLicense(email, { rol: role.slug, plan: planName, licenseUntil: bitisIso });
    if (tutar) {
      await recordOdeme({ email, plan: planName, tutar, donem });
    }
  }

  redirect(`/${role.slug}?lisans=aktif`);
}

/**
 * /rol-secimi yalnızca Kurucu'nun (dahili ekip) farklı panelleri önizlemek
 * için kullandığı bir araçtır — gerçek bir müşteri hesabının rolü kayıt
 * sırasında kalıcı olarak belirlenir ve bu fonksiyonla değiştirilemez (bkz.
 * kayıt-ol / verifyRegistration). Bu kısıtlama olmadan, oturumu açık herhangi
 * bir müşteri kendi rolünü keyfi olarak başka bir panele (örn. SMMM'den
 * Kurucu'ya) yükseltebilirdi — bu nedenle yalnızca gerçek Kurucu kimliğinde
 * izin verilir. (session.role'e değil session.isKurucu'ya bakılır: Kurucu
 * bir paneli önizlerken role zaten o panelin slug'ına değişmiş olur — bkz.
 * KURUCU_IDENTITY_COOKIE'nin lib/auth.ts'teki açıklaması.)
 */
export async function selectRole(roleSlug: string) {
  const session = await getSession();
  if (!session || !session.isKurucu) {
    redirect(session ? `/${session.role}` : "/giris");
  }
  const role = getRole(roleSlug);
  if (!role || !role.implemented) {
    redirect("/rol-secimi?error=not-implemented");
  }
  const store = await cookies();
  store.set(ROLE_COOKIE, role.slug satisfies RoleSlug, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: ONE_WEEK,
    path: "/",
  });
  redirect(`/${role.slug}`);
}

/**
 * Hidden founder/admin entry point (src/app/yonetici-girisi). Not linked
 * from any public page — sets both cookies in one step and drops straight
 * into the Kurucu Paneli, skipping the public role-selection grid entirely.
 *
 * Güvenlik: bu uç nokta kendi arayüzünde "yalnızca gelirler.net ekibi
 * içindir" dediğinden, diğer (bilerek açık bırakılmış mock) giriş
 * akışlarının aksine burada gerçek bir parola doğrulaması ve başarısız
 * deneme kilitlemesi uygulanır (bkz. KURUCU_ADMIN_PASSWORD, .env.local).
 */
export async function loginAsKurucu(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email) {
    redirect("/yonetici-girisi?error=missing-email");
  }

  const attemptKey = email.toLowerCase();
  const now = Date.now();
  const attempt = kurucuLoginAttempts.get(attemptKey);
  if (attempt && attempt.lockedUntil > now) {
    const kalanDakika = Math.max(1, Math.ceil((attempt.lockedUntil - now) / 60_000));
    redirect(`/yonetici-girisi?error=locked&dakika=${kalanDakika}`);
  }

  const expectedPassword = process.env.KURUCU_ADMIN_PASSWORD;
  if (!expectedPassword) {
    // Ortam değişkeni ayarlanmamışsa "her parolayı kabul et"meyiz — kapalı
    // tarafta hata vermek (fail closed), parola kontrolünü sessizce atlamaktan
    // (fail open) her zaman daha güvenlidir.
    redirect("/yonetici-girisi?error=server-not-configured");
  }

  if (password !== expectedPassword) {
    const nextCount = (attempt?.count ?? 0) + 1;
    if (nextCount >= KURUCU_LOGIN_MAX_ATTEMPTS) {
      kurucuLoginAttempts.set(attemptKey, { count: 0, lockedUntil: now + KURUCU_LOGIN_LOCKOUT_MS });
    } else {
      kurucuLoginAttempts.set(attemptKey, { count: nextCount, lockedUntil: 0 });
    }
    redirect("/yonetici-girisi?error=wrong-password");
  }

  kurucuLoginAttempts.delete(attemptKey);

  const store = await cookies();
  store.set(USER_COOKIE, email, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: ONE_WEEK,
    path: "/",
  });
  store.set(ROLE_COOKIE, "kurucu" satisfies RoleSlug, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: ONE_WEEK,
    path: "/",
  });
  // İmzalı kimlik çerezi (bkz. lib/kurucu-imza.ts) — elle taklit edilemez.
  const kurucuImzasi = await kurucuImzasiOlustur(email, ONE_WEEK * 1000);
  if (!kurucuImzasi) redirect("/yonetici-girisi?error=server-not-configured");
  store.set(KURUCU_IDENTITY_COOKIE, kurucuImzasi, {
    httpOnly: true,
    sameSite: "lax",
    secure: SECURE_COOKIE,
    maxAge: ONE_WEEK,
    path: "/",
  });
  redirect("/kurucu");
}

export async function logout() {
  try {
    const store0 = await cookies();
    const email = store0.get(USER_COOKIE)?.value;
    const rol = store0.get(ROLE_COOKIE)?.value;
    if (email && rol && !store0.get(KURUCU_IDENTITY_COOKIE) && (rol === "mukellef" || rol === "smmm")) {
      const h = await headers();
      await sistemLoguYaz(
        { email, panel: rol, kullaniciTipi: "Yönetici", ip: istemciIpBul(h) },
        [{ modul: "Oturum", islem: "Çıkış Yapıldı" }],
      );
    }
  } catch {
    // Günlük yazılamasa da çıkış engellenmez.
  }
  if (isSupabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  const store = await cookies();
  store.delete(USER_COOKIE);
  store.delete(ROLE_COOKIE);
  store.delete(TRIAL_COOKIE);
  store.delete(LICENSE_COOKIE);
  store.delete(KURUCU_IDENTITY_COOKIE);
  redirect("/giris");
}
