import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SectionLabel } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

interface QuickAccessItem {
  label: string;
  href: string;
  stat: string;
  tone?: "warning" | "destructive";
}

export function QuickAccessGrid({ items }: { items: QuickAccessItem[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      <SectionLabel>HIZLI ERİŞİM</SectionLabel>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group flex flex-col gap-2.5 rounded-xl border border-border bg-card p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_10px_22px_-16px_rgba(30,64,175,0.35)]"
          >
            <div className="flex items-start justify-between">
              <div className="h-2 w-2 rounded-full bg-primary/40 group-hover:bg-primary" />
              <ArrowUpRight
                size={13}
                strokeWidth={2.4}
                className="text-[#CBD5E1] group-hover:text-primary"
              />
            </div>
            <span className="text-sm font-bold text-foreground">{item.label}</span>
            <span
              className={cn(
                "text-xs",
                item.tone === "warning" && "font-semibold text-warning-text",
                item.tone === "destructive" && "font-semibold text-destructive",
                !item.tone && "text-muted-text",
              )}
            >
              {item.stat}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
