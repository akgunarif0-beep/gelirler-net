"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  Plus,
  CalendarDays,
  MessageCircle,
  Bell,
  LogOut,
  ArrowRight,
  ShoppingBag,
  FileSignature,
  CalendarClock,
  CircleCheck,
  TriangleAlert,
  Headphones,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { MUKELLEF_NAV, flattenNav } from "@/lib/nav-config";
import type { Session } from "@/lib/auth";
import { getLisansDurumu } from "@/lib/lisans";
import { logout } from "@/app/actions/auth";
import { useMukellefStore } from "@/lib/mukellef-store";
import { ETICARET_PLATFORMLARI } from "@/lib/eticaret-entegrasyonlari";
import { useMarketTeklifleri } from "@/lib/teklif-talep-store";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

function LisansRozeti({ session }: { session: Session }) {
  if (session.isKurucu) {
    // Yönetici bir müşteri panelini önizliyor — gerçek bir müşteri lisansı yok.
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-muted-bg px-3 py-1.5 text-xs font-semibold text-muted-text">
        Yönetici önizlemesi
      </span>
    );
  }
  const lisans = getLisansDurumu(session);

  if (lisans.durum === "lisansli") {
    const bitis = lisans.bitisTarihi ? new Date(lisans.bitisTarihi).toLocaleDateString("tr-TR") : undefined;
    return (
      <span className="flex items-center gap-1.5 rounded-full bg-success-bg px-3 py-1.5 text-xs font-semibold text-success-text">
        <CircleCheck size={13} />
        Lisans aktif{bitis ? ` · ${bitis} tarihine kadar` : ""}
      </span>
    );
  }

  if (lisans.durum === "suresi-doldu") {
    return (
      <span className="flex items-center gap-2 rounded-full bg-destructive-bg px-3 py-1.5 text-xs font-semibold text-destructive-text">
        <TriangleAlert size={13} />
        Deneme süreniz doldu
        <Link href="/lisans-satin-al" className="underline underline-offset-2 hover:no-underline">
          Ödeme Yap
        </Link>
      </span>
    );
  }

  return (
    <span className="flex items-center gap-2 rounded-full bg-warning-bg-strong px-3 py-1.5 text-xs font-semibold text-warning-text">
      <CalendarClock size={13} />
      Deneme süresi: {lisans.kalanGun} gün kaldı
      <Link href="/lisans-satin-al" className="underline underline-offset-2 hover:no-underline">
        Ödeme Yap
      </Link>
    </span>
  );
}

const DESTEK_PRIORITY_DOT: Record<string, string> = {
  Yüksek: "bg-destructive-text",
  Orta: "bg-warning-text",
  Düşük: "bg-muted-text",
};

const mukellefNavLookup = flattenNav(MUKELLEF_NAV);

const QUICK_ADD_TARGETS = MUKELLEF_NAV.categories
  .filter((c) => c.slug && c.slug !== "ayarlar" && c.slug !== "paketler")
  .map((c) => ({
    label: c.label,
    href: c.items?.length ? `/mukellef/${c.slug}/${c.items[0].slug}` : `/mukellef/${c.slug}`,
  }));

