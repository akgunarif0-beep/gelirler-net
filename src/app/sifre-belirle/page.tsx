import Link from "next/link";
import { sifreLinkiBul } from "@/lib/kurucu-hesap-store";
import { sifreLinkiyleBelirle } from "@/app/actions/sifre-linki";

export const dynamic = "force-dynamic";

const HATALAR: Record<string, string> = {
  "sifre-kisa": "Şifre en az 8 karakter olmalı.",
  "sifre-uyusmuyor": "Girdiğin şifreler birbiriyle uyuşmuyor.",
  "sifre-zayif": "Şifre çok zayıf; harf, rakam ve sembol içeren daha uzun bir şifre seç.",
  "link-gecersiz": "Bu link geçersiz, kullanılmış ya da süresi dolmuş.",
};

function maske(email: string) {
  const [ad, alan] = email.split("@");
  return alan ? `${ad.slice(0, 2)}${"*".repeat(Math.max(ad.length - 2, 1))}@${alan}` : email;
}

export default async function SifreBelirlePage({ searchParams }: { searchParams: Promise<{ t?: string; error?: string }> }) {
  const { t = "", error } = await searchParams;
  const link = await sifreLinkiBul(t);

  return (
    <div className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-7">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">gn</div>
          <h1 className="text-lg font-bold text-foreground">Şifreni Belirle</h1>
          {link ? <p className="text-sm text-muted-text">{maske(link.email)} hesabı için yeni şifreni belirle.</p> : null}
        </div>

        {!link ? (
          <div className="flex flex-col gap-3 text-center">
            <p className="rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">{HATALAR["link-gecersiz"]}</p>
            <Link href="/sifremi-unuttum" className="text-sm font-semibold text-primary hover:underline">
              Yeni şifre sıfırlama kodu iste
            </Link>
          </div>
        ) : (
          <>
            {error && HATALAR[error] ? (
              <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">{HATALAR[error]}</p>
            ) : null}
            <form action={sifreLinkiyleBelirle} className="flex flex-col gap-3">
              <input type="hidden" name="t" value={t} />
              <input type="hidden" name="username" autoComplete="username" value={link.email} readOnly />
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Yeni şifre</span>
                <input type="password" name="sifre" required minLength={8} autoComplete="new-password" placeholder="En az 8 karakter" className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Yeni şifre (tekrar)</span>
                <input type="password" name="sifreTekrar" required minLength={8} autoComplete="new-password" placeholder="••••••••" className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary" />
              </label>
              <button type="submit" className="mt-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]">
                Şifremi Kaydet
              </button>
            </form>
            <p className="mt-3 text-center text-[11px] text-muted-text">Bu link tek kullanımlıktır.</p>
          </>
        )}
      </div>
    </div>
  );
}
