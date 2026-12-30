"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Pencil, Plus, StickyNote } from "lucide-react";
import { cn } from "@/lib/utils";

const GENISLIK = 300;

/** Cari kartın notlarından "Bağlı firma / SMMM: …" bilgisini ayıklar (aktarılan cariler bu biçimle gelir). */
export function bagliFirmaCoz(notlar: string | undefined): string {
  const m = (notlar ?? "").match(/Bağlı firma \/ SMMM:\s*(.+?)(?=\s+(?:Diğer (?:e-posta|telefon):|Kaynak \()|$)/);
  return m ? m[1].trim().replace(/[.,;]$/, "") : "";
}

/** Belgenin kendi notu: önce kısa not alanı, yoksa formdaki "Notlar". */
export function belgeNotu(row: Record<string, string>): string {
  if (row.__not !== undefined) return row.__not;
  if (!row.__form) return "";
  try {
    return String((JSON.parse(row.__form) as { notlar?: unknown }).notlar ?? "").trim();
  } catch {
    return "";
  }
}

/**
 * Listede cari adının altındaki küçük not satırı. Belgenin notu varsa o, yoksa carinin bağlı olduğu
 * firma/SMMM soluk renkte gösterilir. Tıklanınca küçük bir pencerede düzenlenir; boşsa satırın üzerine
 * gelince "Not ekle" görünür. Tasarımı bozmamak için tek satır, kısaltılmış ve 11px.
 */
export function BelgeNotHucresi({
  ad,
  not,
  yedek,
  onKaydet,
}: {
  ad: string;
  not: string;
  /** Belgenin notu yokken gösterilecek bilgi (carinin bağlı firması) */
  yedek: string;
  onKaydet: (yeni: string) => void;
}) {
  const [hedef, setHedef] = useState<HTMLElement | null>(null);
  const gosterilen = not || yedek;
  const uzun = ad.length > 34;

  const ac = (e: React.MouseEvent<HTMLButtonElement>) => {
    const el = e.currentTarget;
    setHedef((h) => (h ? null : el));
  };

  return (
    <div className="flex min-w-0 max-w-[280px] flex-col">
      <span className="flex min-w-0 items-center gap-1.5">
        <span className={cn(uzun && "truncate")} title={uzun ? ad : undefined}>
          {ad}
        </span>
        {!gosterilen ? (
          // Not yoksa satır yüksekliği değişmesin: yalnızca satırın üzerine gelince adın yanında küçük bir düğme belirir
          <button
            type="button"
            onClick={ac}
            title="Not ekle"
            aria-label="Not ekle"
            className={cn(
              "flex shrink-0 items-center gap-0.5 rounded px-1 py-px text-[10.5px] font-medium text-muted-text opacity-0 transition-opacity hover:bg-muted-bg hover:text-primary focus-visible:opacity-100 group-hover:opacity-100",
              hedef && "opacity-100",
            )}
          >
            <Plus size={10} /> Not
          </button>
        ) : null}
      </span>
      {gosterilen ? (
        <button
          type="button"
          onClick={ac}
          title={`${gosterilen}\n(Düzenlemek için tıklayın)`}
          className="group/not mt-0.5 flex max-w-full items-center gap-1 text-left text-[11px] leading-tight text-muted-text hover:text-primary"
        >
          <span className={cn("truncate", !not && "opacity-80")}>{gosterilen}</span>
          <Pencil size={10} className="shrink-0 opacity-0 group-hover/not:opacity-100" />
        </button>
      ) : null}
      {hedef ? (
        <NotPenceresi
          hedef={hedef}
          baslangic={not || yedek}
          onClose={() => setHedef(null)}
          onKaydet={(m) => {
            onKaydet(m);
            setHedef(null);
          }}
        />
      ) : null}
    </div>
  );
}

function NotPenceresi({
  hedef,
  baslangic,
  onClose,
  onKaydet,
}: {
  hedef: HTMLElement;
  baslangic: string;
  onClose: () => void;
  onKaydet: (m: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [metin, setMetin] = useState(baslangic);
  const [konum, setKonum] = useState<{ top: number; left: number } | null>(null);

  useLayoutEffect(() => {
    const yerlestir = () => {
      const r = hedef.getBoundingClientRect();
      const h = ref.current?.offsetHeight ?? 170;
      const asagi = r.bottom + 6 + h < window.innerHeight - 8;
      setKonum({ top: asagi ? r.bottom + 6 : Math.max(8, r.top - 6 - h), left: Math.min(Math.max(8, r.left), window.innerWidth - GENISLIK - 8) });
    };
    yerlestir();
    const kaydir = (e: Event) => {
      if (ref.current && e.target instanceof Node && ref.current.contains(e.target)) return;
      yerlestir();
    };
    window.addEventListener("resize", yerlestir);
    window.addEventListener("scroll", kaydir, true);
    return () => {
      window.removeEventListener("resize", yerlestir);
      window.removeEventListener("scroll", kaydir, true);
    };
  }, [hedef]);

  useEffect(() => {
    const disari = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node) && !hedef.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", disari);
    return () => document.removeEventListener("mousedown", disari);
  }, [hedef, onClose]);

  const kaydet = () => onKaydet(metin.trim());

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Not"
      style={{ top: konum?.top ?? -9999, left: konum?.left ?? -9999, width: GENISLIK }}
      className="fixed z-[95] flex flex-col gap-2 rounded-xl border border-border bg-card p-3 shadow-[0_18px_50px_-16px_rgba(15,23,42,0.35)]"
    >
      <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
        <StickyNote size={13} className="text-primary" /> Not / açıklama
      </span>
      <textarea
        autoFocus
        value={metin}
        onChange={(e) => setMetin(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            kaydet();
          }
        }}
        rows={3}
        maxLength={500}
        placeholder="Ör. SMMM adı, teslimat notu, hatırlatma…"
        className="resize-none rounded-lg border border-border bg-background px-2.5 py-2 text-[13px] whitespace-normal outline-none focus:border-primary"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] text-muted-text">Enter: kaydet · Shift+Enter: alt satır</span>
        <div className="flex gap-1.5">
          {baslangic ? (
            <button type="button" onClick={() => onKaydet("")} className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-destructive-text hover:bg-destructive-bg">
              Sil
            </button>
          ) : null}
          <button type="button" onClick={kaydet} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B3696]">
            Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}
