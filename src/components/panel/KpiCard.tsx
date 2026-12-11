import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

export function KpiCard({
  label,
  value,
  delta,
  tone = "up",
  href,
}: {
  label: string;
  value: string;
  delta?: string;
  tone?: "up" | "down" | "flat";
  /** Verilirse kart, ilgili detay sayfasına giden tıklanabilir bir bağlantı
   * olur — bkz. KurucuDashboard.tsx. */
  href?: string;
}) {
  const Icon = tone === "up" ? TrendingUp : tone === "down" ? TrendingDown : Minus;
  return (
    <Card href={href} className="flex flex-col gap-2">
      <span className="text-xs font-medium text-muted-text">{label}</span>
      <span className="text-2xl font-bold text-foreground">{value}</span>
      {delta ? (
        <span
          className={cn(
            "flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold",
            tone === "up" && "bg-success-bg text-success-text",
            tone === "down" && "bg-destructive-bg text-destructive-text",
            tone === "flat" && "bg-muted-bg text-muted-text",
          )}
        >
          <Icon size={12} strokeWidth={2.5} />
          {delta}
        </span>
      ) : null}
    </Card>
  );
}
