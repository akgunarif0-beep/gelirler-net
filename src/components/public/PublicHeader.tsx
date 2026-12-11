"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X, ChevronDown } from "lucide-react";
import { SECTORS } from "@/lib/sektorler";

const SEKTOR_LINKS = SECTORS.map((s) => ({
  label: s.name,
  href: `/kategoriler/${s.slug}`,
}));

const OZELLIK_LINKS = [
  { label: "Mükellef & Ekosistem Yönetimi", href: "/ozellikler#mukellef-ekosistem" },
  { label: "Resmi Entegrasyonlar", href: "/ozellikler#entegrasyonlar" },
  { label: "10+ Sektörel Panel", href: "/ozellikler#sektorel-panel" },
  { label: "Raporlama & Analitik", href: "/ozellikler#raporlama" },
  { label: "Görev & Süreç Yönetimi", href: "/ozellikler#gorev-surec" },
  { label: "Güvenlik & Uyumluluk", href: "/ozellikler#guvenlik" },
];

const KURUMSAL_LINKS = [
  { label: "Hakkımızda", href: "/hakkimizda" },
  { label: "Farklarımız", href: "/farklarimiz" },
  { label: "Müşteri Yorumları", href: "/musteri-yorumlari" },
];

const DESTEK_LINKS = [
  { label: "Blog", href: "/blog" },
  { label: "Yardım Merkezi", href: "/yardim-merkezi" },
  { label: "Güncellemeler", href: "/guncellemeler" },
  { label: "Sık Sorulan Sorular", href: "/#sss" },
];

type NavItem =
  | { label: string; href: string; children?: undefined }
  | { label: string; href?: undefined; children: { label: string; href: string }[] };

const NAV_ITEMS: NavItem[] = [
  { label: "Sektörler", children: SEKTOR_LINKS },
  { label: "Özellikler", children: OZELLIK_LINKS },
  { label: "Nasıl Çalışır", href: "/#nasil-calisir" },
  { label: "Fiyatlandırma", href: "/fiyatlandirma" },
  { label: "Kurumsal", children: KURUMSAL_LINKS },
  { label: "Destek", children: DESTEK_LINKS },
  { label: "İletişim", href: "/iletisim" },
];

function DesktopDropdown({
  label,
  items,
}: {
  label: string;
  items: { label: string; href: string }[];
}) {
  // "Sektörler" has 11 entries — render as a two-column grid; others as a single column list.
  const isWide = items.length > 6;

  return (
    <div className="group relative flex h-full items-center">
      <button
        type="button"
        className="flex items-center gap-1 text-[15px] font-medium text-[#334155] transition-colors hover:text-primary"
      >
        {label}
        <ChevronDown
          size={15}
          className="transition-transform duration-150 group-hover:rotate-180"
        />
      </button>

      <div
        className={
          "invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 opacity-0 transition-opacity duration-150 group-hover:visible group-hover:opacity-100"
        }
      >
        <div
          className={
            "rounded-2xl border border-border bg-card p-4 shadow-[0_20px_40px_-16px_rgba(15,23,42,0.28)] " +
            (isWide ? "grid w-[560px] grid-cols-2 gap-x-6 gap-y-0.5" : "flex w-[320px] flex-col gap-0.5")
          }
        >
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2.5 text-[14.5px] font-medium text-[#334155] transition-colors hover:bg-muted-bg hover:text-primary"
            >
              {item.label}
            </Link>
          ))}
          {label === "Sektörler" ? (
            <Link
              href="/kategoriler"
              className="col-span-2 mt-1.5 rounded-lg border-t border-border px-3 pt-3 pb-1 text-[14px] font-semibold text-primary hover:text-[#1B3696]"
            >
              Tüm sektörleri gör →
            </Link>
          ) : null}
          {label === "Özellikler" ? (
            <Link
              href="/ozellikler"
              className="mt-1.5 rounded-lg border-t border-border px-3 pt-3 pb-1 text-[14px] font-semibold text-primary hover:text-[#1B3696]"
            >
              Tüm özellikleri gör →
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function MobileAccordionItem({
  label,
  items,
  onNavigate,
}: {
  label: string;
  items: { label: string; href: string }[];
  onNavigate: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border-b border-border last:border-b-0">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-[15px] font-medium text-[#334155] transition-colors hover:bg-muted-bg hover:text-primary"
        aria-expanded={expanded}
      >
        {label}
        <ChevronDown
          size={16}
          className={"transition-transform duration-150" + (expanded ? " rotate-180" : "")}
        />
      </button>
      {expanded ? (
        <div className="flex flex-col gap-0.5 pb-2 pl-5">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className="rounded-lg px-3 py-2 text-[14px] text-muted-text transition-colors hover:bg-muted-bg hover:text-primary"
            >
              {item.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function PublicHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 shrink-0 border-b border-border bg-card">
      <div className="flex h-[76px] items-center justify-between px-5 sm:px-8 lg:px-16">
        <Link
          href="/"
          className="flex items-center gap-2.5"
          onClick={() => setOpen(false)}
        >
          <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-primary">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
              <polyline points="17 6 23 6 23 12"></polyline>
            </svg>
          </div>
          <span className="text-[19px] font-bold text-foreground">
            gelirler<span className="text-success">.net</span>
          </span>
        </Link>

        <nav className="hidden h-full items-center gap-7 md:flex">
          {NAV_ITEMS.map((item) =>
            item.children ? (
              <DesktopDropdown key={item.label} label={item.label} items={item.children} />
            ) : (
              <Link
                key={item.href}
                href={item.href}
                className="text-[15px] font-medium text-[#334155] transition-colors hover:text-primary"
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        <div className="hidden items-center gap-5 md:flex">
          <Link
            href="/giris"
            className="text-[15px] font-semibold text-[#334155] transition-colors hover:text-primary"
          >
            Giriş Yap
          </Link>
          <Link
            href="/kayit-ol"
            className="rounded-[10px] bg-primary px-[22px] py-[11px] text-[15px] font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Ücretsiz Başla
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted-bg md:hidden"
          aria-label={open ? "Menüyü kapat" : "Menüyü aç"}
          aria-expanded={open}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open ? (
        <div className="absolute inset-x-0 top-full z-40 max-h-[calc(100vh-76px)] overflow-y-auto border-b border-border bg-card px-5 pb-5 pt-2 shadow-[0_16px_32px_-16px_rgba(15,23,42,0.25)] sm:px-8 md:hidden">
          <nav className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) =>
              item.children ? (
                <MobileAccordionItem
                  key={item.label}
                  label={item.label}
                  items={item.children}
                  onNavigate={() => setOpen(false)}
                />
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2.5 text-[15px] font-medium text-[#334155] transition-colors hover:bg-muted-bg hover:text-primary"
                >
                  {item.label}
                </Link>
              )
            )}
          </nav>
          <div className="mt-3 flex flex-col gap-2.5 border-t border-border pt-3.5">
            <Link
              href="/giris"
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2.5 text-center text-[15px] font-semibold text-[#334155] transition-colors hover:bg-muted-bg"
            >
              Giriş Yap
            </Link>
            <Link
              href="/kayit-ol"
              onClick={() => setOpen(false)}
              className="rounded-[10px] bg-primary px-[22px] py-2.5 text-center text-[15px] font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              Ücretsiz Başla
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
