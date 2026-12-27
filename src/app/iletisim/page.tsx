import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Clock, LifeBuoy, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { IletisimForm } from "./_components/IletisimForm";
import { HaritaKarti } from "./_components/HaritaKarti";
import { ILETISIM, whatsappLink } from "@/lib/iletisim-bilgileri";
import { SATICI } from "@/lib/yasal-metinler";

export const metadata: Metadata = {
  title: "İletişim | gelirler.net",
  description: `gelirler.net satış ve destek ekibine ulaşın: ${ILETISIM.telefon}, WhatsApp destek hattı, ${ILETISIM.eposta}. Trabzon merkez ofis.`,
};

const KONU_BY_QUERY: Record<string, string> = {
  kurumsal: "Kurumsal plan teklifi",
  baslangic: "Satış / fiyat teklifi",
  profesyonel: "Satış / fiyat teklifi",
  sektor: "Genel soru",
  destek: "Teknik destek",
  kvkk: "KVKK başvurusu",
};

function WhatsappIkon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.77.46 3.45 1.27 4.9L2 22l5.25-1.38a9.96 9.96 0 0 0 4.79 1.22h.01c5.52 0 10-4.48 10-10s-4.48-9.84-10.01-9.84zm0 18.19h-.01a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.11.82.83-3.03-.2-.31a8.19 8.19 0 0 1-1.26-4.35c0-4.53 3.69-8.22 8.24-8.22 2.2 0 4.27.86 5.82 2.42a8.16 8.16 0 0 1 2.41 5.81c0 4.54-3.7 8.18-8.24 8.18zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.04-.38-1.99-1.22-.73-.66-1.23-1.46-1.37-1.71-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43-.14-.01-.31-.01-.48-.01-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08 0 1.23.89 2.42 1.02 2.58.12.17 1.75 2.67 4.24 3.75.59.26 1.06.41 1.42.52.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.14-1.18-.06-.11-.23-.17-.48-.29z" />
    </svg>
  );
}

const SSS = [
  {
    s: "Ne kadar sürede dönüş yapıyorsunuz?",
    c: "WhatsApp ve telefonla çalışma saatleri içinde aynı gün, e-posta ve iletişim formuyla en geç 1 iş günü içinde dönüş yapıyoruz.",
  },
  {
    s: "Mevcut müşteriyim, destek almak için ne yapmalıyım?",
    c: "Panelinizdeki Destek Talepleri ekranından talep açabilirsiniz; talebiniz kayıt altına alınır ve yanıtı hem panelde hem e-postada görürsünüz. Acil durumlar için WhatsApp hattımızı kullanabilirsiniz.",
  },
  {
    s: "Kişisel verilerimle ilgili başvuruyu nasıl yaparım?",
    c: "KVKK kapsamındaki başvurularınızı formda konu olarak “KVKK başvurusu”nu seçerek ya da hesabınıza kayıtlı e-posta adresinizden destek@gelirler.net adresine yazarak iletebilirsiniz; başvurular en geç 30 gün içinde ücretsiz sonuçlandırılır.",
  },
  {
    s: "Kurumsal ya da çok şubeli yapılar için teklif alabilir miyim?",
    c: "Kullanıcı ve şube sayınıza, ihtiyaç duyduğunuz entegrasyonlara göre özel fiyatlandırma hazırlıyoruz. Formda konu olarak “Kurumsal plan teklifi”ni seçmeniz yeterli.",
  },
];

