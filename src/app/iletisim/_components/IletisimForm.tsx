"use client";

import { useState } from "react";
import { Loader2, Send } from "lucide-react";

const KONU_OPTIONS = [
  "Genel soru",
  "Başlangıç planı",
  "Profesyonel plan",
  "Kurumsal plan teklifi",
  "Sektörel panel bilgisi",
  "Teknik destek",
];

export function IletisimForm({ defaultKonu }: { defaultKonu?: string }) {
  const [form, setForm] = useState({
    adSoyad: "",
    sirket: "",
    eposta: "",
    telefon: "",
    konu: defaultKonu && KONU_OPTIONS.includes(defaultKonu) ? defaultKonu : KONU_OPTIONS[0],
    mesaj: "",
  });
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [gonderildi, setGonderildi] = useState(false);

  const valid =
    form.adSoyad.trim().length > 1 &&
    /\S+@\S+\.\S+/.test(form.eposta) &&
    form.mesaj.trim().length > 4;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || gonderiliyor) return;
    setGonderiliyor(true);
    // Bu demo ortamda gerçek bir e-posta/CRM entegrasyonu yoktur;
    // form gönderimi kısa bir gecikmeyle simüle edilir.
    setTimeout(() => {
      setGonderiliyor(false);
      setGonderildi(true);
    }, 900);
  };

  if (gonderildi) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-8 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-bg text-success-text">
          <Send size={20} />
        </div>
        <h2 className="text-base font-bold text-foreground">Mesajınız alındı</h2>
        <p className="text-sm text-muted-text">
          Satış ekibimiz en kısa sürede (ortalama 1 iş günü içinde){" "}
          <strong className="text-foreground">{form.eposta}</strong> adresine
          dönüş yapacak.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Ad Soyad</span>
          <input
            value={form.adSoyad}
            onChange={(e) => setForm((p) => ({ ...p, adSoyad: e.target.value }))}
            required
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Şirket (opsiyonel)</span>
          <input
            value={form.sirket}
            onChange={(e) => setForm((p) => ({ ...p, sirket: e.target.value }))}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">E-posta</span>
          <input
            type="email"
            value={form.eposta}
            onChange={(e) => setForm((p) => ({ ...p, eposta: e.target.value }))}
            required
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Telefon (opsiyonel)</span>
          <input
            value={form.telefon}
            onChange={(e) => setForm((p) => ({ ...p, telefon: e.target.value }))}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Konu</span>
        <select
          value={form.konu}
          onChange={(e) => setForm((p) => ({ ...p, konu: e.target.value }))}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        >
          {KONU_OPTIONS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Mesajınız</span>
        <textarea
          value={form.mesaj}
          onChange={(e) => setForm((p) => ({ ...p, mesaj: e.target.value }))}
          required
          rows={4}
          className="resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      </label>
      <button
        type="submit"
        disabled={!valid || gonderiliyor}
        className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {gonderiliyor ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
        Gönder
      </button>
    </form>
  );
}
