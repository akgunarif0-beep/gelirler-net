"use client";

import { useState } from "react";
import { CreditCard, Loader2, Lock, ShieldCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

/**
 * Halkbank Sanal POS'un gerçek 3D Secure akışını model alan simüle ödeme
 * popup'ı: kart bilgisi girişi -> bankanın 3D Secure doğrulama sayfasına
 * (burada aynı modal içinde, OTP kodu istenerek) yönlendirme -> onay ->
 * sonuç. Hiçbir gerçek ödeme kuruluşuna bağlı değildir; Halkbank'a (veya
 * başka bir bankaya) hiçbir ağ çağrısı yapılmaz, girilen kart/OTP bilgileri
 * hiçbir yere gönderilmez ve saklanmaz.
 */
export function HalkbankSanalPosModal({
  title,
  summaryLabel,
  amountLabel,
  onClose,
  onSuccess,
}: {
  title: string;
  summaryLabel: string;
  amountLabel: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [step, setStep] = useState<"kart" | "3d" | "isleniyor">("kart");
  const [card, setCard] = useState({ name: "", number: "", expiry: "", cvv: "" });
  const [otp, setOtp] = useState("");

  const formatCardNumber = (raw: string) =>
    raw
      .replace(/\D/g, "")
      .slice(0, 16)
      .replace(/(.{4})/g, "$1 ")
      .trim();

  const formatExpiry = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  const cardValid =
    card.name.trim().length > 2 &&
    card.number.replace(/\s/g, "").length === 16 &&
    /^\d{2}\/\d{2}$/.test(card.expiry) &&
    card.cvv.length >= 3;

  const submitCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardValid) return;
    setStep("3d");
  };

  const submitOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.replace(/\D/g, "").length < 6) return;
    setStep("isleniyor");
    setTimeout(() => {
      onSuccess();
    }, 1000);
  };

  return (
    <Modal title={step === "3d" ? "Halkbank 3D Secure" : title} onClose={step === "isleniyor" ? () => {} : onClose} maxWidth="max-w-sm">
      {step === "kart" ? (
        <form onSubmit={submitCard} className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5">
            <span className="text-xs text-muted-text">{summaryLabel}</span>
            <span className="text-sm font-bold text-foreground">{amountLabel}</span>
          </div>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Kart Üzerindeki İsim</span>
            <input
              value={card.name}
              onChange={(e) => setCard((p) => ({ ...p, name: e.target.value }))}
              placeholder="AD SOYAD"
              required
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Kart Numarası</span>
            <div className="relative">
              <input
                value={card.number}
                onChange={(e) => setCard((p) => ({ ...p, number: formatCardNumber(e.target.value) }))}
                placeholder="0000 0000 0000 0000"
                inputMode="numeric"
                required
                className="w-full rounded-lg border border-border bg-background px-3 py-2 pr-9 text-sm outline-none focus:border-primary"
              />
              <CreditCard size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-text" />
            </div>
          </label>

          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Son Kullanma</span>
              <input
                value={card.expiry}
                onChange={(e) => setCard((p) => ({ ...p, expiry: formatExpiry(e.target.value) }))}
                placeholder="AA/YY"
                inputMode="numeric"
                required
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">CVV</span>
              <input
                value={card.cvv}
                onChange={(e) => setCard((p) => ({ ...p, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
                placeholder="123"
                inputMode="numeric"
                required
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={!cardValid}
            className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Lock size={13} />
            Devam Et — 3D Secure
          </button>
          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-text">
            <Lock size={11} />
            Bu, geliştirme aşaması (mock) bir Halkbank Sanal POS ödeme ekranıdır — gerçek bir banka/ödeme
            kuruluşuna bağlı değildir.
          </p>
        </form>
      ) : null}

      {step === "3d" ? (
        <form onSubmit={submitOtp} className="flex flex-col gap-3.5">
          <div className="flex items-center gap-2.5 rounded-lg border border-border bg-background px-3.5 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#004C97]/10 text-[#004C97]">
              <ShieldCheck size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-xs font-bold text-foreground">Halkbank Sanal POS 3D Secure</span>
              <span className="text-[11px] text-muted-text">
                Kartınıza tanımlı telefon numarasına (demo) bir doğrulama kodu gönderildi.
              </span>
            </div>
          </div>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">SMS Doğrulama Kodu</span>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••••"
              inputMode="numeric"
              required
              className="rounded-lg border border-border bg-background px-3 py-2 text-center text-lg font-bold tracking-[0.4em] outline-none focus:border-primary"
            />
            <span className="text-[11px] text-muted-text">Demo ortamında herhangi bir 6 haneli kod kabul edilir.</span>
          </label>
          <button
            type="submit"
            disabled={otp.replace(/\D/g, "").length < 6}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#004C97] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#003b76] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ShieldCheck size={14} />
            Doğrula ve Ödemeyi Tamamla
          </button>
        </form>
      ) : null}

      {step === "isleniyor" ? (
        <div className="flex flex-col items-center gap-3 py-6">
          <Loader2 size={28} className="animate-spin text-primary" />
          <span className="text-sm font-medium text-foreground">Ödeme işleniyor...</span>
        </div>
      ) : null}
    </Modal>
  );
}
