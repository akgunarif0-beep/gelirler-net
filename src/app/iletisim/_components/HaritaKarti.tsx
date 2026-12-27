"use client";

import { useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import { ILETISIM } from "@/lib/iletisim-bilgileri";

/**
 * Ofis konumu. Google Haritalar yalnızca ziyaretçi "Haritayı göster"e tıklayınca yüklenir — böylece sayfa
 * açılışında üçüncü taraf çerezi oluşmaz (bkz. Çerez Politikası) ve sayfa hızlı açılır.
 */
export function HaritaKarti() {
  const [yukle, setYukle] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="relative h-[260px] w-full bg-[#EEF2F7]">
        {yukle ? (
          <iframe
            src={ILETISIM.haritaGomme}
            title="gelirler.net ofis konumu — Google Haritalar"
            className="h-full w-full border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            onClick={() => setYukle(true)}
            className="group absolute inset-0 flex flex-col items-center justify-center gap-3"
            style={{
              backgroundImage:
                "linear-gradient(rgba(148,163,184,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.18) 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }}
            aria-label="Haritayı göster"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white shadow-lg ring-8 ring-primary/15 transition-transform group-hover:scale-105">
              <MapPin size={22} />
            </span>
            <span className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-foreground shadow-sm ring-1 ring-border">Haritayı göster</span>
            <span className="text-[11px] text-muted-text">Google Haritalar yüklenir</span>
          </button>
        )}
      </div>
      <div className="flex flex-col gap-3 p-5">
        <div className="flex items-start gap-3">
          <MapPin size={18} className="mt-0.5 shrink-0 text-primary" />
          <div>
            <div className="text-sm font-semibold text-foreground">Merkez Ofis — Trabzon</div>
            <address className="text-[13px] not-italic leading-relaxed text-muted-text">{ILETISIM.adres}</address>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={ILETISIM.yolTarifiHref}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1B3696]"
          >
            <Navigation size={13} /> Yol tarifi al
          </a>
          <a
            href={ILETISIM.haritaHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
          >
            Google Haritalar&apos;da aç
          </a>
        </div>
      </div>
    </div>
  );
}
