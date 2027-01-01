"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CariSecenek {
  ad: string;
  /** Adın altında gösterilen yardımcı bilgi (bağlı SMMM, VKN, telefon…) */
  alt?: string;
  /** Aramada ayrıca eşleşecek metin (VKN/TCKN, telefon, e-posta) */
  arama?: string;
}

const GOSTERIM_SINIRI = 80;
const trKucuk = (s: string) => s.toLocaleLowerCase("tr-TR");

/**
 * Aranabilir cari seçimi. Binlerce cari arasında yazarak bulunur; "Yeni … ekle" her zaman en üstte
 * sabit durur ve alanın yanında ayrı bir düğme olarak da bulunur. Klavye: ↑ ↓ ile gezin, Enter ile seç, Esc ile kapat.
 */
export function CariSecici({
  secenekler,
  value,
  onChange,
  onYeni,
  placeholder,
  yeniEtiketi,
}: {
  secenekler: CariSecenek[];
  value: string;
  onChange: (ad: string) => void;
  onYeni: () => void;
  placeholder: string;
  /** ör. "Yeni müşteri ekle" */
  yeniEtiketi: string;
}) {
  const [acik, setAcik] = useState(false);
  const [arama, setArama] = useState("");
  const [imlec, setImlec] = useState(0);
  const kapRef = useRef<HTMLDivElement>(null);
  const listeRef = useRef<HTMLDivElement>(null);
  const aramaRef = useRef<HTMLInputElement>(null);

  const sonuclar = useMemo(() => {
    const q = trKucuk(arama.trim());
    if (!q) return secenekler;
    const parcalar = q.split(/\s+/);
    return secenekler.filter((s) => {
      const metin = trKucuk(`${s.ad} ${s.alt ?? ""} ${s.arama ?? ""}`);
      return parcalar.every((p) => metin.includes(p));
    });
  }, [arama, secenekler]);
  const gosterilen = sonuclar.slice(0, GOSTERIM_SINIRI);
  const secili = secenekler.find((s) => s.ad === value);

  useEffect(() => {
    if (!acik) return;
    const disari = (e: MouseEvent) => {
      if (kapRef.current && !kapRef.current.contains(e.target as Node)) setAcik(false);
    };
    document.addEventListener("mousedown", disari);
    return () => document.removeEventListener("mousedown", disari);
  }, [acik]);

  useLayoutEffect(() => {
    if (!acik) return;
    const el = listeRef.current?.querySelector<HTMLElement>(`[data-i="${imlec}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [imlec, acik]);

  const ac = () => {
    setAcik(true);
    setArama("");
    // mevcut seçimi imleçle işaretle (0: "Yeni ekle")
    const i = value ? secenekler.findIndex((s) => s.ad === value) : -1;
    setImlec(i >= 0 && i < GOSTERIM_SINIRI ? i + 1 : 0);
    setTimeout(() => aramaRef.current?.focus({ preventScroll: true }), 0);
  };
  const sec = (ad: string) => {
    onChange(ad);
    setAcik(false);
  };
  const yeni = () => {
    setAcik(false);
    onYeni();
  };

  const tus = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setImlec((i) => Math.min(i + 1, gosterilen.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setImlec((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (imlec === 0) yeni();
      else if (gosterilen[imlec - 1]) sec(gosterilen[imlec - 1].ad);
    } else if (e.key === "Escape") {
      setAcik(false);
    }
  };

  return (
    <div ref={kapRef} className="relative">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => (acik ? setAcik(false) : ac())}
          aria-haspopup="listbox"
          aria-expanded={acik}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-2 rounded-lg border bg-background px-3 py-2.5 text-left text-sm outline-none transition-colors",
            acik ? "border-primary ring-2 ring-primary/10" : "border-border hover:border-primary/60",
          )}
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={cn("truncate", !value && "text-muted-text")}>{value || placeholder}</span>
            {secili?.alt ? <span className="truncate text-[11px] text-muted-text">{secili.alt}</span> : null}
          </span>
          {value ? (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Seçimi temizle"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="rounded p-0.5 text-muted-text hover:bg-muted-bg hover:text-foreground"
            >
              <X size={14} />
            </span>
          ) : null}
          <ChevronDown size={15} className={cn("shrink-0 text-muted-text transition-transform", acik && "rotate-180")} />
        </button>
        <button
          type="button"
          onClick={yeni}
          title={yeniEtiketi}
          aria-label={yeniEtiketi}
          className="flex shrink-0 items-center gap-1 rounded-lg border border-primary/30 bg-[#EFF6FF] px-3 text-xs font-semibold text-primary hover:border-primary hover:bg-primary hover:text-white"
        >
          <Plus size={14} /> <span className="hidden sm:inline">Yeni</span>
        </button>
      </div>

      {acik ? (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-[60] overflow-hidden rounded-xl border border-border bg-card shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)]">
          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            <Search size={14} className="shrink-0 text-muted-text" />
            <input
              ref={aramaRef}
              value={arama}
              onChange={(e) => {
                setArama(e.target.value);
                setImlec(e.target.value.trim() ? 1 : 0);
              }}
              onKeyDown={tus}
              placeholder="Ad, SMMM, VKN/TCKN veya telefonla ara…"
              className="min-w-0 flex-1 bg-transparent py-1 text-sm outline-none"
            />
            <span className="shrink-0 text-[10.5px] tabular-nums text-muted-text">{sonuclar.length} kayıt</span>
          </div>
          <button
            type="button"
            data-i={0}
            onMouseEnter={() => setImlec(0)}
            onClick={yeni}
            className={cn(
              "flex w-full items-center gap-2 border-b border-border px-3 py-2.5 text-left text-sm font-semibold text-primary",
              imlec === 0 ? "bg-[#EFF6FF]" : "bg-card",
            )}
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary text-white">
              <Plus size={14} />
            </span>
            {yeniEtiketi}
            <span className="ml-auto text-[10.5px] font-normal text-muted-text">TCKN/VKN ile GİB&apos;den sorgula</span>
          </button>
          <div ref={listeRef} role="listbox" className="max-h-[300px] overflow-y-auto py-1">
            {gosterilen.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-muted-text">
                &quot;{arama}&quot; ile eşleşen kayıt yok. Yukarıdan yeni olarak ekleyebilirsiniz.
              </p>
            ) : (
              gosterilen.map((s, i) => (
                <button
                  key={s.ad}
                  type="button"
                  role="option"
                  aria-selected={s.ad === value}
                  data-i={i + 1}
                  onMouseEnter={() => setImlec(i + 1)}
                  onClick={() => sec(s.ad)}
                  className={cn("flex w-full items-center gap-2 px-3 py-1.5 text-left", imlec === i + 1 ? "bg-muted-bg" : "")}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={cn("truncate text-sm", s.ad === value ? "font-semibold text-primary" : "text-foreground")}>{s.ad}</span>
                    {s.alt ? <span className="truncate text-[11px] text-muted-text">{s.alt}</span> : null}
                  </span>
                  {s.ad === value ? <Check size={14} className="shrink-0 text-primary" /> : null}
                </button>
              ))
            )}
            {sonuclar.length > GOSTERIM_SINIRI ? (
              <p className="px-3 py-2 text-center text-[11px] text-muted-text">
                İlk {GOSTERIM_SINIRI} kayıt gösteriliyor — daraltmak için yazmaya devam edin.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
