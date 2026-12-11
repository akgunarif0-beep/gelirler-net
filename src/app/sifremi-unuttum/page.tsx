import Link from "next/link";
import { Mail, MessageSquare } from "lucide-react";
import { sifreSifirlamaBaslat } from "@/app/actions/sifre";
import { isSmsEnabled } from "@/lib/bildirim";

const ERROR_MESSAGES: Record<string, string> = {
  "gecersiz-email": "Lütfen geçerli bir e-posta adresi gir.",
  "gecersiz-telefon": "Lütfen geçerli bir cep telefonu numarası gir (ör. 0532 123 45 67).",
  "birden-fazla-hesap":
    "Bu numara birden fazla hesapta kayıtlı. Lütfen şifreni e-posta adresinle sıfırla.",
  "sms-kapali": "SMS ile sıfırlama şu anda kullanılamıyor. Lütfen e-posta ile dene.",
  "sunucu-yapilandirilmadi": "Şifre sıfırlama şu anda yapılamıyor — lütfen daha sonra tekrar dene.",
  "cok-fazla-istek": "Çok fazla deneme yapıldı. Lütfen bir süre sonra tekrar dene.",
  "cok-fazla-deneme": "Çok fazla yanlış kod girildi. Güvenliğin için lütfen baştan başla.",
  gonderilemedi: "Kod gönderilemedi. Lütfen biraz sonra tekrar dene.",
  "sure-doldu": "Oturumun süresi doldu. Lütfen baştan başla.",
};

const inputClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

export default async function SifremiUnuttumPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; yontem?: string }>;
}) {
  const { error, yontem } = await searchParams;
  const sms = isSmsEnabled && yontem === "sms";

  const sekme = (aktif: boolean) =>
    `flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
      aktif ? "bg-card text-foreground shadow-sm" : "text-muted-text hover:text-foreground"
    }`;

  return (
    <div className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-7">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">
            gn
          </div>
          <h1 className="text-lg font-bold text-foreground">Şifremi Unuttum</h1>
          <p className="text-sm text-muted-text">
            {sms
              ? "Hesabına kayıtlı cep telefonu numaranı gir; şifreni sıfırlaman için SMS ile bir kod gönderelim."
              : "Hesabının e-posta adresini gir; şifreni sıfırlaman için bir kod gönderelim."}
          </p>
        </div>

        {isSmsEnabled ? (
          <nav className="mb-5 flex gap-1 rounded-lg bg-muted-bg p-1" aria-label="Sıfırlama yöntemi">
            <Link href="/sifremi-unuttum" className={sekme(!sms)} aria-current={!sms ? "page" : undefined}>
              <Mail size={13} /> E-posta ile
            </Link>
            <Link
              href="/sifremi-unuttum?yontem=sms"
              className={sekme(sms)}
              aria-current={sms ? "page" : undefined}
            >
              <MessageSquare size={13} /> SMS ile
            </Link>
          </nav>
        ) : null}

        {error && ERROR_MESSAGES[error] ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            {ERROR_MESSAGES[error]}
          </p>
        ) : null}

        <form action={sifreSifirlamaBaslat} className="flex flex-col gap-3">
          <input type="hidden" name="yontem" value={sms ? "sms" : "email"} />
          {sms ? (
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Cep telefonu</span>
              <input
                type="tel"
                name="telefon"
                required
                autoComplete="tel"
                placeholder="05XX XXX XX XX"
                className={inputClass}
              />
            </label>
          ) : (
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">E-posta</span>
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                placeholder="ornek@ofisiniz.com"
                className={inputClass}
              />
            </label>
          )}
          <button
            type="submit"
            className="mt-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            {sms ? "SMS ile Kod Gönder" : "Kod Gönder"}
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
