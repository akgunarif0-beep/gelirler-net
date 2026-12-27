import Link from "next/link";
import { ILETISIM } from "@/lib/iletisim-bilgileri";

const SOCIALS: { label: string; icon: React.ReactNode }[] = [
  {
    label: "LinkedIn",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
        <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.03-1.85-3.03-1.85 0-2.14 1.45-2.14 2.94v5.66H9.36V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45z" />
      </svg>
    ),
  },
  {
    label: "X",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.9 2H22l-7.6 8.68L23.4 22h-7.2l-5.6-7.3L4.3 22H1.2l8.14-9.3L1 2h7.4l5.06 6.7L18.9 2zm-1.26 18h1.77L6.5 3.9H4.6l13.04 16.1z" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    icon: (
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="3" y="3" width="18" height="18" rx="5"></rect>
        <circle cx="12" cy="12" r="4"></circle>
        <circle cx="17.5" cy="6.5" r="1"></circle>
      </svg>
    ),
  },
  {
    label: "YouTube",
    icon: (
      <svg
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <rect x="2" y="5" width="20" height="14" rx="4"></rect>
        <polygon points="10 9 15 12 10 15" fill="currentColor" stroke="none"></polygon>
      </svg>
    ),
  },
];

const NAV_COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Ürün",
    links: [
      { label: "Özellikler", href: "/ozellikler" },
      { label: "Sektörler", href: "/kategoriler" },
      { label: "Fiyatlandırma", href: "/fiyatlandirma" },
      { label: "Panel", href: "/giris" },
      { label: "SSS", href: "/#sss" },
    ],
  },
  {
    title: "Sektörler",
    links: [
      { label: "SMMM", href: "/kategoriler/smmm" },
      { label: "Kuyumcu", href: "/kategoriler/kuyumcu" },
      { label: "Doktor", href: "/kategoriler/doktor" },
      { label: "Avukat", href: "/kategoriler/avukat" },
    ],
  },
  {
    title: "Destek",
    links: [
      { label: "Yardım Merkezi", href: "/yardim-merkezi" },
      { label: "Güncellemeler", href: "/guncellemeler" },
      { label: "WhatsApp Destek", href: "#" },
      { label: "destek@gelirler.net", href: "mailto:destek@gelirler.net" },
      { label: "Sistem Durumu", href: "#" },
    ],
  },
  {
    title: "Şirket",
    links: [
      { label: "Hakkımızda", href: "/hakkimizda" },
      { label: "Farklarımız", href: "/farklarimiz" },
      { label: "Müşteri Yorumları", href: "/musteri-yorumlari" },
      { label: "İletişim", href: "/iletisim" },
      { label: "Blog", href: "/blog" },
      { label: "Kariyer", href: "#" },
    ],
  },
  {
    title: "Yasal",
    links: [
      { label: "Gizlilik Politikası", href: "#" },
      { label: "Kullanım Şartları", href: "#" },
      { label: "KVKK", href: "#" },
      { label: "Çerez Politikası", href: "#" },
    ],
  },
];

const TRUST_BADGES = ["KVKK Uyumlu", "256-bit SSL Şifreleme", "Günlük Yedekleme"];

