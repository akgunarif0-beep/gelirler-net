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
import { kalanGun, useMukellefStore } from "@/lib/mukellef-store";
import { HatirlaticiRozet, TakvimModal, siraliHatirlaticilar, tarihEtiketi } from "./Hatirlaticilar";
import { ETICARET_PLATFORMLARI } from "@/lib/eticaret-entegrasyonlari";
import { useMarketTeklifleri } from "@/lib/teklif-talep-store";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

function LisansRozeti({ session }: { session: Session }) {
  if (session.isKurucu) {
    // Yönetici bir müşteri panelini önizliyor — gerçek bir müşteri lisansı yok.
    return (
      <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-muted-bg px-3 py-1.5 text-xs font-semibold text-muted-text">
        <span className="hidden md:inline">Yönetici önizlemesi</span>
        <span className="md:hidden">Önizleme</span>
      </span>
    );
  }
  const lisans = getLisansDurumu(session);

  if (lisans.durum === "lisansli") {
    const bitis = lisans.bitisTarihi ? new Date(lisans.bitisTarihi).toLocaleDateString("tr-TR") : undefined;
    return (
      <span
        title={`Lisans aktif${bitis ? ` · ${bitis} tarihine kadar` : ""}`}
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-success-bg px-2.5 py-1.5 text-xs font-semibold text-success-text sm:px-3"
      >
        <CircleCheck size={13} className="shrink-0" />
        <span className="hidden sm:inline">Lisans aktif</span>
        {bitis ? <span className="hidden 2xl:inline">· {bitis} tarihine kadar</span> : null}
        {bitis ? <span className="hidden xl:inline 2xl:hidden">· {bitis}</span> : null}
      </span>
    );
  }

  if (lisans.durum === "suresi-doldu") {
    return (
      <span className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-destructive-bg px-2.5 py-1.5 text-xs font-semibold text-destructive-text sm:px-3">
        <TriangleAlert size={13} className="shrink-0" />
        <span className="hidden md:inline">Deneme süreniz doldu</span>
        <Link href="/lisans-satin-al" className="underline underline-offset-2 hover:no-underline">
          Ödeme Yap
        </Link>
      </span>
    );
  }

  return (
    <span
      title={`Deneme süresi: ${lisans.kalanGun} gün kaldı`}
      className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-warning-bg-strong px-2.5 py-1.5 text-xs font-semibold text-warning-text sm:px-3"
    >
      <CalendarClock size={13} className="shrink-0" />
      <span className="hidden xl:inline">Deneme süresi: {lisans.kalanGun} gün kaldı</span>
      <span className="xl:hidden">{lisans.kalanGun} gün</span>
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

  // Bildirimlerde: tamamlanmamış ve 7 gün içinde (ya da gecikmiş) hatırlatıcılar
  const reminders = siraliHatirlaticilar(
    (store?.reminders ?? []).filter((r) => !r.tamamlandi && kalanGun(r.tarih) <= 7),
  );
  // Destek ekibinin yanıt verdiği (müşterinin okuması beklenen) talepler
  const openTicketsList = store?.destekTicketleri.filter((t) => t.status === "Cevaplandı") ?? [];
  const openTickets = openTicketsList.length;
  const ebelgeKontorKalan = store?.getKontorBalance("efatura-kontor") ?? 0;
  const yeniSiparisler = (store?.eticaretSiparisleri ?? []).filter((s) => s.durum === "Yeni");
  const yanitlananTeklifler = teklifler.filter((t) => t.durum === "Yanıtlandı" && !t.musteriGordu);


  const goTo = (href: string) => {
    router.push(href);
    setAddOpen(false);
  };

  return (
    <header className="relative flex h-16 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3 sm:px-5 lg:px-7">
      <div className="flex min-w-0 items-center gap-2 sm:gap-3 lg:gap-4">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label={collapsed ? "Menüyü genişlet" : "Menüyü daralt"}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted-bg text-foreground/70 transition-colors hover:text-foreground lg:h-8 lg:w-8"
        >
          <Menu size={16} />
        </button>
        <span className="hidden min-w-0 truncate text-sm font-semibold text-foreground sm:block" title={title}>
          {title}
        </span>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          aria-label="Ekle"
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] sm:px-3 sm:pl-2.5"
        >
          <Plus size={14} />
          <span className="hidden sm:inline">Ekle</span>
        </button>
      </div>
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:gap-3">
        <LisansRozeti session={session} />
        <button
          type="button"
          onClick={() => router.push("/mukellef/e-belge-kontor")}
          title={`E-belge kalan kontör: ${ebelgeKontorKalan.toLocaleString("tr-TR")} — kontör satın al`}
          className={cn(
            "flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold transition-colors sm:px-3",
            ebelgeKontorKalan > 0
              ? "bg-[#EFF6FF] text-primary hover:bg-[#E4ECFC]"
              : "bg-destructive-bg text-destructive-text hover:bg-[#FCDCDC]",
          )}
        >
          <span className="hidden 2xl:inline">E-belge kalan kontör:</span>
          <span className="2xl:hidden">Kontör:</span>
          <span className="tabular-nums">{ebelgeKontorKalan.toLocaleString("tr-TR")}</span>
        </button>
        <button
          type="button"
          onClick={() => setCalendarOpen(true)}
          aria-label="Takvim"
          title="Takvim"
          className="flex h-[34px] shrink-0 items-center gap-2 rounded-[9px] border border-border bg-card px-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary xl:px-3.5"
        >
          <CalendarDays size={14} />
          <span className="hidden xl:inline">Takvim</span>
        </button>
        <button
          type="button"
          onClick={() => router.push("/mukellef/destek")}
          aria-label="Destek mesajları"
          className="relative flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] bg-muted-bg text-foreground/70 transition-colors hover:text-foreground"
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
            className="relative flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-[9px] bg-muted-bg text-foreground/70 transition-colors hover:text-foreground"
          >
            <Bell size={15} />
            {reminders.length > 0 || yeniSiparisler.length > 0 || yanitlananTeklifler.length > 0 || openTickets > 0 ? (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive" />
            ) : null}
          </button>
          {notifOpen ? (
            <>
              <div className="fixed inset-0 z-[95]" onClick={() => setNotifOpen(false)} />
              <div className="absolute right-0 top-[calc(100%+8px)] z-[96] flex max-h-[70vh] w-[min(320px,calc(100vw-1.5rem))] flex-col rounded-2xl border border-border bg-card p-3 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.45)]">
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
                          setCalendarOpen(true);
                        }}
                        className="group flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-muted-bg"
                      >
                        <HatirlaticiRozet tur={r.tur} />
                        <div className="min-w-0 flex-1">
                          <div className="text-[10.5px] font-bold tracking-wide text-muted-text">{tarihEtiketi(r.tarih)}</div>
                          <div className="truncate text-[12.5px] text-foreground">
                            {r.baslik || r.tur}
                            {r.tutar ? <b className="ml-1 text-primary">{r.tutar}</b> : null}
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
          className="hidden h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white sm:flex"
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

      {calendarOpen ? <TakvimModal onClose={() => setCalendarOpen(false)} /> : null}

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
