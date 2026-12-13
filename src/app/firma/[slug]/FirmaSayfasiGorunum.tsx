import Link from "next/link";
import { Building2, Globe, Landmark, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { FirmaSayfasiAyari } from "@/lib/firma-sayfasi";
import type { FirmaBilgileriData } from "@/lib/mukellef-store";

const temiz = (s?: string) => (s && s.trim() && s.trim() !== "—" ? s.trim() : "");
const link = (s: string) => (/^https?:\/\//i.test(s) ? s : `https://${s}`);

/** Firma tanıtım sayfasının görünümü (bkz. src/app/firma/[slug]/page.tsx). */
export function FirmaSayfasiGorunum({
  ayar,
  firma,
  logo,
  whatsapp = "",
}: {
  ayar: FirmaSayfasiAyari;
  firma: Partial<FirmaBilgileriData>;
  logo: string;
  /** Uluslararası biçimde WhatsApp numarası (ör. 905320000000) */
  whatsapp?: string;
}) {
  const iletisim = [
    temiz(firma.telefon) && { ikon: Phone, etiket: "Telefon", deger: temiz(firma.telefon), href: `tel:${temiz(firma.telefon).replace(/[^\d+]/g, "")}` },
    temiz(firma.eposta) && { ikon: Mail, etiket: "E-posta", deger: temiz(firma.eposta), href: `mailto:${temiz(firma.eposta)}` },
    temiz(firma.website) && { ikon: Globe, etiket: "Web", deger: temiz(firma.website), href: link(temiz(firma.website)) },
  ].filter(Boolean) as { ikon: typeof Phone; etiket: string; deger: string; href: string }[];

  const sosyal = (
    [
      ["Instagram", firma.instagram],
      ["LinkedIn", firma.linkedin],
      ["Facebook", firma.facebook],
      ["X", firma.x],
    ] as const
  ).filter(([, u]) => temiz(u));

  const adresler = (firma.adresler ?? []).filter((a) => temiz(a.detay));

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10 sm:py-16">
        <section className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card px-6 py-10 text-center">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- kullanıcı logosu (data URL)
            <img src={logo} alt={`${firma.unvan} logosu`} className="max-h-24 max-w-[260px] object-contain" />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Building2 size={30} />
            </span>
          )}
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{firma.unvan}</h1>
          {ayar.hakkimizda ? (
            <p className="max-w-xl whitespace-pre-line text-sm leading-relaxed text-muted-text">{ayar.hakkimizda}</p>
          ) : null}
          {whatsapp ? (
            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Merhaba ${firma.unvan ?? ""}, bilgi almak istiyorum.`)}`}
              target="_blank"
              rel="noreferrer"
              className="mt-1 flex items-center gap-2 rounded-full bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#15803D]"
            >
              <MessageCircle size={16} />
              WhatsApp&apos;tan Yazın
            </a>
          ) : null}
        </section>

        {iletisim.length ? (
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {iletisim.map((i) => (
              <a
                key={i.etiket}
                href={i.href}
                target={i.etiket === "Web" ? "_blank" : undefined}
                rel="noreferrer"
                className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 transition-colors hover:border-primary"
              >
                <i.ikon size={18} className="shrink-0 text-primary" />
                <span className="min-w-0">
                  <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-text">{i.etiket}</span>
                  <span className="block truncate text-sm font-medium text-foreground">{i.deger}</span>
                </span>
              </a>
            ))}
          </section>
        ) : null}

        {adresler.length ? (
          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
            <h2 className="text-sm font-bold text-foreground">Adres{adresler.length > 1 ? "ler" : ""}</h2>
            {adresler.map((a) => (
              <div key={a.id} className="flex items-start gap-3">
                <MapPin size={16} className="mt-0.5 shrink-0 text-primary" />
                <div className="text-sm">
                  {temiz(a.baslik) ? <span className="block font-semibold text-foreground">{a.baslik}</span> : null}
                  <span className="text-muted-text">{a.detay}</span>{" "}
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a.detay)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="whitespace-nowrap text-xs font-semibold text-primary hover:underline"
                  >
                    Haritada aç
                  </a>
                </div>
              </div>
            ))}
          </section>
        ) : null}

        {(ayar.vergiGoster && (temiz(firma.vergiDairesi) || temiz(firma.vergiNo))) || (ayar.bankaGoster && temiz(firma.bankaHesap)) ? (
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {ayar.vergiGoster && (temiz(firma.vergiDairesi) || temiz(firma.vergiNo)) ? (
              <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-card p-5 text-sm">
                <h2 className="text-sm font-bold text-foreground">Vergi Bilgileri</h2>
                {temiz(firma.vergiDairesi) ? <span className="text-muted-text">Vergi Dairesi: {firma.vergiDairesi}</span> : null}
                {temiz(firma.vergiNo) ? <span className="text-muted-text">Vergi No: {firma.vergiNo}</span> : null}
                {temiz(firma.mersisNo) ? <span className="text-muted-text">MERSİS No: {firma.mersisNo}</span> : null}
              </div>
            ) : null}
            {ayar.bankaGoster && temiz(firma.bankaHesap) ? (
              <div className="flex flex-col gap-1.5 rounded-2xl border border-border bg-card p-5 text-sm">
                <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Landmark size={15} className="text-primary" />
                  Banka Bilgileri
                </h2>
                <span className="whitespace-pre-line font-mono text-xs text-muted-text">{firma.bankaHesap}</span>
              </div>
            ) : null}
          </section>
        ) : null}

        {sosyal.length ? (
          <section className="flex flex-wrap justify-center gap-2">
            {sosyal.map(([ad, url]) => (
              <a
                key={ad}
                href={link(temiz(url))}
                target="_blank"
                rel="noreferrer"
                className="rounded-full border border-border bg-card px-4 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
              >
                {ad}
              </a>
            ))}
          </section>
        ) : null}

        <p className="text-center text-[11px] text-muted-text">
          Bu sayfa{" "}
          <Link href="/" className="font-semibold hover:underline">
            gelirler.net
          </Link>{" "}
          ile oluşturuldu.
        </p>
      </div>
    </main>
  );
}