export function PublicFooter() {
  return (
    <footer className="mt-auto shrink-0 bg-sidebar">
      <div className="mx-auto grid max-w-[1240px] grid-cols-2 gap-x-6 gap-y-10 px-8 py-16 sm:grid-cols-3 lg:grid-cols-[1.3fr_repeat(5,1fr)] lg:gap-x-8 lg:px-16">
        <div className="col-span-2 flex max-w-[300px] flex-col gap-5 sm:col-span-3 lg:col-span-1">
          <div>
            <div className="mb-3.5 flex items-center gap-2">
              <div className="flex h-[26px] w-[26px] items-center justify-center rounded-[7px] bg-primary">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                  <polyline points="17 6 23 6 23 12"></polyline>
                </svg>
              </div>
              <span className="text-base font-bold text-white">
                gelirler<span className="text-success">.net</span>
              </span>
            </div>
            <p className="text-[13px] leading-relaxed text-[#94A3B8]">
              SMMM ofisleri ve sektörel işletmeler için tek panelden ekosistem
              yönetimi.
            </p>
          </div>

          <address className="flex flex-col gap-2 text-[13px] not-italic leading-relaxed text-[#94A3B8]">
            <a href={ILETISIM.telefonHref} className="flex items-center gap-2 font-semibold text-[#CBD5E1] transition-colors hover:text-white">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              {ILETISIM.telefon}
            </a>
            <a href={`mailto:${ILETISIM.eposta}`} className="flex items-center gap-2 transition-colors hover:text-white">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-10 6L2 7" />
              </svg>
              {ILETISIM.eposta}
            </a>
            <a href={ILETISIM.haritaHref} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 transition-colors hover:text-white">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0" aria-hidden="true">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{ILETISIM.adres}</span>
            </a>
          </address>

          <a
            href="#"
            className="flex items-center gap-2.5 rounded-xl border border-[rgba(52,211,153,0.3)] bg-[rgba(5,150,105,0.12)] px-3.5 py-3 no-underline"
          >
            <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#25D366]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#FFFFFF">
                <path d="M12.04 2c-5.52 0-10 4.48-10 10 0 1.77.46 3.45 1.27 4.9L2 22l5.25-1.38a9.96 9.96 0 0 0 4.79 1.22h.01c5.52 0 10-4.48 10-10s-4.48-9.84-10.01-9.84zm0 18.19h-.01a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.11.82.83-3.03-.2-.31a8.19 8.19 0 0 1-1.26-4.35c0-4.53 3.69-8.22 8.24-8.22 2.2 0 4.27.86 5.82 2.42a8.16 8.16 0 0 1 2.41 5.81c0 4.54-3.7 8.18-8.24 8.18zm4.52-6.16c-.25-.12-1.47-.72-1.7-.81-.23-.08-.39-.12-.56.13-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.04-.38-1.99-1.22-.73-.66-1.23-1.46-1.37-1.71-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.85-.2-.48-.41-.42-.56-.43-.14-.01-.31-.01-.48-.01-.17 0-.44.06-.67.31-.23.25-.87.85-.87 2.08 0 1.23.89 2.42 1.02 2.58.12.17 1.75 2.67 4.24 3.75.59.26 1.06.41 1.42.52.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.14-1.18-.06-.11-.23-.17-.48-.29z" />
              </svg>
            </span>
            <span className="flex flex-col">
              <span className="whitespace-nowrap text-[13px] font-bold text-[#6EE7B7]">
                WhatsApp Destek Hattı
              </span>
              <span className="whitespace-nowrap text-[11.5px] text-[#94A3B8]">
                Hafta içi 09:00–18:00 · Ort. 5dk yanıt
              </span>
            </span>
          </a>

          <div className="flex items-center gap-2.5">
            {SOCIALS.map((s) => (
              <a
                key={s.label}
                href="#"
                aria-label={s.label}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 text-[#94A3B8] transition-colors hover:border-white/30 hover:text-white"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        {NAV_COLUMNS.map((col) => (
          <div key={col.title}>
            <div className="mb-4 text-[12px] font-bold uppercase tracking-[0.6px] text-[#64748B]">
              {col.title}
            </div>
            <div className="flex flex-col gap-3 text-[13.5px]">
              {col.links.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="text-[#94A3B8] transition-colors hover:text-white"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1240px] flex-col items-center gap-3 px-8 py-6 text-center lg:flex-row lg:justify-between lg:px-16">
          <div className="text-[12.5px] text-[#64748B]">
            © 2026 gelirler.net · Tüm hakları saklıdır. gelirler.net,{" "}
            <a
              href="https://akgun.io/"
              className="font-semibold text-[#CBD5E1] transition-colors hover:text-white"
            >
              Akgun.io
            </a>{" "}
            Teknoloji ve Sanayi A.Ş iştirakidir.
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11.5px] font-medium text-[#64748B]">
            {TRUST_BADGES.map((badge, i) => (
              <span key={badge} className="flex items-center gap-3">
                {i !== 0 ? <span className="text-white/15">·</span> : null}
                {badge}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
