import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { sifreKoduYenidenGonder, sifreSifirlamaTamamla } from "@/app/actions/sifre";
import { KOD_GECERLILIK_DK } from "@/lib/kayit";

const ERROR_MESSAGES: Record<string, string> = {
  "kod-hatali": "Kod yanlış veya geçersiz. Lütfen kontrol edip tekrar dene.",
  "kod-suresi-doldu": "Kodun süresi doldu. Aşağıdan yeni kod isteyebilirsin.",
  "sifre-kisa": "Yeni şifre en az 8 karakter olmalı.",
  "sifre-uyusmuyor": "Girdiğin şifreler birbiriyle uyuşmuyor.",
  bekle: "Yeni kod istemeden önce lütfen bir dakika bekle.",
  "gonderim-siniri": "En fazla kod gönderim sayısına ulaşıldı. Lütfen baştan başla.",
  "cok-fazla-istek": "Çok fazla deneme yapıldı. Lütfen bir süre sonra tekrar dene.",
  gonderilemedi: "Kod gönderilemedi. Lütfen biraz sonra tekrar dene.",
  tamamlanamadi: "Şifren değiştirilirken bir sorun oluştu. Lütfen tekrar dene.",
};

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, 2)}${"*".repeat(Math.max(name.length - 2, 1))}@${domain}`;
}

export default async function SifreKodPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; yenilendi?: string; kalan?: string }>;
}) {
  const { error, yenilendi, kalan } = await searchParams;
  const raw = (await cookies()).get("gn_sifre_sifirlama")?.value;
  let email = "";
  try {
    email = raw ? String((JSON.parse(raw) as { email?: string }).email ?? "") : "";
  } catch {
    email = "";
  }
  if (!email) redirect("/sifremi-unuttum");

  const kalanDeneme = Number(kalan);
  const hata =
    error && ERROR_MESSAGES[error]
      ? error === "kod-hatali" && kalanDeneme > 0
        ? `${ERROR_MESSAGES[error]} Kalan deneme hakkın: ${kalanDeneme}.`
        : ERROR_MESSAGES[error]
      : null;

  return (
    <div className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-7">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">
            gn
          </div>
          <h1 className="text-lg font-bold text-foreground">Yeni Şifre Belirle</h1>
          <p className="text-sm text-muted-text">
            {maskEmail(email)} adresiyle kayıtlı bir hesap varsa, bu adrese 6 haneli bir kod gönderdik.
            Kod {KOD_GECERLILIK_DK} dakika geçerlidir.
          </p>
        </div>

        {yenilendi === "1" ? (
          <p className="mb-4 rounded-lg bg-success-bg px-3 py-2 text-xs font-medium text-success-text">
            Yeni kod gönderildi.
          </p>
        ) : null}

        {hata ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            {hata}
          </p>
        ) : null}

        <form action={sifreSifirlamaTamamla} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">E-postadaki kod</span>
            <input
              type="text"
              name="kod"
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              placeholder="6 haneli kod"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm tracking-widest outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Yeni şifre</span>
            <input
              type="password"
              name="sifre"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="En az 8 karakter"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Yeni şifre (tekrar)</span>
            <input
              type="password"
              name="sifreTekrar"
              required
              minLength={8}
              autoComplete="new-password"
              placeholder="••••••••"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <button
            type="submit"
            className="mt-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Şifremi Değiştir
          </button>
        </form>

        <form action={sifreKoduYenidenGonder} className="mt-3 text-center">
          <button type="submit" className="text-xs font-medium text-primary hover:underline">
            Kodu yeniden gönder
          </button>
        </form>
        <p className="mt-3 text-center text-[11px] text-muted-text">
          E-posta gelmediyse spam / gereksiz klasörünü de kontrol et.{" "}
          <Link href="/sifremi-unuttum" className="text-primary hover:underline">
            Farklı bir e-posta dene
          </Link>
        </p>
      </div>
    </div>
  );
}
