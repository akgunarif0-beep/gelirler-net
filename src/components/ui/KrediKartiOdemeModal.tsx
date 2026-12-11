"use client";

import { useState } from "react";
import { CreditCard, Loader2, Lock } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

/**
 * Generic (mock) credit-card payment popup — used anywhere in the app that
 * needs to simulate "completing a payment" before crediting something to
 * the account (e.g. kontör packages bought from the Market). There is no
 * real payment gateway wired up in this demo; submitting runs a short
 * simulated processing delay and then calls `onSuccess()`.
 */
export function KrediKartiOdemeModal({
  title,
  summaryLabel,
  amountLabel,
  onClose,
  onSuccess,
}: {
  /** Modal title, e.g. "500 e-Belge Kontör Satın Al" */
  title: string;
  /** One-line description of what's being purchased, e.g. "500 kontör (e-Belge Kontör)" */
  summaryLabel: string;
  /** Formatted total, e.g. "₺260" */
  amountLabel: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [processing, setProcessing] = useState(false);
  const [card, setCard] = useState({ name: "", number: "", expiry: "", cvv: "" });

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

  const valid =
    card.name.trim().length > 2 &&
    card.number.replace(/\s/g, "").length === 16 &&
    /^\d{2}\/\d{2}$/.test(card.expiry) &&
    card.cvv.length >= 3;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || processing) return;
    setProcessing(true);
    // Mock payment processing delay — no real gateway is wired up in this
    // demo (see AKS-disclosed limitation: no GİB/SGK/entegratör access).
    setTimeout(() => {
      onSuccess();
    }, 1100);
  };

  return (
    <Modal title={title} onClose={processing ? () => {} : onClose} maxWidth="max-w-sm">
      <form onSubmit={submit} className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5">
          <span className="text-xs text-muted-text">{summaryLabel}</span>
          <span className="text-sm font-bold text-foreground">{amountLabel}</span>
        </div>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Kart Üzerindeki İsim</span>
          <input
            value={card.name}
            onChange={(e) => setCard((p) => ({ ...p, name: e.target.value }))}
            disabled={processing}
            placeholder="AD SOYAD"
            required
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary disabled:opacity-60"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Kart Numarası</span>
          <div className="relative">
            <input
              value={card.number}
              onChange={(e) => setCard((p) => ({ ...p, number: formatCardNumber(e.target.value) }))}
              disabled={processing}
              placeholder="0000 0000 0000 0000"
              inputMode="numeric"
              required
              className="w-full rounded-lg border border-border bg-background px-3 py-2 pr-9 text-sm outline-none focus:border-primary disabled:opacity-60"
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
              disabled={processing}
              placeholder="AA/YY"
              inputMode="numeric"
              required
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary disabled:opacity-60"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">CVV</span>
            <input
              value={card.cvv}
              onChange={(e) => setCard((p) => ({ ...p, cvv: e.target.value.replace(/\D/g, "").slice(0, 4) }))}
              disabled={processing}
              placeholder="123"
              inputMode="numeric"
              required
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary disabled:opacity-60"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={!valid || processing}
          className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {processing ? (
            <>
              <Loader2 size={15} className="animate-spin" />
              Ödeme işleniyor...
            </>
          ) : (
            <>
              <Lock size={13} />
              Ödemeyi Tamamla
            </>
          )}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-text">
          <Lock size={11} />
          Bu, geliştirme aşaması (mock) bir ödeme ekranıdır — gerçek bir ödeme kuruluşuna bağlı değildir.
        </p>
      </form>
    </Modal>
  );
}
