import Link from "next/link";
import { sifreSifirlamaBaslat } from "@/app/actions/sifre";

const ERROR_MESSAGES: Record<string, string> = {
  "gecersiz-email": "Lütfen geçerli bir e-posta adresi gir.",
  "sunucu-yapilandirilmadi": "Şifre sıfırlama şu anda yapılamıyor — lütfen daha sonra tekrar dene.",
  "cok-fazla-istek": "Çok fazla deneme yapıldı. Lütfen bir süre sonra tekrar dene.",
  "cok-fazla-deneme": "Çok fazla yanlış kod girildi. Güvenliğin için lütfen baştan başla.",
  gonderilemedi: "Kod gönderilemedi. Lütfen biraz sonra tekrar dene.",
  "sure-doldu": "Oturumun süresi doldu. Lütfen baştan başla.",
};

export default async function SifremiUnuttumPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-7">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">
            gn
          </div>
          <h1 className="text-lg font-bold text-foreground">Şifremi Unuttum</h1>
          <p className="text-sm text-muted-text">
            Hesabının e-posta adresini gir; şifreni sıfırlaman için bir kod gönderelim.
          </p>
        </div>

        {error && ERROR_MESSAGES[error] ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            {ERROR_MESSAGES[error]}
          </p>
        ) : null}

        <form action={sifreSifirlamaBaslat} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">E-posta</span>
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="ornek@ofisiniz.com"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <button
            type="submit"
            className="mt-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Kod Gönder
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-muted-text">
          Şifreni hatırladın mı?{" "}
          <Link href="/giris" className="font-medium text-primary hover:underline">
            Giriş yap
          </Link>
        </p>
      </div>
    </div>
  );
}
