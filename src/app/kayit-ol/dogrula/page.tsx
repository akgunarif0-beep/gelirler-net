import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Mail, MessageSquare, TriangleAlert } from "lucide-react";
import { verifyRegistration, resendCodes } from "@/app/actions/kayit";
import { PENDING_KAYIT_COOKIE, type PendingKayit } from "@/lib/kayit";

const ERROR_MESSAGES: Record<string, string> = {
  "kod-hatali": "Girdiğin kodlardan biri (veya ikisi) yanlış. Lütfen tekrar dene.",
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
  searchParams: Promise<{ error?: string; yenilendi?: string }>;
}) {
  const { error, yenilendi } = await searchParams;
  const store = await cookies();
  const raw = store.get(PENDING_KAYIT_COOKIE)?.value;
  if (!raw) redirect("/kayit-ol");
  const pending = JSON.parse(raw) as PendingKayit;

  return (
    <div className="flex flex-1 items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-7">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-base font-bold text-white">
            gn
          </div>
          <h1 className="text-lg font-bold text-foreground">Hesabını Doğrula</h1>
          <p className="text-sm text-muted-text">
            {maskEmail(pending.email)} ve {maskPhone(pending.telefon)} numarasına gönderilen kodları gir.
          </p>
        </div>

        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>Demo/Simülasyon:</strong> Gerçek bir e-posta/SMS sağlayıcısı bağlı olmadığından kodlar
            hiçbir yere gönderilmez — test edebilmen için burada gösteriliyor:{" "}
            <strong>E-posta kodu {pending.emailKodu}</strong>, <strong>SMS kodu {pending.smsKodu}</strong>.
          </span>
        </div>

        {yenilendi === "1" ? (
          <p className="mb-4 rounded-lg bg-success-bg px-3 py-2 text-xs font-medium text-success-text">
            Kodlar yenilendi.
          </p>
        ) : null}

        {error && ERROR_MESSAGES[error] ? (
          <p className="mb-4 rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
            {ERROR_MESSAGES[error]}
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
              maxLength={6}
              placeholder="6 haneli kod"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm tracking-widest outline-none focus:border-primary"
            />
          </label>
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
              maxLength={6}
              placeholder="6 haneli kod"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm tracking-widest outline-none focus:border-primary"
            />
          </label>
          <button
            type="submit"
            className="mt-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Doğrula ve Hesabı Etkinleştir
          </button>
        </form>

        <form action={resendCodes} className="mt-3 text-center">
          <button type="submit" className="text-xs font-medium text-primary hover:underline">
            Kodları yeniden gönder
          </button>
        </form>
      </div>
    </div>
  );
}
