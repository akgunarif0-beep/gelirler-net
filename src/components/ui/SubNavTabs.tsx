"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function SubNavTabs({
  basePath,
  items,
}: {
  basePath: string;
  items: { slug: string; label: string; badge?: string }[];
}) {
  const pathname = usePathname();

  return (
    <div className="-mx-3 flex gap-1.5 overflow-x-auto border-b border-border px-3 pb-0 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden">
      {items.map((item) => {
        const href = `${basePath}/${item.slug}`;
        const active = pathname === href;
        return (
          <Link
            key={item.slug}
            href={href}
            className={cn(
              "flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-t-lg border-b-2 px-3.5 py-2 text-sm font-medium transition-colors",
              active
                ? "border-primary text-primary"
                : "border-transparent text-muted-text hover:text-foreground",
            )}
          >
            {item.label}
            {item.badge ? (
              <span className="rounded-full bg-warning-bg-strong px-1.5 py-0.5 text-[11px] font-semibold text-warning-text">
                {item.badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
