import Link from "next/link";
import { login } from "@/app/actions/auth";

const GIRIS_ERROR_MESSAGES: Record<string, string> = {
  "eksik-bilgi": "Lütfen e-posta ve şifreni gir.",
  "gecersiz-giris": "E-posta veya şifre hatalı.",
  "hesap-pasif": "Hesabın geçici olarak kullanıma kapatıldı. Bilgi için destek@gelirler.net adresine yazabilirsin.",
  "hesap-onay-bekliyor": "Hesabın inceleniyor; onaylandığında e-posta ile bilgilendirileceksin.",
  "kayit-bulunamadi": "Hesabınla ilgili bir sorun oluştu — lütfen destek ile iletişime geç.",
  "hesap-zaten-var": "Bu e-posta ile zaten bir hesap var — şimdi giriş yapabilirsin.",
  "sunucu-yapilandirilmadi": "Giriş şu anda yapılamıyor — lütfen daha sonra tekrar dene.",
};

export default async function GirisPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; kayit?: string; sifre?: string; sonra?: string }>;
}) {
  const { error, kayit, sifre, sonra } = await searchParams;
  // Yalnızca site içi adresler (bkz. actions/auth.ts guvenliDonus)
  const donus = sonra && /^\/(?![\/\\])/.test(sonra) && sonra.length <= 200 ? sonra : "";

  return (
    <div className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-7">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">
            gn
          </div>
          <h1 className="text-lg font-bold text-foreground">gelirler.net&apos;e Giriş</h1>
          <p className="text-sm text-muted-text">
            Hesabınla devam et, ardından panelini seç.
          </p>
        </div>

        {error && GIRIS_ERROR_MESSAGES[error] ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            {GIRIS_ERROR_MESSAGES[error]}
          </p>
        ) : null}

        {kayit === "basarili" ? (
          <p className="mb-4 rounded-lg bg-success-bg px-3 py-2 text-xs font-medium text-success-text">
            Hesabınız doğrulandı — şimdi giriş yapabilirsin. İlk girişinle birlikte 7 günlük deneme
            hesabın başlayacak.
          </p>
        ) : null}

        {sifre === "yenilendi" ? (
          <p className="mb-4 rounded-lg bg-success-bg px-3 py-2 text-xs font-medium text-success-text">
            Şifren değiştirildi — yeni şifrenle giriş yapabilirsin.
          </p>
        ) : null}

        {donus.startsWith("/odeme") ? (
          <p className="mb-4 rounded-lg bg-[#EFF6FF] px-3 py-2 text-xs font-medium text-primary">
            Ödemeye devam etmek için hesabınla giriş yap.
          </p>
        ) : null}

        <form action={login} className="flex flex-col gap-3">
          {donus ? <input type="hidden" name="sonra" value={donus} /> : null}
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">E-posta</span>
            <input
              type="email"
              name="email"
              required
              placeholder="ornek@ofisiniz.com"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="flex items-center justify-between font-medium text-foreground">
              Şifre
              <Link href="/sifremi-unuttum" className="text-xs font-medium text-primary hover:underline">
                Şifremi unuttum
              </Link>
            </span>
            <input
              type="password"
              name="password"
              required
              placeholder="••••••••"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <button
            type="submit"
            className="mt-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Giriş Yap
          </button>
        </form>

        <div className="mt-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-border" />
          <span className="text-[11px] font-medium text-muted-text">veya</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <Link
          href="/kayit-ol"
          className="mt-4 flex items-center justify-center rounded-lg border border-primary px-4 py-2.5 text-sm font-semibold text-primary transition-colors hover:bg-[#EFF6FF]"
        >
          Kayıt Ol
        </Link>

        <p className="mt-5 text-center text-xs text-muted-text">
          <Link href="/" className="font-medium text-primary hover:underline">
            Ana sayfaya dön
          </Link>
        </p>
      </div>
    </div>
  );
}
