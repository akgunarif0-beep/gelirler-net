import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Mail, MessageSquare, TriangleAlert } from "lucide-react";
import { verifyRegistration, resendCodes } from "@/app/actions/kayit";
import { KOD_GECERLILIK_DK, PENDING_KAYIT_COOKIE } from "@/lib/kayit";
import { getBekleyen } from "@/lib/kayit-store";
import { isEmailProviderConfigured } from "@/lib/bildirim";

const ERROR_MESSAGES: Record<string, string> = {
  "kod-hatali": "Girdiğin kod yanlış. Lütfen kontrol edip tekrar dene.",
  "kod-suresi-doldu": "Kodun süresi doldu. Aşağıdan yeni kod isteyebilirsin.",
  bekle: "Yeni kod istemeden önce lütfen bir dakika bekle.",
  "gonderim-siniri": "Bu kayıt için en fazla kod gönderim sayısına ulaşıldı. Lütfen baştan kayıt ol.",
  "cok-fazla-istek": "Çok fazla deneme yapıldı. Lütfen bir süre sonra tekrar dene.",
  gonderilemedi: "Kod gönderilemedi. Lütfen biraz sonra tekrar dene.",
  tamamlanamadi: "Hesabın etkinleştirilirken bir sorun oluştu. Lütfen kodları tekrar gir.",
};

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  if (!domain) return email;
  const visible = name.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(name.length - 2, 1))}@${domain}`;
}

function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return phone;
  return `${"*".repeat(digits.length - 2)}${digits.slice(-2)}`;
}

export default async function KayitDogrulaPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; yenilendi?: string; kalan?: string }>;
}) {
  const { error, yenilendi, kalan } = await searchParams;
  const store = await cookies();
  const kayit = await getBekleyen(store.get(PENDING_KAYIT_COOKIE)?.value);
  if (!kayit) redirect("/kayit-ol?error=sure-doldu");

  const smsVar = Boolean(kayit.smsKodHash);
  const kalanDeneme = Number(kalan);
  const hataMesaji =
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
          <h1 className="text-lg font-bold text-foreground">Hesabını Doğrula</h1>
          <p className="text-sm text-muted-text">
            {smsVar
              ? `${maskEmail(kayit.email)} adresine ve ${maskPhone(kayit.telefon)} numarasına gönderilen kodları gir.`
              : `${maskEmail(kayit.email)} adresine gönderilen kodu gir.`}{" "}
            Kodlar {KOD_GECERLILIK_DK} dakika geçerlidir.
          </p>
        </div>

        {!isEmailProviderConfigured ? (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <TriangleAlert size={15} className="mt-0.5 shrink-0" />
            <span>
              <strong>Geliştirme modu:</strong> E-posta sağlayıcısı bağlı olmadığı için kod gönderilmedi;
              sunucu konsoluna yazıldı.
            </span>
          </div>
        ) : null}

        {yenilendi === "1" ? (
          <p className="mb-4 rounded-lg bg-success-bg px-3 py-2 text-xs font-medium text-success-text">
            Yeni kod gönderildi.
          </p>
        ) : null}

        {hataMesaji ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            {hataMesaji}
          </p>
        ) : null}

        <form action={verifyRegistration} className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="flex items-center gap-1.5 font-medium text-foreground">
              <Mail size={13} />
              E-posta Doğrulama Kodu
            </span>
            <input
              type="text"
              name="emailKodu"
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              placeholder="6 haneli kod"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm tracking-widest outline-none focus:border-primary"
            />
          </label>
          {smsVar ? (
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="flex items-center gap-1.5 font-medium text-foreground">
                <MessageSquare size={13} />
                SMS Doğrulama Kodu
              </span>
              <input
                type="text"
                name="smsKodu"
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="\d{6}"
                maxLength={6}
                placeholder="6 haneli kod"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm tracking-widest outline-none focus:border-primary"
              />
            </label>
          ) : null}
          <button
            type="submit"
            className="mt-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Doğrula ve Hesabı Etkinleştir
          </button>
        </form>

        <form action={resendCodes} className="mt-3 text-center">
          <button type="submit" className="text-xs font-medium text-primary hover:underline">
            {smsVar ? "Kodları yeniden gönder" : "Kodu yeniden gönder"}
          </button>
        </form>
        <p className="mt-3 text-center text-[11px] text-muted-text">
          E-posta gelmediyse spam / gereksiz klasörünü de kontrol et.
        </p>
      </div>
    </div>
  );
}
