"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { iletisimGonder } from "@/app/actions/iletisim";
import { ILETISIM, ILETISIM_KONULARI, whatsappLink } from "@/lib/iletisim-bilgileri";

const girdi =
  "rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/10";

/** Web sitesi iletişim formu — mesaj veritabanına kaydedilir ve destek ekibine e-posta ile iletilir. */
export function IletisimForm({ defaultKonu }: { defaultKonu?: string }) {
  const [form, setForm] = useState({
    adSoyad: "",
    sirket: "",
    eposta: "",
    telefon: "",
    konu: defaultKonu && (ILETISIM_KONULARI as readonly string[]).includes(defaultKonu) ? defaultKonu : ILETISIM_KONULARI[0],
    mesaj: "",
    kvkk: false,
    website: "",
  });
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [gonderildi, setGonderildi] = useState(false);
  const [hata, setHata] = useState("");
  const set = (alan: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((p) => ({ ...p, [alan]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));

  const gecerli = form.adSoyad.trim().length > 1 && /\S+@\S+\.\S+/.test(form.eposta) && form.mesaj.trim().length >= 10 && form.kvkk;

  const gonder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gecerli || gonderiliyor) return;
    setGonderiliyor(true);
    setHata("");
    const r = await iletisimGonder(form).catch(() => ({ ok: false as const, hata: "Bağlantı hatası; lütfen tekrar deneyin." }));
    setGonderiliyor(false);
    if (r.ok) setGonderildi(true);
    else setHata(r.hata);
  };

  if (gonderildi) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-10 text-center shadow-sm">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success-bg text-success-text">
          <CheckCircle2 size={26} />
        </div>
        <h2 className="text-lg font-bold text-foreground">Mesajınız bize ulaştı</h2>
        <p className="max-w-sm text-sm leading-relaxed text-muted-text">
          Teşekkürler {form.adSoyad.split(" ")[0]}. Ekibimiz en geç 1 iş günü içinde <strong className="text-foreground">{form.eposta}</strong> adresine dönüş yapacak.
          Acil durumlar için WhatsApp hattımızdan da yazabilirsiniz.
        </p>
        <a
          href={whatsappLink(`Merhaba, iletişim formundan "${form.konu}" konusunda mesaj gönderdim.`)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 rounded-lg bg-[#25D366] px-4 py-2 text-sm font-semibold text-white hover:bg-[#1ebe5b]"
        >
          WhatsApp&apos;tan yaz
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={gonder} className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
      <div>
        <h2 className="text-lg font-bold text-foreground">Bize yazın</h2>
        <p className="mt-0.5 text-sm text-muted-text">Formu doldurun, ilgili uzmanımız en geç 1 iş günü içinde dönüş yapsın.</p>
      </div>
      {/* Bot tuzağı — ekranda görünmez */}
      <input type="text" name="website" value={form.website} onChange={set("website")} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">
            Ad Soyad <span className="text-destructive">*</span>
          </span>
          <input value={form.adSoyad} onChange={set("adSoyad")} required maxLength={120} autoComplete="name" className={girdi} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Firma / Ofis</span>
          <input value={form.sirket} onChange={set("sirket")} maxLength={160} autoComplete="organization" className={girdi} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">
            E-posta <span className="text-destructive">*</span>
          </span>
          <input type="email" value={form.eposta} onChange={set("eposta")} required maxLength={254} autoComplete="email" className={girdi} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Telefon</span>
          <input type="tel" value={form.telefon} onChange={set("telefon")} maxLength={24} autoComplete="tel" placeholder="05XX XXX XX XX" className={girdi} />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">Konu</span>
        <select value={form.konu} onChange={set("konu")} className={girdi}>
          {ILETISIM_KONULARI.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium text-foreground">
          Mesajınız <span className="text-destructive">*</span>
        </span>
        <textarea value={form.mesaj} onChange={set("mesaj")} required rows={5} maxLength={4000} className={`${girdi} resize-y`} placeholder="Size nasıl yardımcı olabiliriz?" />
        <span className="self-end text-[11px] text-muted-text">{form.mesaj.length}/4000</span>
      </label>
      <label className="flex items-start gap-2.5 text-[12.5px] leading-relaxed text-muted-text">
        <input type="checkbox" checked={form.kvkk} onChange={set("kvkk")} className="mt-0.5 shrink-0" />
        <span>
          Kişisel verilerimin talebime yanıt verilmesi amacıyla işlenmesine ilişkin{" "}
          <Link href="/yasal/kvkk-aydinlatma-metni" target="_blank" className="font-semibold text-primary hover:underline">
            KVKK Aydınlatma Metni
          </Link>
          &apos;ni okudum.
        </span>
      </label>
      {hata ? <p className="rounded-lg bg-destructive-bg px-3 py-2 text-sm text-destructive-text">{hata}</p> : null}
      <button
        type="submit"
        disabled={!gecerli || gonderiliyor}
        className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {gonderiliyor ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
        {gonderiliyor ? "Gönderiliyor…" : "Mesajı Gönder"}
      </button>
      <p className="text-center text-[11.5px] text-muted-text">
        Dilerseniz doğrudan{" "}
        <a href={`mailto:${ILETISIM.eposta}`} className="font-semibold text-primary hover:underline">
          {ILETISIM.eposta}
        </a>{" "}
        adresine de yazabilirsiniz.
      </p>
    </form>
  );
}
