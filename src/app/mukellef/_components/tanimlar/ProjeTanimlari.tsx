"use client";

import { useMemo, useState } from "react";
import { FolderKanban, Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { COLOR_PALETTE, ColorSwatchPicker, ColorTagPill, inputClass, primaryButtonClass, type ColorSwatch } from "./shared";

export const PROJE_TANIMLARI_STORE_KEY = "tanimlar/proje-tanimlari";
const STORE_KEY = PROJE_TANIMLARI_STORE_KEY;

export const PROJE_TANIMLARI_SEED = [
  { __rowId: "proje-seed-1", Başlık: "Merkez Ofis Projesi", Zemin: COLOR_PALETTE[0].bg, Metin: COLOR_PALETTE[0].fg },
  { __rowId: "proje-seed-2", Başlık: "Şube Açılışı Projesi", Zemin: COLOR_PALETTE[1].bg, Metin: COLOR_PALETTE[1].fg },
  { __rowId: "proje-seed-3", Başlık: "Depo Genişletme Projesi", Zemin: COLOR_PALETTE[2].bg, Metin: COLOR_PALETTE[2].fg },
];

export function ProjeTanimlari() {
  const store = useMukellefStore();
  const [baslik, setBaslik] = useState("");
  const [swatch, setSwatch] = useState<ColorSwatch>(COLOR_PALETTE[0]);

  const seed = useMemo(() => PROJE_TANIMLARI_SEED, []);
  const rows = store?.getExtraRows(STORE_KEY, seed) ?? seed;

  const ekle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!baslik.trim()) return;
    store?.addExtraRow(
      STORE_KEY,
      { __rowId: `proje-${Date.now()}`, Başlık: baslik.trim(), Zemin: swatch.bg, Metin: swatch.fg },
      seed,
    );
    setBaslik("");
    store?.pushToast(`"${baslik.trim()}" proje tanımı eklendi.`, "success");
  };

  const sil = (rowId: string) => store?.deleteExtraRow(STORE_KEY, rowId, seed);

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <FolderKanban size={16} />
          </div>
          <div className="flex flex-col">
            <h3 className="text-sm font-bold text-foreground">Proje Tanımları</h3>
            <p className="text-xs text-muted-text">Fatura, gider ve görevleri ilişkilendirebileceğiniz proje etiketleri.</p>
          </div>
        </div>
        <form onSubmit={ekle} className="flex flex-wrap items-end gap-3">
          <label className="flex flex-1 min-w-[180px] flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Başlık</span>
            <input value={baslik} onChange={(e) => setBaslik(e.target.value)} className={inputClass} placeholder="Proje adı" />
          </label>
          <div className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Renk</span>
            <ColorSwatchPicker value={swatch} onChange={setSwatch} />
          </div>
          <button type="submit" className={primaryButtonClass}>
            <Plus size={13} />
            Ekle
          </button>
        </form>
      </Card>

      <Card className="flex flex-col gap-3">
        <span className="text-xs font-semibold text-muted-text">{rows.length} proje tanımlı</span>
        {rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-text">Henüz proje tanımı eklenmedi.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {rows.map((r) => (
              <div key={r.__rowId} className="group relative">
                <ColorTagPill label={r.Başlık} swatch={{ label: r.Başlık, bg: r.Zemin, fg: r.Metin }} />
                <button
                  type="button"
                  onClick={() => sil(r.__rowId)}
                  aria-label={`${r.Başlık} projesini sil`}
                  className="absolute -right-1.5 -top-1.5 hidden h-4 w-4 items-center justify-center rounded-full bg-card text-muted-text shadow group-hover:flex hover:text-destructive-text"
                >
                  <Trash2 size={10} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
