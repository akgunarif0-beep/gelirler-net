import Link from "next/link";
import { cn } from "@/lib/utils";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

/* ---------------------------------------------------------------------- */
/*  Icons (ported 1:1 from the design mockup's inline SVGs)               */
/* ---------------------------------------------------------------------- */

type IconProps = { className?: string };

function IconGrid({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="9"></rect>
      <rect x="14" y="3" width="7" height="5"></rect>
      <rect x="14" y="12" width="7" height="9"></rect>
      <rect x="3" y="16" width="7" height="5"></rect>
    </svg>
  );
}

function IconFileText({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
      <polyline points="14 2 14 8 20 8"></polyline>
      <line x1="8" y1="13" x2="16" y2="13"></line>
      <line x1="8" y1="17" x2="16" y2="17"></line>
    </svg>
  );
}

function IconSearch({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8"></circle>
      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
      <path d="M8 11l2 2 4-4"></path>
    </svg>
  );
}

function IconPin({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
      <circle cx="12" cy="10" r="3"></circle>
    </svg>
  );
}

function IconShare({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="18" cy="5" r="3"></circle>
      <circle cx="6" cy="12" r="3"></circle>
      <circle cx="18" cy="19" r="3"></circle>
      <line x1="8.6" y1="10.5" x2="15.4" y2="6.5"></line>
      <line x1="8.6" y1="13.5" x2="15.4" y2="17.5"></line>
    </svg>
  );
}

function IconMenuLines({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6"></line>
      <line x1="8" y1="12" x2="21" y2="12"></line>
      <line x1="8" y1="18" x2="21" y2="18"></line>
      <line x1="3" y1="6" x2="3.01" y2="6"></line>
      <line x1="3" y1="12" x2="3.01" y2="12"></line>
      <line x1="3" y1="18" x2="3.01" y2="18"></line>
    </svg>
  );
}

function IconImage({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="18" height="18" rx="2"></rect>
      <circle cx="8.5" cy="8.5" r="1.5"></circle>
      <polyline points="21 15 16 10 5 21"></polyline>
    </svg>
  );
}

function IconSettings({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"></circle>
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
    </svg>
  );
}

function IconExternalLink({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
      <polyline points="15 3 21 3 21 9"></polyline>
      <line x1="10" y1="14" x2="21" y2="3"></line>
    </svg>
  );
}

function IconCheck({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  );
}

function IconPlus({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"></line>
      <line x1="5" y1="12" x2="19" y2="12"></line>
    </svg>
  );
}

function IconEdit({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
    </svg>
  );
}

function IconGridSquares({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"></rect>
      <rect x="14" y="3" width="7" height="7"></rect>
      <rect x="3" y="14" width="7" height="7"></rect>
      <rect x="14" y="14" width="7" height="7"></rect>
    </svg>
  );
}

function IconTag({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.59 13.41L13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
      <circle cx="7" cy="7" r="1"></circle>
    </svg>
  );
}

function IconHelpCircle({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"></circle>
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
      <line x1="12" y1="17" x2="12.01" y2="17"></line>
    </svg>
  );
}

function IconPhone({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"></path>
    </svg>
  );
}

function IconCopy({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2"></rect>
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
    </svg>
  );
}

function IconRefresh({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10"></polyline>
      <polyline points="1 20 1 14 7 14"></polyline>
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10"></path>
      <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14"></path>
    </svg>
  );
}

function IconGripDots({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="5" r="1"></circle>
      <circle cx="9" cy="12" r="1"></circle>
      <circle cx="9" cy="19" r="1"></circle>
      <circle cx="15" cy="5" r="1"></circle>
      <circle cx="15" cy="12" r="1"></circle>
      <circle cx="15" cy="19" r="1"></circle>
    </svg>
  );
}

function IconTrash({ className }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
    </svg>
  );
}

/* ---------------------------------------------------------------------- */
/*  Data                                                                  */
/* ---------------------------------------------------------------------- */

const NAV_ITEMS = [
  { label: "Genel Bakış", icon: IconGrid, active: true },
  { label: "Sayfalar", icon: IconFileText, active: false },
  { label: "SEO Ayarları", icon: IconSearch, active: false },
  { label: "GEO / Yerel SEO", icon: IconPin, active: false },
  { label: "Site Haritası", icon: IconShare, active: false },
  { label: "Menü Yönetimi", icon: IconMenuLines, active: false },
  { label: "Medya Kütüphanesi", icon: IconImage, active: false },
  { label: "Ayarlar", icon: IconSettings, active: false },
];