function pageTitleFor(pathname: string) {
  const relative = pathname.replace(/^\/mukellef\/?/, "");
  if (!relative) return "Ana Sayfa";
  const [category] = relative.split("/");
  return mukellefNavLookup.get(category)?.category.label ?? "Ana Sayfa";
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function buildMonthGrid(reference: Date) {
  const year = reference.getFullYear();
  const month = reference.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  // Monday-first weekday index (0 = Monday ... 6 = Sunday)
  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function MukellefHeader({
  session,
  collapsed,
  onToggleCollapsed,
}: {
  session: Session;
  collapsed: boolean;
  onToggleCollapsed: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const store = useMukellefStore();
  const { teklifler, teklifGorulduIsaretle } = useMarketTeklifleri();
  const title = pageTitleFor(pathname);

  const [notifOpen, setNotifOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addTarget, setAddTarget] = useState(QUICK_ADD_TARGETS[0]?.href ?? "");

  const reminders = store?.reminders ?? [];
  // Destek ekibinin yanıt verdiği (müşterinin okuması beklenen) talepler
  const openTicketsList = store?.destekTicketleri.filter((t) => t.status === "Cevaplandı") ?? [];
  const openTickets = openTicketsList.length;
  const ebelgeKontorKalan = store?.getKontorBalance("efatura-kontor") ?? 0;
  const yeniSiparisler = (store?.eticaretSiparisleri ?? []).filter((s) => s.durum === "Yeni");
  const yanitlananTeklifler = teklifler.filter((t) => t.durum === "Yanıtlandı" && !t.musteriGordu);

  const today = new Date();
  const cells = buildMonthGrid(today);
  const monthLabel = today.toLocaleDateString("tr-TR", { month: "long", year: "numeric" });
  const reminderDaysAhead = new Set(reminders.map((r) => r.gunSonra));
  const weekdayLabels = ["Pt", "Sa", "Ça", "Pe", "Cu", "Ct", "Pz"];

  const goTo = (href: string) => {
    router.push(href);
    setAddOpen(false);
  };

  return (
    <header className="relative flex h-16 shrink-0 items-center justify-between border-b border-border bg-card px-7">
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Menüyü genişlet" : "Menüyü daralt"}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted-bg text-foreground/70 transition-colors hover:text-foreground"
        >
          <Menu size={15} />
        </button>
        <span className="text-sm font-semibold text-foreground">{title}</span>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 pl-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Plus size={14} />
          Ekle
        </button>
      </div>
      <div className="flex items-center gap-3">
        <LisansRozeti session={session} />
        <button
          type="button"
          onClick={() => router.push("/mukellef/e-belge-kontor")}
          title="e-Belge Kontör satın al"
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-bold transition-colors",
            ebelgeKontorKalan > 0
              ? "bg-[#EFF6FF] text-primary hover:bg-[#E4ECFC]"
              : "bg-destructive-bg text-destructive-text hover:bg-[#FCDCDC]",
          )}
        >
          E-belge kalan kontör: {ebelgeKontorKalan.toLocaleString("tr-TR")}
        </button>
        <button
          type="button"
          onClick={() => setCalendarOpen(true)}
          className="flex items-center gap-2 rounded-[9px] border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
        >
          <CalendarDays size={14} />
          Takvim
        </button>
        <button
          type="button"
          onClick={() => router.push("/mukellef/destek")}
          aria-label="Destek mesajları"
          className="relative flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-muted-bg text-foreground/70 transition-colors hover:text-foreground"
        >
          <MessageCircle size={15} />
          {openTickets > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-white">
              {openTickets}
            </span>
          ) : null}
        </button>
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label="Bildirimler"
            className="relative flex h-[34px] w-[34px] items-center justify-center rounded-[9px] bg-muted-bg text-foreground/70 transition-colors hover:text-foreground"
          >
            <Bell size={15} />
            {reminders.length > 0 || yeniSiparisler.length > 0 || yanitlananTeklifler.length > 0 || openTickets > 0 ? (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive" />
            ) : null}
          </button>
          {notifOpen ? (
            <>
              <div className="fixed inset-0 z-[95]" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-[calc(100%+8px)] z-[96] flex max-h-[70vh] w-[320px] flex-col rounded-2xl border border-border bg-card p-3 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.45)]">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-sm font-bold text-foreground">Bildirimler</span>
                  <span className="text-xs text-muted-text">
                    {reminders.length + yeniSiparisler.length + yanitlananTeklifler.length + openTickets} bildirim
                  </span>
                </div>
                <div className="flex flex-col gap-1.5 overflow-y-auto">
                {openTicketsList.length > 0 ? (
                  <div className="mb-1.5 flex flex-col gap-1">
                    <span className="px-1 text-[10.5px] font-bold uppercase tracking-wide text-muted-text">
                      Destek Yanıtları
                    </span>
                    {openTicketsList.slice(0, 3).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          router.push(`/mukellef/destek?talep=${t.id}`);
                        }}
                        className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-muted-bg"
                      >
                        <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-primary">
                          <Headphones size={14} />
                          <span
                            className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full border border-card ${DESTEK_PRIORITY_DOT[t.priority] ?? "bg-muted-text"}`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-semibold text-foreground">{t.subject}</div>
                          <div className="truncate text-[11px] text-muted-text">
                            {t.id} · Yanıt geldi
                          </div>
                        </div>
                      </button>
                    ))}
                    {openTicketsList.length > 3 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false);
                          router.push("/mukellef/destek");
                        }}
                        className="px-2 py-1 text-left text-[11px] font-semibold text-primary hover:underline"
                      >
                        +{openTicketsList.length - 3} yanıtlanan talep daha — tümünü gör
                      </button>
                    ) : null}
                  </div>
                ) : null}
                {yanitlananTeklifler.length > 0 ? (
                  <div className="mb-1.5 flex flex-col gap-1">
                    <span className="px-1 text-[10.5px] font-bold uppercase tracking-wide text-muted-text">
                      Teklif Yanıtları
                    </span>
                    {yanitlananTeklifler.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          teklifGorulduIsaretle(t.id);
                          setNotifOpen(false);
                          router.push("/mukellef/ayarlar/market");
                        }}
                        className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-muted-bg"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-primary">
                          <FileSignature size={14} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[12.5px] font-semibold text-foreground">
                            Teklifiniz yanıtlandı
                          </div>
                          <div className="truncate text-[11px] text-muted-text">
                            {t.urunAdi} · {t.id}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : null}
                {yeniSiparisler.length > 0 ? (
                  <div className="mb-1.5 flex flex-col gap-1">
                    <span className="px-1 text-[10.5px] font-bold uppercase tracking-wide text-muted-text">
                      Yeni Siparişler
                    </span>
                    {yeniSiparisler.map((s) => {
                      const platformAd = ETICARET_PLATFORMLARI.find((p) => p.key === s.platform)?.ad ?? s.platform;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            router.push(`/mukellef/siparis/eticaret-siparisleri?highlight=${s.id}`);
                          }}
                          className="flex items-center gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-muted-bg"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-primary">
                            <ShoppingBag size={14} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[12.5px] font-semibold text-foreground">
                              {platformAd}&apos;den yeni sipariş
                            </div>
                            <div className="truncate text-[11px] text-muted-text">
                              {s.siparisNo} · <b className="text-primary">{s.tutar}</b>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                {reminders.length === 0 &&
                yeniSiparisler.length === 0 &&
                yanitlananTeklifler.length === 0 &&
                openTickets === 0 ? (
                  <p className="px-1 py-4 text-center text-xs text-muted-text">Bildiriminiz yok.</p>
                ) : reminders.length > 0 ? (
                  <div className="mb-1 flex flex-col gap-1">
                    <span className="px-1 text-[10.5px] font-bold uppercase tracking-wide text-muted-text">
                      Hatırlatıcılar
                    </span>
                    {reminders.map((r) => (
                      <div
                        key={r.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setNotifOpen(false);
                          router.push("/mukellef/nakit/kasa-ve-bankalar");
                        }}
                        className="group flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-muted-bg"
                      >
                        <div
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                          style={{ background: r.bg, color: r.fg }}
                        >
                          {r.badge}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[10.5px] font-bold tracking-wide text-muted-text">{r.gunSonra} gün sonra</div>
                          <div className="text-[12.5px] text-foreground">
                            {r.tur}: <b style={{ color: r.tutarColor }}>{r.tutar}</b>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Hatırlatıcıyı sil"
                          onClick={(e) => {
                            e.stopPropagation();
                            store?.removeReminder(r.id);
                          }}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-muted-text opacity-0 transition-opacity hover:bg-destructive-bg hover:text-destructive-text group-hover:opacity-100"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : null}
                </div>
              </div>
            </>
          ) : null}
        </div>
        <div
          className="flex h-[34px] w-[34px] items-center justify-center rounded-full bg-primary text-xs font-bold text-white"
          title={session.name}
        >
          {initials(session.name)}
        </div>
        <form action={logout}>
          <button
            type="submit"
            aria-label="Çıkış"
            className="flex h-[34px] w-[34px] items-center justify-center rounded-[9px] text-muted-text transition-colors hover:bg-destructive-bg hover:text-destructive-text"
          >
            <LogOut size={15} />
          </button>
        </form>
      </div>

      {calendarOpen ? (
        <Modal title="Takvim" onClose={() => setCalendarOpen(false)} maxWidth="max-w-sm">
          <div className="flex flex-col gap-3">
            <span className="text-center text-sm font-bold capitalize text-foreground">{monthLabel}</span>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted-text">
              {weekdayLabels.map((w) => (
                <span key={w}>{w}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {cells.map((day, i) => {
                if (day == null) return <span key={i} />;
                const isToday = day === today.getDate();
                const daysFromToday = day - today.getDate();
                const hasReminder = reminderDaysAhead.has(daysFromToday);
                return (
                  <div
                    key={i}
                    className={cn(
                      "relative flex h-8 items-center justify-center rounded-lg text-xs",
                      isToday ? "bg-primary font-bold text-white" : "text-foreground hover:bg-muted-bg",
                    )}
                  >
                    {day}
                    {hasReminder && !isToday ? (
                      <span className="absolute bottom-1 h-1 w-1 rounded-full bg-destructive" />
                    ) : null}
                  </div>
                );
              })}
            </div>
            <div className="rounded-lg bg-muted-bg px-3 py-2 text-xs text-muted-text">
              Noktalı günlerde {reminders.length} hatırlatıcınız var.
            </div>
          </div>
        </Modal>
      ) : null}

      {addOpen ? (
        <Modal title="Hızlı Ekle" onClose={() => setAddOpen(false)} maxWidth="max-w-sm">
          <div className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Hangi modüle kayıt eklemek istersiniz?</span>
              <select
                value={addTarget}
                onChange={(e) => setAddTarget(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                {QUICK_ADD_TARGETS.map((t) => (
                  <option key={t.href} value={t.href}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => goTo(addTarget)}
              className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              Sayfaya Git
              <ArrowRight size={14} />
            </button>
            <p className="text-center text-xs text-muted-text">
              İlgili sayfada &quot;Yeni Kayıt&quot; ile ekleyebilirsiniz.
            </p>
          </div>
        </Modal>
      ) : null}
    </header>
  );
}
