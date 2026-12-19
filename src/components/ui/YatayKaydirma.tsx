"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Geniş tablolar için yatay kaydırma kabı. Tablo sığmadığında:
 *  - taşan kenarda yumuşak bir gölge belirir (devamı olduğunu gösterir),
 *  - fareyle üzerine gelince kenarlarda küçük ok düğmeleri çıkar,
 *  - kaydırma çubuğu ince ve temaya uygun görünür (bkz. globals.css .yatay-kaydirma).
 * Tablo sığıyorsa hiçbiri görünmez; görünüm normal bir kaptan farksızdır.
 */
export function YatayKaydirma({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [tasma, setTasma] = useState({ sol: false, sag: false, sabit: 0 });

  const olc = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const sol = el.scrollLeft > 2;
    const sag = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    // Sağa yapışık (sticky) bir "İşlemler" sütunu varsa gölge ve ok onun soluna kayar.
    const sabitHucre = el.querySelector<HTMLElement>(".sabit-sag");
    const sabit = sabitHucre ? Math.round(sabitHucre.getBoundingClientRect().width) : 0;
    setTasma((o) => (o.sol === sol && o.sag === sag && o.sabit === sabit ? o : { sol, sag, sabit }));
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    olc();
    const ro = new ResizeObserver(olc);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    el.addEventListener("scroll", olc, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", olc);
    };
  }, [olc]);

  const yuvarlak = /\brounded-(xl|2xl|lg)\b/.exec(className ?? "")?.[1];
  // Tailwind sınıfları sabit yazılmalı (dinamik birleştirme derlemede görünmez).
  const solKose = yuvarlak === "2xl" ? "rounded-l-2xl" : yuvarlak === "xl" ? "rounded-l-xl" : yuvarlak === "lg" ? "rounded-l-lg" : "";
  const sagKose = yuvarlak === "2xl" ? "rounded-r-2xl" : yuvarlak === "xl" ? "rounded-r-xl" : yuvarlak === "lg" ? "rounded-r-lg" : "";

  const kaydir = (yon: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: yon * Math.max(160, el.clientWidth * 0.7), behavior: "smooth" });
  };

  return (
    <div className="group/kaydir relative min-w-0" data-tasma-sag={tasma.sag ? "1" : undefined}>
      <div ref={ref} className={cn("yatay-kaydirma overflow-x-auto", className)}>
        {children}
      </div>
      {/* Taşma gölgeleri */}
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-slate-900/[0.07] to-transparent transition-opacity duration-200",
          solKose,
          tasma.sol ? "opacity-100" : "opacity-0",
        )}
      />
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-y-0 w-6 bg-gradient-to-l from-slate-900/[0.07] to-transparent transition-opacity duration-200",
          tasma.sabit ? "" : sagKose,
          tasma.sag && !tasma.sabit ? "opacity-100" : "opacity-0",
        )}
        style={{ right: tasma.sabit }}
      />
      {/* Kenar ok düğmeleri (yalnızca taşma varken ve üzerine gelince) */}
      {tasma.sol ? (
        <button
          type="button"
          onClick={() => kaydir(-1)}
          aria-label="Sola kaydır"
          tabIndex={-1}
          className="absolute left-1.5 top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-muted-text opacity-0 shadow-sm transition-opacity hover:text-primary group-hover/kaydir:opacity-100 sm:flex"
        >
          <ChevronLeft size={15} />
        </button>
      ) : null}
      {tasma.sag ? (
        <button
          type="button"
          onClick={() => kaydir(1)}
          aria-label="Sağa kaydır"
          tabIndex={-1}
          style={{ right: tasma.sabit + 6 }}
          className="absolute top-1/2 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/95 text-muted-text opacity-0 shadow-sm transition-opacity hover:text-primary group-hover/kaydir:opacity-100 sm:flex"
        >
          <ChevronRight size={15} />
        </button>
      ) : null}
    </div>
  );
}
