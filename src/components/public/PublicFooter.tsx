import Link from "next/link";
import { ILETISIM, whatsappLink } from "@/lib/iletisim-bilgileri";
import { etbisGorunum } from "@/lib/etbis";

const NAV_COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Ürün",
    links: [
      { label: "Özellikler", href: "/ozellikler" },
      { label: "Sektörler", href: "/kategoriler" },
      { label: "Fiyatlandırma", href: "/fiyatlandirma" },
      { label: "SSS", href: "/#sss" },
      { label: "Panele Giriş", href: "/giris" },
    ],
  },
  {
    title: "Destek",
    links: [
      { label: "Yardım Merkezi", href: "/yardim-merkezi" },
      { label: "Güncellemeler", href: "/guncellemeler" },
      { label: "İletişim", href: "/iletisim" },
      { label: "WhatsApp Destek", href: whatsappLink("Merhaba, gelirler.net hakkında bilgi almak istiyorum.") },
    ],
  },
  {
    title: "Şirket",
    links: [
      { label: "Hakkımızda", href: "/hakkimizda" },
      { label: "Farklarımız", href: "/farklarimiz" },
      { label: "Müşteri Yorumları", href: "/musteri-yorumlari" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "Yasal",
    links: [
      { label: "Mesafeli Satış Sözleşmesi", href: "/yasal/mesafeli-satis-sozlesmesi" },
      { label: "İptal ve İade", href: "/yasal/iptal-ve-iade" },
      { label: "Gizlilik Politikası", href: "/yasal/gizlilik-politikasi" },
      { label: "KVKK Aydınlatma", href: "/yasal/kvkk-aydinlatma-metni" },
      { label: "Kullanım Şartları", href: "/yasal/kullanim-sartlari" },
      { label: "Çerez Politikası", href: "/yasal/cerez-politikasi" },
    ],
  },
];

const TRUST_BADGES = ["KVKK Uyumlu", "256-bit SSL", "Günlük Yedekleme"];

const ikon = { width: 13, height: 13, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };

export async function PublicFooter() {
  const etbis = await etbisGorunum().catch(() => null);
  const etbisGoster = Boolean(etbis?.aktif && etbis.gorselVar);

  return (
    <footer className="mt-auto shrink-0 bg-sidebar">
      <div className="mx-auto grid max-w-[1120px] grid-cols-2 gap-x-6 gap-y-8 px-6 py-10 sm:grid-cols-4 lg:grid-cols-[1.6fr_repeat(4,1fr)] lg:px-10">
        <div className="col-span-2 flex flex-col gap-4 sm:col-span-4 lg:col-span-1 lg:max-w-[300px]">
          <div>
            <div className="mb-2.5 flex items-center gap-2">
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
            <p className="text-[12.5px] leading-relaxed text-[#94A3B8]">SMMM ofisleri ve sektörel işletmeler için tek panelden ekosistem yönetimi.</p>
          </div>
          <address className="flex flex-col gap-1.5 text-[12.5px] not-italic leading-snug text-[#94A3B8]">
            <a href={ILETISIM.telefonHref} className="flex items-center gap-2 font-semibold text-[#CBD5E1] transition-colors hover:text-white">
              <svg {...ikon}>
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z" />
              </svg>
              {ILETISIM.telefon}
            </a>
            <a href={`mailto:${ILETISIM.eposta}`} className="flex items-center gap-2 transition-colors hover:text-white">
              <svg {...ikon}>
                <rect x="2" y="4" width="20" height="16" rx="2" />
                <path d="m22 7-10 6L2 7" />
              </svg>
              {ILETISIM.eposta}
            </a>
            <a href={ILETISIM.haritaHref} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 transition-colors hover:text-white">
              <svg {...ikon} className="mt-0.5 shrink-0">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{ILETISIM.adres}</span>
            </a>
          </address>
        </div>

        {NAV_COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <div className="mb-3 text-[11.5px] font-bold uppercase tracking-[0.6px] text-[#64748B]">{col.title}</div>
            <div className="flex flex-col gap-2 text-[13px]">
              {col.links.map((link) => (
                link.href.startsWith("http") ? (
                  <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer" className="text-[#94A3B8] transition-colors hover:text-white">
                    {link.label}
                  </a>
                ) : (
                  <Link key={link.label} href={link.href} className="text-[#94A3B8] transition-colors hover:text-white">
                    {link.label}
                  </Link>
                )
              ))}
            </div>
          </nav>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1120px] flex-col items-center gap-3 px-6 py-4 text-center lg:flex-row lg:justify-between lg:px-10 lg:text-left">
          <div className="text-[12px] text-[#64748B]">
            © 2026 gelirler.net · Tüm hakları saklıdır. gelirler.net,{" "}
            <a href="https://akgun.io/" className="font-semibold text-[#CBD5E1] transition-colors hover:text-white">
              Akgun.io
            </a>{" "}
            Teknoloji ve Sanayi A.Ş iştirakidir.
          </div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] font-medium text-[#64748B]">
              {TRUST_BADGES.map((badge, i) => (
                <span key={badge} className="flex items-center gap-3">
                  {i !== 0 ? <span className="text-white/15">·</span> : null}
                  {badge}
                </span>
              ))}
            </div>
            {etbisGoster && etbis ? (
              <a
                href={etbis.link || undefined}
                target="_blank"
                rel="noopener noreferrer"
                title="ETBİS'e kayıtlıdır — doğrulamak için tıklayın"
                className="block shrink-0 overflow-hidden rounded-md bg-white p-1"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/etbis-logo?v=${etbis.surum}`} alt="ETBİS kayıt doğrulama QR kodu" width={56} height={67} className="h-[67px] w-[56px] object-contain" />
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </footer>
  );
}