export default async function IletisimPage({ searchParams }: { searchParams: Promise<{ konu?: string }> }) {
  const { konu } = await searchParams;
  const defaultKonu = konu ? KONU_BY_QUERY[konu] : undefined;
  const wa = whatsappLink("Merhaba, gelirler.net hakkında bilgi almak istiyorum.");

  const kartlar = [
    { ikon: <Phone size={20} />, baslik: "Telefon", deger: ILETISIM.telefon, alt: ILETISIM.calismaSaatleri, href: ILETISIM.telefonHref, eylem: "Hemen ara", renk: "bg-[#EFF6FF] text-primary" },
    { ikon: <WhatsappIkon size={20} />, baslik: "WhatsApp Destek", deger: ILETISIM.telefon, alt: "Mesai saatlerinde hızlı yanıt", href: wa, eylem: "Sohbet başlat", renk: "bg-[#E8FBF0] text-[#128C4B]", dis: true },
    { ikon: <Mail size={20} />, baslik: "E-posta", deger: ILETISIM.eposta, alt: "1 iş günü içinde yanıt", href: `mailto:${ILETISIM.eposta}`, eylem: "E-posta gönder", renk: "bg-[#F3EEFF] text-[#6D28D9]" },
    { ikon: <MapPin size={20} />, baslik: "Merkez Ofis", deger: "Ortahisar / Trabzon", alt: "Gazipaşa Mah. Dr. Cemil Bulak Sk. No:7", href: ILETISIM.yolTarifiHref, eylem: "Yol tarifi al", renk: "bg-[#FFF4E5] text-[#C2410C]", dis: true },
  ];

  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      {/* Üst bant */}
      <section className="relative overflow-hidden bg-sidebar px-6 pb-24 pt-14 text-center lg:px-16">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{ backgroundImage: "radial-gradient(#fff 1px, transparent 1px)", backgroundSize: "22px 22px" }}
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-[680px]">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11.5px] font-semibold text-[#CBD5E1]">
            <span className="h-1.5 w-1.5 rounded-full bg-success" /> Destek ekibimiz {ILETISIM.calismaSaatleri.toLocaleLowerCase("tr-TR")} hizmetinizde
          </span>
          <h1 className="mt-4 text-[30px] font-bold leading-tight text-white sm:text-[40px]">Size nasıl yardımcı olabiliriz?</h1>
          <p className="mx-auto mt-3 max-w-[560px] text-[15px] leading-relaxed text-[#94A3B8]">
            Ürün, fiyatlandırma, kurulum ya da teknik destek — ekibimize dilediğiniz kanaldan ulaşın, en hızlı şekilde dönüş yapalım.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a href={wa} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-black/20 transition-colors hover:bg-[#1ebe5b]">
              <WhatsappIkon /> WhatsApp&apos;tan yazın
            </a>
            <a href={ILETISIM.telefonHref} className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10">
              <Phone size={16} /> {ILETISIM.telefon}
            </a>
          </div>
        </div>
      </section>

      {/* İletişim kanalları */}
      <section className="relative z-10 -mt-14 px-6 lg:px-16">
        <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {kartlar.map((k) => (
            <a
              key={k.baslik}
              href={k.href}
              {...(k.dis ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${k.renk}`}>{k.ikon}</span>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-muted-text">{k.baslik}</div>
                <div className="mt-0.5 break-words text-[15px] font-bold text-foreground">{k.deger}</div>
                <div className="text-xs text-muted-text">{k.alt}</div>
              </div>
              <span className="mt-auto text-xs font-semibold text-primary group-hover:underline">{k.eylem} →</span>
            </a>
          ))}
        </div>
      </section>

      {/* Form + harita */}
      <section className="px-6 py-14 lg:px-16">
        <div className="mx-auto grid max-w-[1120px] grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
          <IletisimForm defaultKonu={defaultKonu} />
          <div className="flex flex-col gap-5">
            <HaritaKarti />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-foreground">
                  <Clock size={16} className="text-primary" /> Çalışma saatleri
                </div>
                <dl className="flex flex-col gap-1.5 text-[13px]">
                  <div className="flex justify-between gap-2">
                    <dt className="whitespace-nowrap text-muted-text">Pazartesi – Cuma</dt>
                    <dd className="whitespace-nowrap font-semibold text-foreground">09:00 – 18:00</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="whitespace-nowrap text-muted-text">Cumartesi – Pazar</dt>
                    <dd className="font-semibold text-foreground">Kapalı</dd>
                  </div>
                  <div className="mt-1 text-[11.5px] text-muted-text">Mesai dışında gelen mesajlar ilk iş günü yanıtlanır.</div>
                </dl>
              </div>
              <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
                <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-foreground">
                  <Building2 size={16} className="text-primary" /> Şirket bilgileri
                </div>
                <div className="flex flex-col gap-1 text-[12.5px] leading-relaxed text-muted-text">
                  <span className="font-semibold text-foreground">{SATICI.unvan}</span>
                  <span>
                    {SATICI.vergiDairesi} · {SATICI.vergiNo}
                  </span>
                  <span>{SATICI.adres}</span>
                </div>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-[#BFDBFE] bg-[#EFF6FF] p-5">
              <LifeBuoy size={20} className="mt-0.5 shrink-0 text-primary" />
              <div className="text-[13px] leading-relaxed text-foreground/80">
                <span className="font-semibold text-foreground">Mevcut müşteri misiniz?</span> En hızlı çözüm için panelinizdeki{" "}
                <Link href="/giris" className="font-semibold text-primary hover:underline">
                  Destek Talepleri
                </Link>{" "}
                ekranını kullanın ya da{" "}
                <Link href="/yardim-merkezi" className="font-semibold text-primary hover:underline">
                  Yardım Merkezi
                </Link>
                &apos;ne göz atın.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SSS */}
      <section className="border-t border-border bg-card px-6 py-14 lg:px-16">
        <div className="mx-auto max-w-[820px]">
          <h2 className="text-center text-[24px] font-bold text-foreground">Sık sorulan sorular</h2>
          <div className="mt-7 flex flex-col gap-3">
            {SSS.map((x) => (
              <details key={x.s} className="group rounded-xl border border-border bg-background px-5 py-4 open:shadow-sm">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14.5px] font-semibold text-foreground">
                  {x.s}
                  <span className="text-lg leading-none text-muted-text transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-text">{x.c}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-text">
            <ShieldCheck size={13} /> İletişim formu ile gönderdiğiniz bilgiler yalnızca talebinizi yanıtlamak için kullanılır.
          </p>
        </div>
      </section>

      {/* Sabit WhatsApp düğmesi */}
      <a
        href={wa}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp destek hattı"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-[#25D366] py-3 pl-3.5 pr-4 text-sm font-semibold text-white shadow-xl shadow-black/20 transition-transform hover:scale-105"
      >
        <WhatsappIkon size={20} /> <span className="hidden sm:inline">WhatsApp Destek</span>
      </a>

      <PublicFooter />
    </div>
  );
}
