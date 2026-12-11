import Link from "next/link";
import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
  href,
}: {
  children: React.ReactNode;
  className?: string;
  /** Verilirse, kart tamamen tıklanabilir bir bağlantı haline gelir (örn.
   * Kurucu Dashboard'daki kartların ilgili sayfaya gitmesi için) — bkz.
   * KurucuDashboard.tsx. */
  href?: string;
}) {
  const classes = cn(
    "rounded-2xl border border-border bg-card p-5",
    href && "transition-all hover:-translate-y-0.5 hover:border-primary hover:shadow-[0_10px_22px_-16px_rgba(30,64,175,0.35)]",
    className,
  );
  if (href) {
    return (
      <Link href={href} className={classes}>
        {children}
      </Link>
    );
  }
  return <div className={classes}>{children}</div>;
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[12.5px] font-bold tracking-wide text-muted-text">
      {children}
    </span>
  );
}

export function PageHeading({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-xl font-bold text-foreground">{title}</h1>
      {subtitle ? (
        <p className="text-sm text-muted-text">{subtitle}</p>
      ) : null}
    </div>
  );
}
