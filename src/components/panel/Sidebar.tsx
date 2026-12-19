"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { PANELS, type PanelConfig } from "@/lib/nav-config";
import type { RoleSlug } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { useKurucuStore } from "@/lib/kurucu-store";
import { useMukellefStore } from "@/lib/mukellef-store";
import { useSmmmStore } from "@/lib/smmm-store";

export function Sidebar({ role }: { role: RoleSlug }) {
  const panel = PANELS[role];
  const pathname = usePathname();
  const base = `/${panel.role}`;
  const kurucuStore = useKurucuStore();
  const mukellefStore = useMukellefStore();
  const smmmStore = useSmmmStore();

  let categories = panel.categories;

  if (role === "kurucu" && kurucuStore) {
    categories = panel.categories.map((category) => {
      if (category.slug === "smmm-ymm-agi") {
        // Rozetler canlı sayıdan gelir; başvuru onaylanınca/silinince kaybolur
        const n = kurucuStore.pendingApprovals.length;
        const rozet = n > 0 ? { label: String(n), tone: "warning" as const } : undefined;
        return {
          ...category,
          badge: rozet,
          items: category.items?.map((it) => (it.slug === "onay-bekleyenler" ? { ...it, badge: rozet } : it)),
        };
      }
      if (category.slug === "kullanicilar") {
        const n = kurucuStore.hesaplar.filter((h) => h.durum === "onay_bekliyor").length;
        return { ...category, badge: n > 0 ? { label: String(n), tone: "warning" as const } : undefined };
      }
      if (category.slug === "destek") {
        const n = kurucuStore.supportTickets.filter(
          (t) => t.status === "Açık",
        ).length;
        return {
          ...category,
          badge:
            n > 0 ? { label: String(n), tone: "destructive" as const } : undefined,
        };
      }
      return category;
    });
  } else if (role === "mukellef" && mukellefStore) {
    categories = panel.categories.map((category) => {
      if (category.slug === "destek") {
        // Destek ekibinin yanıtladığı, müşterinin okuması beklenen talepler
        const n = mukellefStore.destekTicketleri.filter(
          (t) => t.status === "Cevaplandı",
        ).length;
        return {
          ...category,
          badge:
            n > 0 ? { label: String(n), tone: "destructive" as const } : undefined,
        };
      }
      return category;
    });
  } else if (role === "smmm" && smmmStore) {
    categories = panel.categories.map((category) => {
      if (category.slug === "destek") {
        const n = smmmStore.destekCevaplananSayisi;
        return {
          ...category,
          badge: n > 0 ? { label: String(n), tone: "destructive" as const } : undefined,
        };
      }
      if (category.slug === "iletisim-merkezi") {
        const n = smmmStore.zamanlanmisGonderimler.filter((z) => z.durum === "Bekliyor").length;
        return {
          ...category,
          badge: n > 0 ? { label: String(n), tone: "muted" as const } : undefined,
        };
      }
      return category;
    });
  }

  return (
    <aside className="relative flex h-full w-64 shrink-0 flex-col bg-sidebar text-white">
      <div className="sidebar-scroll flex h-full flex-col gap-1 overflow-y-auto px-3 py-5">
        <div className="mb-4 flex items-center gap-2.5 px-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white"
            style={{ background: panel.accent }}
          >
            gn
          </div>
          <div className="flex flex-col leading-tight">
            <span className="text-sm font-bold">gelirler.net</span>
            <span className="text-[11px] text-slate-400">{panel.title}</span>
          </div>
        </div>

        <nav className="flex flex-col gap-0.5">
          {categories.map((category) => {
            const categoryHref = category.slug ? `${base}/${category.slug}` : base;
            const isHome = category.slug === "";
            const isActiveExact = pathname === categoryHref;
            const isWithinCategory =
              !isHome && category.slug
                ? pathname === categoryHref || pathname.startsWith(`${categoryHref}/`)
                : false;
            const hasItems = (category.items?.length ?? 0) > 0;

            return (
              <CategoryRow
                key={category.slug || "home"}
                category={category}
                href={categoryHref}
                active={isActiveExact || (isHome && pathname === base)}
                withinCategory={isWithinCategory}
                hasItems={hasItems}
                pathname={pathname}
              />
            );
          })}
        </nav>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[var(--color-sidebar)] to-transparent" />
    </aside>
  );
}

function CategoryRow({
  category,
  href,
  active,
  withinCategory,
  hasItems,
  pathname,
}: {
  category: PanelConfig["categories"][number];
  href: string;
  active: boolean;
  withinCategory: boolean;
  hasItems: boolean;
  pathname: string;
}) {
  const [open, setOpen] = useState(withinCategory);
  const Icon = category.icon;

  if (!hasItems) {
    return (
      <Link
        href={href}
        className={cn(
          "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
          active
            ? "bg-white/10 font-semibold text-white"
            : "text-slate-300 hover:bg-white/5 hover:text-white",
        )}
      >
        <Icon size={16} strokeWidth={2} />
        <span className="flex-1">{category.label}</span>
        {category.badge ? (
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
              category.badge.tone === "destructive" && "bg-red-500/20 text-red-300",
              category.badge.tone === "warning" && "bg-amber-500/20 text-amber-300",
              category.badge.tone === "muted" && "bg-white/10 text-slate-300",
            )}
          >
            {category.badge.label}
          </span>
        ) : null}
      </Link>
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors",
          withinCategory
            ? "font-semibold text-white"
            : "text-slate-300 hover:bg-white/5 hover:text-white",
        )}
      >
        <Icon size={16} strokeWidth={2} />
        <span className="flex-1">{category.label}</span>
        {category.badge && !open ? (
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[11px] font-semibold",
              category.badge.tone === "destructive" && "bg-red-500/20 text-red-300",
              category.badge.tone === "warning" && "bg-amber-500/20 text-amber-300",
              category.badge.tone === "muted" && "bg-white/10 text-slate-300",
            )}
          >
            {category.badge.label}
          </span>
        ) : null}
        <ChevronDown
          size={14}
          className={cn("transition-transform", open ? "rotate-180" : "")}
        />
      </button>
      {open ? (
        <div className="ml-[22px] flex flex-col gap-0.5 border-l border-white/10 pl-3 py-1">
          {category.items!.map((item) => {
            const itemHref = `${href}/${item.slug}`;
            const isActive = pathname === itemHref;
            return (
              <Link
                key={item.slug}
                href={itemHref}
                className={cn(
                  "flex items-center gap-2 rounded-md px-2 py-1.5 text-[13px] transition-colors",
                  isActive
                    ? "bg-white/10 font-semibold text-white"
                    : "text-slate-400 hover:bg-white/5 hover:text-white",
                )}
              >
                <span className="flex-1">{item.label}</span>
                {item.badge ? (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                      item.badge.tone === "destructive" && "bg-red-500/20 text-red-300",
                      item.badge.tone === "warning" && "bg-amber-500/20 text-amber-300",
                      item.badge.tone === "muted" && "bg-white/10 text-slate-300",
                    )}
                  >
                    {item.badge.label}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