type ScoreTone = "success" | "warning" | "destructive";

function scoreTone(score: number): ScoreTone {
  if (score >= 80) return "success";
  if (score >= 50) return "warning";
  return "destructive";
}

const TONE_CLASSES: Record<ScoreTone, string> = {
  success: "bg-success-bg text-success-text",
  warning: "bg-warning-bg text-warning-text",
  destructive: "bg-destructive-bg text-destructive-text",
};

const PAGES = [
  { name: "Ana Sayfa", url: "/", score: 92, date: "20 Eylül 2026", status: "Yayında" as const, href: "/" },
  { name: "Sektörler", url: "/sektorler", score: 88, date: "18 Eylül 2026", status: "Yayında" as const, href: "/kategoriler" },
  { name: "Özellikler", url: "/ozellikler", score: 81, date: "15 Eylül 2026", status: "Yayında" as const, href: "/ozellikler" },
  { name: "Fiyatlandırma", url: "/fiyatlandirma", score: 76, date: "12 Eylül 2026", status: "Yayında" as const, href: "/fiyatlandirma" },
  { name: "Kategoriler (Sektör Panelleri)", url: "/kategoriler", score: 71, date: "28 Ağustos 2026", status: "Yayında" as const, href: "/kategoriler" },
  { name: "Rol Seçimi", url: "/rol-secimi", score: 58, date: "02 Eylül 2026", status: "Yayında" as const, href: "/rol-secimi" },
  { name: "Giriş Yap", url: "/giris", score: 64, date: "02 Eylül 2026", status: "Yayında" as const, href: "/giris" },
  { name: "SSS (Detay Sayfası)", url: "/sss-detay", score: 40, date: "05 Eylül 2026", status: "Taslak" as const, href: null },
];

const PAGE_SECTIONS = [
  { label: "Hero", icon: IconImage },
  { label: "Sektörler", icon: IconGridSquares },
  { label: "Nasıl Çalışır", icon: IconMenuLines },
  { label: "Fiyatlandırma", icon: IconTag },
  { label: "SSS", icon: IconHelpCircle },
];

const MENU_ITEMS = [
  { label: "Sektörler", anchor: "#sektorler" },
  { label: "Özellikler", anchor: "#ozellikler" },
  { label: "Nasıl Çalışır", anchor: "#nasil-calisir" },
  { label: "Fiyatlandırma", anchor: "#fiyatlandirma" },
  { label: "SSS", anchor: "#sss" },
];

/* ---------------------------------------------------------------------- */
/*  Small shared building blocks                                         */
/* ---------------------------------------------------------------------- */

function Field({
  label,
  count,
  children,
}: {
  label: string;
  count?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-center justify-between text-[11px] font-bold tracking-wide text-foreground/80">
        {label}
        {count ? (
          <span className="text-[10.5px] font-semibold text-muted-text">{count}</span>
        ) : null}
      </span>
      {children}
    </div>
  );
}

function FieldBox({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-background px-3 py-2.5 text-[12.5px] text-foreground",
        className,
      )}
    >
      {children}
    </div>
  );
}

function Chip({
  tone = "default",
  children,
}: {
  tone?: "default" | "muted" | "primary";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-[11px] py-[5px] text-[11.5px] font-semibold",
        tone === "default" && "bg-[#EFF6FF] text-[#1D4ED8]",
        tone === "muted" && "bg-muted-bg text-muted-text",
        tone === "primary" && "bg-primary text-white",
      )}
    >
      {children}
    </span>
  );
}

function IconButton({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg border border-border bg-card">
      {children}
    </div>
  );
}

function SectionCardHeading({
  icon,
  iconBg,
  iconColor,
  title,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  title: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <div
        className={cn("flex h-[26px] w-[26px] items-center justify-center rounded-[7px]", iconBg)}
      >
        <span className={cn("h-[13px] w-[13px]", iconColor)}>{icon}</span>
      </div>
      <span className="text-[13.5px] font-bold text-foreground">{title}</span>
    </div>
  );
}

/* ---------------------------------------------------------------------- */
/*  Page                                                                  */
/* ---------------------------------------------------------------------- */

