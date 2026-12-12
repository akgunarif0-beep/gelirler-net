import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  USER_COOKIE,
  ROLE_COOKIE,
  KURUCU_IDENTITY_COOKIE,
  TRIAL_COOKIE,
  LICENSE_COOKIE,
} from "@/lib/auth";
import { getKayitByEmail } from "@/lib/kullanicilar-store";

/** Lisans/deneme bilgisi çerezlerde tutulur (bkz. login()). Yönetici bir
 * lisansı uzattığında müşterinin tekrar giriş yapmasına gerek kalmasın diye,
 * bu bilgiler en fazla 5 dakikada bir veritabanından tazelenir. */
const LISANS_SYNC_COOKIE = "gn_lisans_sync";
const LISANS_SYNC_SN = 5 * 60;
const BIR_YIL_SN = 60 * 60 * 24 * 365;

const PROTECTED_PREFIXES = [
  "/kurucu",
  "/mukellef",
  "/smmm",
  "/ymm",
  "/kuyumcu",
  "/dovizci",
  "/doktor",
  "/avukat",
  "/hal",
  "/oto-kiralama",
  "/turizm-acentesi",
  "/oto-tamir",
];

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isProtected = PROTECTED_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  // Kurucu kimliği Supabase Auth kullanmaz (bkz. loginAsKurucu/getSession) —
  // bu nedenle onun oturumu yalnızca USER_COOKIE/ROLE_COOKIE ile doğrulanır,
  // Supabase oturum yenileme adımı atlanır. ROLE_COOKIE'ye değil
  // KURUCU_IDENTITY_COOKIE'ye bakılır: Kurucu /rol-secimi üzerinden başka
  // bir paneli (ör. "mukellef") önizlerken ROLE_COOKIE o panelin slug'ına
  // geçici olarak değişir — bkz. KURUCU_IDENTITY_COOKIE'nin lib/auth.ts'teki
  // açıklaması.
  const isKurucuIdentity = request.cookies.get(KURUCU_IDENTITY_COOKIE)?.value === "1";

  // Supabase oturum çerezlerini her istekte tazelemek (refresh) için resmi
  // Supabase SSR middleware deseni: createServerClient oluşturulduktan hemen
  // sonra, araya başka kod girmeden getClaims() çağrılmalı — aksi halde
  // kullanıcıların rastgele oturumunun kapanması gibi hatalar ayıklaması çok
  // zor hatalara yol açabilir. getClaims(), süresi dolmuş belirteci gerekirse
  // yeniler ve imzayı (ES256) sunucu içinde doğrular; getUser()'ın aksine her
  // istekte Supabase Auth sunucusuna gitmez (bkz. lib/auth.ts getSession).
  let response = NextResponse.next({ request });
  let user: { email?: string | null } | null = null;

  if (supabaseUrl && supabaseAnonKey && !isKurucuIdentity) {
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    });

    const { data, error } = await supabase.auth.getClaims();
    user = !error && data?.claims ? { email: data.claims.email ?? null } : null;
  }

  if (!isProtected) return response;

  if (isKurucuIdentity) {
    // Kurucu'nun kendi bağımsız doğrulaması zaten loginAsKurucu'da yapıldı;
    // burada yalnızca temel çerez varlığına bakılır.
    if (!request.cookies.has(USER_COOKIE)) {
      const url = request.nextUrl.clone();
      url.pathname = "/giris";
      return NextResponse.redirect(url);
    }
  } else if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/giris";
    return NextResponse.redirect(url);
  }

  const role = request.cookies.get(ROLE_COOKIE)?.value;
  const activeRolePath = `/${role ?? ""}`;
  if (!role || !pathname.startsWith(activeRolePath)) {
    const url = request.nextUrl.clone();
    // Kurucu, farklı bir paneli (prefix dışına çıkarak) denediğinde
    // /rol-secimi'ne geri döner — orası onun panel seçme/değiştirme
    // ekranıdır. Gerçek bir müşteri hesabının rolü ise sabittir; onu
    // kendi paneline geri yönlendir, kurucuya özel ekrana değil.
    url.pathname = isKurucuIdentity ? "/rol-secimi" : `/${role}`;
    return NextResponse.redirect(url);
  }

  if (!isKurucuIdentity && user?.email && !request.cookies.has(LISANS_SYNC_COOKIE)) {
    response = await lisansCerezleriniTazele(request, response, user.email);
  }

  return response;
}

async function lisansCerezleriniTazele(request: NextRequest, response: NextResponse, email: string) {
  const kayit = await getKayitByEmail(email).catch(() => null);
  const secure = process.env.NODE_ENV === "production";
  const ayarlar = { httpOnly: true, sameSite: "lax" as const, secure, path: "/" };

  if (kayit) {
    // Bu isteği işleyecek sayfa da güncel değeri görsün diye önce isteğe yaz.
    request.cookies.set(TRIAL_COOKIE, kayit.trialStartedAt);
    if (kayit.licenseUntil) request.cookies.set(LICENSE_COOKIE, kayit.licenseUntil);
    else request.cookies.delete(LICENSE_COOKIE);
  }

  const yeni = NextResponse.next({ request });
  for (const c of response.cookies.getAll()) yeni.cookies.set(c);
  if (kayit) {
    yeni.cookies.set(TRIAL_COOKIE, kayit.trialStartedAt, { ...ayarlar, maxAge: BIR_YIL_SN });
    if (kayit.licenseUntil) {
      yeni.cookies.set(LICENSE_COOKIE, kayit.licenseUntil, { ...ayarlar, maxAge: BIR_YIL_SN });
    } else {
      yeni.cookies.delete(LICENSE_COOKIE);
    }
  }
  yeni.cookies.set(LISANS_SYNC_COOKIE, "1", { ...ayarlar, maxAge: LISANS_SYNC_SN });
  return yeni;
}

export const config = {
  matcher: [
    "/kurucu/:path*",
    "/mukellef/:path*",
    "/smmm/:path*",
    "/ymm/:path*",
    "/kuyumcu/:path*",
    "/dovizci/:path*",
    "/doktor/:path*",
    "/avukat/:path*",
    "/hal/:path*",
    "/oto-kiralama/:path*",
    "/turizm-acentesi/:path*",
    "/oto-tamir/:path*",
  ],
};
