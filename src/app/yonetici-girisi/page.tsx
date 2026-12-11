import { loginAsKurucu } from "@/app/actions/auth";

/**
 * Hidden founder/admin login. Deliberately not linked from PublicHeader,
 * PublicFooter, /giris, or any sector grid — reachable only by direct URL.
 * Submitting drops straight into /kurucu, bypassing the public role picker.
 */
export default async function YoneticiGirisiPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; dakika?: string }>;
}) {
  const { error, dakika } = await searchParams;

  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-sidebar px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[#111C33] p-7">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">
            gn
          </div>
          <h1 className="text-lg font-bold text-white">Yönetici Girişi</h1>
          <p className="text-sm text-[#94A3B8]">
            Bu giriş yalnızca gelirler.net ekibi içindir.
          </p>
        </div>

        {error === "missing-email" ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            Lütfen e-posta adresini gir.
          </p>
        ) : error === "wrong-password" ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            E-posta veya şifre hatalı.
          </p>
        ) : error === "locked" ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            Çok sayıda hatalı deneme nedeniyle hesap geçici olarak kilitlendi.
            Lütfen {dakika ?? "birkaç"} dakika sonra tekrar deneyin.
          </p>
        ) : error === "server-not-configured" ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            Sunucu yapılandırması eksik: KURUCU_ADMIN_PASSWORD ortam değişkeni
            ayarlanmamış.
          </p>
        ) : null}

        <form action={loginAsKurucu} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-white">E-posta</span>
            <input
              type="email"
              name="email"
              required
              placeholder="arif@gelirler.net"
              defaultValue="arif@gelirler.net"
              className="rounded-lg border border-white/15 bg-sidebar px-3 py-2 text-sm text-white outline-none placeholder:text-[#64748B] focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-white">Şifre</span>
            <input
              type="password"
              name="password"
              required
              placeholder="••••••••"
              className="rounded-lg border border-white/15 bg-sidebar px-3 py-2 text-sm text-white outline-none placeholder:text-[#64748B] focus:border-primary"
            />
          </label>
          <button
            type="submit"
            className="mt-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Kurucu Paneline Gir
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-[#64748B]">
          Bu giriş parola ile korunmaktadır; e-posta, uygulamanın geri kalanı
          gibi henüz gerçek bir kullanıcı tablosuna bağlı değildir (demo).
        </p>
      </div>
    </div>
  );
}