export default function AdminPage() {
  return (
    <div className="flex flex-1">
      {/* SIDEBAR */}
      <aside className="flex w-64 shrink-0 flex-col bg-sidebar px-3 py-5">
        <div className="mb-[22px] flex items-center gap-2.5 px-2 pt-1">
          <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-primary">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
              <polyline points="17 6 23 6 23 12"></polyline>
            </svg>
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-[14.5px] font-bold text-white">
              gelirler<span className="text-[#34D399]">.net</span>
            </span>
            <span className="text-[10px] font-semibold tracking-[0.4px] text-slate-500">
              SİTE YÖNETİMİ
            </span>
          </div>
        </div>

        <nav className="flex flex-col gap-[3px]">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <a
                key={item.label}
                href="#"
                className={cn(
                  "flex items-center gap-[9px] rounded-lg px-2.5 py-2.5 text-[12.5px] font-semibold transition-colors",
                  item.active
                    ? "bg-primary text-white"
                    : "text-slate-300 hover:bg-sidebar-hover hover:text-white",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="mt-auto flex items-center gap-2.5 border-t border-sidebar-hover pt-4">
          <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-slate-700 text-[12.5px] font-bold text-white">
            AK
          </div>
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-[12.5px] font-semibold text-white">Arif Akgün</span>
            <span className="truncate text-[11px] text-slate-400">Site Yöneticisi</span>
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex flex-1 flex-col overflow-y-auto bg-background">
        {/* TOPBAR */}
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-7">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-semibold text-muted-text">Site Yönetimi</span>
            <span className="text-xs text-border">/</span>
            <span className="text-sm font-bold text-foreground">Genel Bakış</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="flex items-center gap-2 rounded-[9px] border border-border bg-card px-4 py-2.5 text-[12.5px] font-semibold text-foreground/80"
            >
              <IconExternalLink className="h-3.5 w-3.5" />
              Web Sitesini Görüntüle
            </Link>
            <div className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
              AK
            </div>
          </div>
        </header>

        {/* CONTENT */}
        <div className="flex flex-1 flex-col gap-[22px] px-7 pb-12 pt-6">
          <div>
            <h1 className="m-0 text-[22px] font-bold text-foreground">Genel Bakış</h1>
            <p className="mt-1.5 text-[13px] text-muted-text">
              gelirler.net pazarlama sitesinin içerik ve teknik SEO yönetimi — bu panel yalnızca
              site yöneticileri içindir.
            </p>
          </div>

          {/* STAT CARDS */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[14px] border border-border bg-card p-[18px]">
              <div className="mb-2.5 flex items-start justify-between">
                <span className="text-[12.5px] font-semibold text-muted-text">Toplam Sayfa</span>
                <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF]">
                  <IconFileText className="h-3.5 w-3.5 text-primary" />
                </div>
              </div>
              <div className="text-[25px] font-bold text-foreground">8</div>
              <div className="mt-1 text-[11px] text-muted-text">Tümü yayında</div>
            </div>

            <div className="rounded-[14px] border border-border bg-card p-[18px]">
              <div className="mb-2.5 flex items-start justify-between">
                <span className="text-[12.5px] font-semibold text-muted-text">
                  SEO Skoru Ortalaması
                </span>
                <span className="rounded-full bg-success-bg px-2 py-[3px] text-[11px] font-bold text-success-text">
                  +4 puan
                </span>
              </div>
              <div className="text-[25px] font-bold text-foreground">%87</div>
              <div className="mt-1 text-[11px] text-muted-text">Son 30 gün</div>
            </div>

            <div className="rounded-[14px] border border-border bg-card p-[18px]">
              <div className="mb-2.5 flex items-start justify-between">
                <span className="text-[12.5px] font-semibold text-muted-text">
                  Sitemap Durumu
                </span>
                <span className="rounded-full bg-success-bg px-2 py-[3px] text-[11px] font-bold text-success-text">
                  Güncel
                </span>
              </div>
              <div className="text-[20px] font-bold text-foreground">sitemap.xml</div>
              <div className="mt-1 text-[11px] text-muted-text">Son güncelleme: 3 saat önce</div>
            </div>

            <div className="rounded-[14px] border border-border bg-card p-[18px]">
              <div className="mb-2.5 flex items-start justify-between">
                <span className="text-[12.5px] font-semibold text-muted-text">
                  İndekslenen Sayfa
                </span>
                <div className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-lg bg-success-bg">
                  <IconCheck className="h-3.5 w-3.5 text-success" />
                </div>
              </div>
              <div className="text-[25px] font-bold text-foreground">8/8</div>
              <div className="mt-1 text-[11px] text-muted-text">Google Search Console</div>
            </div>
          </div>

          {/* SAYFALAR TABLOSU */}
          <div className="rounded-[14px] border border-border bg-card py-5">
            <div className="mb-3.5 flex items-center justify-between px-5">
              <span className="text-sm font-bold text-foreground">Sayfalar</span>
              <button
                type="button"
                className="flex items-center gap-2 rounded-lg bg-primary px-3.5 py-2.5 text-xs font-semibold text-white"
              >
                <IconPlus className="h-[13px] w-[13px]" />
                Yeni Sayfa Ekle
              </button>
            </div>
            <YatayKaydirma>
              <table className="w-full min-w-[640px] border-collapse">
                <thead>
                  <tr>
                    <th className="px-3 pb-2.5 pl-5 text-left text-[11px] font-bold tracking-wide text-muted-text">
                      SAYFA ADI
                    </th>
                    <th className="px-3 pb-2.5 text-left text-[11px] font-bold tracking-wide text-muted-text">
                      URL
                    </th>
                    <th className="px-3 pb-2.5 text-left text-[11px] font-bold tracking-wide text-muted-text">
                      SEO SKORU
                    </th>
                    <th className="px-3 pb-2.5 text-left text-[11px] font-bold tracking-wide text-muted-text">
                      SON DÜZENLEME
                    </th>
                    <th className="px-3 pb-2.5 text-left text-[11px] font-bold tracking-wide text-muted-text">
                      DURUM
                    </th>
                    <th className="px-3 pb-2.5 pr-5" />
                  </tr>
                </thead>
                <tbody>
                  {PAGES.map((page, i) => (
                    <tr
                      key={page.name}
                      className={cn("border-t border-border", i === 0 && "bg-background")}
                    >
                      <td className="px-3 py-3 pl-5 text-[12.5px] font-semibold text-foreground">
                        {page.href ? (
                          <Link href={page.href} className="text-foreground hover:text-primary">
                            {page.name}
                          </Link>
                        ) : (
                          page.name
                        )}
                      </td>
                      <td className="px-3 py-3 text-[12.5px] text-muted-text">{page.url}</td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[11px] font-bold",
                            TONE_CLASSES[scoreTone(page.score)],
                          )}
                        >
                          {page.score}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-[12.5px] text-foreground/80">{page.date}</td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[11px] font-bold",
                            page.status === "Yayında"
                              ? "bg-success-bg text-success-text"
                              : "bg-muted-bg text-muted-text",
                          )}
                        >
                          {page.status}
                        </span>
                      </td>
                      <td className="px-3 py-3 pr-5 text-right">
                        <span className="text-xs font-bold text-primary">Düzenle →</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </YatayKaydirma>
          </div>

          {/* SAYFA DÜZENLE PANELİ */}
          <div className="rounded-[14px] border border-border bg-card p-6">
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="m-0 text-[17px] font-bold text-foreground">
                  Sayfa Düzenle: Ana Sayfa
                </h2>
                <Chip tone="muted">/</Chip>
                <span className="rounded-full bg-success-bg px-2.5 py-1 text-[11px] font-bold text-success-text">
                  SEO Skoru: 92
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  className="rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs font-semibold text-foreground/80"
                >
                  Önizle
                </button>
                <button
                  type="button"
                  className="rounded-lg bg-primary px-4 py-2.5 text-xs font-semibold text-white"
                >
                  Değişiklikleri Kaydet
                </button>
              </div>
            </div>
            <p className="mb-5 text-xs text-muted-text">
              Bu sayfa üzerinde bir satıra tıklanmış gibi düzenleme görünümü aşağıda gösterilir.
            </p>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_1.35fr]">
              {/* LEFT: İÇERİK */}
              <div className="flex flex-col gap-4 rounded-[14px] border border-border bg-card p-5">
                <span className="text-[11.5px] font-bold tracking-[0.4px] text-muted-text">
                  İÇERİK
                </span>

                <Field label="Sayfa Başlığı (H1)">
                  <FieldBox>Ofisinizi ve tüm ekosisteminizi tek panelden yönetin.</FieldBox>
                </Field>

                <Field label="Meta / OG Görseli">
                  <div className="flex h-[150px] w-full flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-[#BFDBFE] bg-[#EFF6FF]">
                    <IconImage className="h-6 w-6 text-primary" />
                    <span className="text-[11px] font-semibold text-[#1D4ED8]">
                      og-image-anasayfa.jpg · 1200×630
                    </span>
                  </div>
                </Field>

                <Field label="Sayfa Bölümleri">
                  <div className="flex flex-col gap-2">
                    {PAGE_SECTIONS.map((section) => {
                      const Icon = section.icon;
                      return (
                        <div
                          key={section.label}
                          className="flex items-center gap-3 rounded-[10px] bg-background px-3 py-[11px]"
                        >
                          <IconButton>
                            <Icon className="h-3.5 w-3.5 text-primary" />
                          </IconButton>
                          <span className="flex-1 text-[12.5px] font-semibold text-foreground">
                            {section.label}
                          </span>
                          <IconButton>
                            <IconEdit className="h-[13px] w-[13px] text-muted-text" />
                          </IconButton>
                        </div>
                      );
                    })}
                  </div>
                </Field>
              </div>

              {/* RIGHT: SEO / GEO / SITEMAP STACK */}
              <div className="flex flex-col gap-4">
                {/* SEO CARD */}
                <div className="flex flex-col gap-3.5 rounded-[14px] border border-border bg-card p-5">
                  <SectionCardHeading
                    icon={<IconSearch className="h-full w-full" />}
                    iconBg="bg-[#EFF6FF]"
                    iconColor="text-primary"
                    title="SEO Ayarları"
                  />

                  <Field label="Sayfa Başlığı (title tag)" count="54/60">
                    <FieldBox>gelirler.net | SMMM ve Sektörel İşletmeler için Panel</FieldBox>
                  </Field>

                  <Field label="Meta Açıklama" count="148/160">
                    <FieldBox className="leading-relaxed">
                      SMMM ofisleri ve sektörel işletmeler için mükellef yönetimi, SGK, e-fatura
                      ve e-beyanname süreçlerini tek panelden yönetin. 14 gün ücretsiz deneyin.
                    </FieldBox>
                  </Field>

                  <Field label="Anahtar Kelimeler">
                    <div className="flex flex-wrap gap-[7px]">
                      <Chip>SMMM yazılımı</Chip>
                      <Chip>muhasebe programı</Chip>
                      <Chip>mükellef takip</Chip>
                      <Chip tone="muted">+ Ekle</Chip>
                    </div>
                  </Field>

                  <Field label="Canonical URL">
                    <FieldBox className="text-primary">https://gelirler.net/</FieldBox>
                  </Field>

                  <Field label="Open Graph Görsel Önizlemesi">
                    <div className="overflow-hidden rounded-[10px] border border-border">
                      <div className="flex h-20 items-center justify-center bg-[#DBEAFE]">
                        <IconImage className="h-[18px] w-[18px] text-primary" />
                      </div>
                      <div className="bg-background px-3 py-2.5">
                        <div className="text-[11px] uppercase text-muted-text">gelirler.net</div>
                        <div className="mt-0.5 text-[12.5px] font-bold text-foreground">
                          gelirler.net | SMMM ve Sektörel İşletmeler için Panel
                        </div>
                      </div>
                    </div>
                  </Field>

                  <Field label="Robots Direktifi">
                    <div className="inline-flex w-fit overflow-hidden rounded-lg border border-border">
                      <span className="bg-success-bg px-4 py-2 text-xs font-bold text-success-text">
                        Index
                      </span>
                      <span className="px-4 py-2 text-xs font-semibold text-muted-text">
                        Noindex
                      </span>
                    </div>
                  </Field>
                </div>

                {/* GEO CARD */}
                <div className="flex flex-col gap-3.5 rounded-[14px] border border-border bg-card p-5">
                  <SectionCardHeading
                    icon={<IconPin className="h-full w-full" />}
                    iconBg="bg-success-bg"
                    iconColor="text-success"
                    title="GEO / Yerel SEO"
                  />
                  <p className="-mt-1.5 text-[11px] leading-relaxed text-muted-text">
                    Bu bilgiler Google Haritalar, &quot;yakınımdaki&quot; aramalar ve yapay zekâ
                    arama motorlarında (GEO) yerel görünürlüğü besler.
                  </p>

                  <Field label="İşletme Adı">
                    <FieldBox>gelirler.net Teknoloji A.Ş.</FieldBox>
                  </Field>

                  <Field label="Adres">
                    <FieldBox>Maslak Mah. Büyükdere Cad. No:255, Sarıyer / İstanbul</FieldBox>
                  </Field>

                  <Field label="Hizmet Bölgesi">
                    <div className="flex flex-wrap gap-[7px]">
                      <Chip>İstanbul</Chip>
                      <Chip>Ankara</Chip>
                      <Chip>İzmir</Chip>
                      <Chip tone="primary">Tüm Türkiye</Chip>
                    </div>
                  </Field>

                  <Field label="Google İşletme Profili Bağlantısı">
                    <div className="flex items-center gap-2">
                      <FieldBox className="flex-1 text-primary">
                        g.co/kgs/gelirlernet-tr
                      </FieldBox>
                      <span className="shrink-0 rounded-full bg-success-bg px-2.5 py-1 text-[11px] font-bold text-success-text">
                        Doğrulandı
                      </span>
                    </div>
                  </Field>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Field label="Enlem">
                      <FieldBox>41.1096</FieldBox>
                    </Field>
                    <Field label="Boylam">
                      <FieldBox>29.0203</FieldBox>
                    </Field>
                  </div>

                  <Field label="Telefon / WhatsApp">
                    <FieldBox className="flex items-center gap-2">
                      <IconPhone className="h-[13px] w-[13px] shrink-0 text-success" />
                      +90 212 555 01 01
                    </FieldBox>
                  </Field>
                </div>

                {/* SITEMAP CARD */}
                <div className="flex flex-col gap-3.5 rounded-[14px] border border-border bg-card p-5">
                  <SectionCardHeading
                    icon={<IconShare className="h-full w-full" />}
                    iconBg="bg-[#FFF7ED]"
                    iconColor="text-[#EA580C]"
                    title="Site Haritası (Sitemap)"
                  />

                  <Field label="Sitemap URL">
                    <div className="flex items-center gap-2">
                      <FieldBox className="flex-1 text-primary">
                        https://gelirler.net/sitemap.xml
                      </FieldBox>
                      <IconButton>
                        <IconCopy className="h-[13px] w-[13px] text-muted-text" />
                      </IconButton>
                    </div>
                  </Field>

                  <div className="grid grid-cols-2 gap-2.5">
                    <Field label="Son Oluşturulma">
                      <FieldBox>3 saat önce</FieldBox>
                    </Field>
                    <Field label="Toplam URL Sayısı">
                      <FieldBox>8</FieldBox>
                    </Field>
                  </div>

                  <button
                    type="button"
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-[11px] text-[12.5px] font-semibold text-white"
                  >
                    <IconRefresh className="h-3.5 w-3.5" />
                    Sitemap&apos;i Yeniden Oluştur
                  </button>

                  <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-success">
                    <IconCheck className="h-[13px] w-[13px]" />
                    robots.txt: Aktif ve erişilebilir
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MENÜ YÖNETİMİ */}
          <div className="rounded-[14px] border border-border bg-card p-[18px]">
            <div className="mb-4">
              <span className="block text-sm font-bold text-foreground">Menü Yönetimi</span>
              <span className="text-xs text-muted-text">
                Ana navigasyon menüsünün sırasını ve öğelerini düzenleyin
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {MENU_ITEMS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center gap-3 rounded-[10px] bg-background px-3 py-[11px]"
                >
                  <IconGripDots className="h-[15px] w-[15px] shrink-0 text-border" />
                  <span className="flex-1 text-[12.5px] font-semibold text-foreground">
                    {item.label}
                  </span>
                  <span className="text-[11.5px] text-muted-text">{item.anchor}</span>
                  <IconButton>
                    <IconEdit className="h-[13px] w-[13px] text-muted-text" />
                  </IconButton>
                  <IconButton>
                    <IconTrash className="h-[13px] w-[13px] text-destructive" />
                  </IconButton>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-[9px] border-[1.5px] border-dashed border-[#BFDBFE] bg-card py-3 text-[12.5px] font-semibold text-primary"
            >
              <IconPlus className="h-3.5 w-3.5" />
              Menü Öğesi Ekle
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
