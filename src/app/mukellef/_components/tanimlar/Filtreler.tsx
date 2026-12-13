"use client";

import { useMemo, useState } from "react";
import { Plus, Tag, Trash2 } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { SatirDuzenleModal } from "@/components/panel/SatirDuzenleModal";
import { cn } from "@/lib/utils";
import {
  COLOR_PALETTE,
  ColorSwatchPicker,
  ColorTagPill,
  inputClass,
  primaryButtonClass,
  type ColorSwatch,
} from "./shared";

export interface FiltreKategori {
  slug: string;
  label: string;
  seed: { ad: string; swatch: ColorSwatch }[];
}

export const KATEGORILER: FiltreKategori[] = [
  {
    slug: "gelir-faturasi",
    label: "Gelir Faturası Filtreleri",
    seed: [
      { ad: "Tahsil Edildi", swatch: COLOR_PALETTE[1] },
      { ad: "Vadesi Yaklaşan", swatch: COLOR_PALETTE[2] },
    ],
  },
  {
    slug: "gider-faturasi",
    label: "Gider Faturası Filtreleri",
    seed: [{ ad: "Ödeme Bekliyor", swatch: COLOR_PALETTE[6] }],
  },
  {
    slug: "teklif",
    label: "Teklif Filtreleri",
    seed: [
      { ad: "Onay Bekliyor", swatch: COLOR_PALETTE[2] },
      { ad: "Kabul Edildi", swatch: COLOR_PALETTE[1] },
    ],
  },
  {
    slug: "siparis",
    label: "Sipariş Filtreleri",
    seed: [{ ad: "Hazırlanıyor", swatch: COLOR_PALETTE[0] }],
  },
  {
    slug: "irsaliye",
    label: "İrsaliye Filtreleri",
    seed: [{ ad: "Sevk Edildi", swatch: COLOR_PALETTE[1] }],
  },
  {
    slug: "musteri-tedarikci",
    label: "Müşteri/Tedarikçi Filtreleri",
    seed: [
      { ad: "VIP Müşteri", swatch: COLOR_PALETTE[3] },
      { ad: "Riskli Bakiye", swatch: COLOR_PALETTE[5] },
    ],
  },
  {
    slug: "urun-hizmet",
    label: "Ürün/Hizmet Filtreleri",
    seed: [{ ad: "Kritik Stok", swatch: COLOR_PALETTE[5] }],
  },
  {
    slug: "proje",
    label: "Proje Filtreleri",
    seed: [{ ad: "Devam Ediyor", swatch: COLOR_PALETTE[0] }],
  },
  {
    slug: "personel",
    label: "Personel Filtreleri",
    seed: [{ ad: "İzinli", swatch: COLOR_PALETTE[7] }],
  },
  {
    slug: "gorev",
    label: "Görev Filtreleri",
    seed: [
      { ad: "Acil", swatch: COLOR_PALETTE[5] },
      { ad: "Beklemede", swatch: COLOR_PALETTE[7] },
    ],
  },
  {
    slug: "destek",
    label: "Destek Talebi Filtreleri",
    seed: [{ ad: "Yanıt Bekliyor", swatch: COLOR_PALETTE[2] }],
  },
  {
    slug: "genel",
    label: "Genel Etiketler",
    seed: [
      { ad: "Önemli", swatch: COLOR_PALETTE[5] },
      { ad: "Takipte", swatch: COLOR_PALETTE[3] },
    ],
  },
];

export function seedRowsFor(kategori: FiltreKategori) {
  return kategori.seed.map((s, i) => ({
    __rowId: `filtre-seed-${kategori.slug}-${i}`,
    Başlık: s.ad,
    Zemin: s.swatch.bg,
    Metin: s.swatch.fg,
  }));
}

export function Filtreler() {
  const store = useMukellefStore();
  const [activeKategori, setActiveKategori] = useState(KATEGORILER[0].slug);
  const [baslik, setBaslik] = useState("");
  const [swatch, setSwatch] = useState<ColorSwatch>(COLOR_PALETTE[0]);

  const kategori = KATEGORILER.find((k) => k.slug === activeKategori) ?? KATEGORILER[0];
  const storeKey = `tanimlar/filtreler/${kategori.slug}`;
  const seed = useMemo(() => seedRowsFor(kategori), [kategori]);
  const rows = store?.getExtraRows(storeKey, seed) ?? seed;

  const ekle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!baslik.trim()) return;
    store?.addExtraRow(
      storeKey,
      { __rowId: `filtre-${Date.now()}`, Başlık: baslik.trim(), Zemin: swatch.bg, Metin: swatch.fg },
      seed,
    );
    setBaslik("");
    store?.pushToast(`"${baslik.trim()}" filtresi eklendi.`, "success");
  };

  const sil = (rowId: string) => store?.deleteExtraRow(storeKey, rowId, seed);
  const [duzenlenen, setDuzenlenen] = useState<Record<string, string> | null>(null);
  const duzenlemeyiKaydet = (patch: Record<string, string>) => {
    if (!duzenlenen || !store) return;
    const renk = COLOR_PALETTE.find((c) => c.label === patch.Renk);
    store.updateExtraRow(
      storeKey,
      duzenlenen.__rowId!,
      { Başlık: patch.Başlık, ...(renk ? { Zemin: renk.bg, Metin: renk.fg } : {}) },
      seed,
    );
    store.pushToast("Kayıt güncellendi.", "success");
    setDuzenlenen(null);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_1fr]">
      <Card className="flex flex-col gap-1 p-2">
        <SectionLabel>
          <span className="px-2">Kategoriler</span>
        </SectionLabel>
        <div className="flex flex-col gap-0.5">
          {KATEGORILER.map((k) => (
            <button
              key={k.slug}
              type="button"
              onClick={() => setActiveKategori(k.slug)}
              className={cn(
                "rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors",
                k.slug === activeKategori ? "bg-[#EFF6FF] text-primary" : "text-foreground/80 hover:bg-muted-bg",
              )}
            >
              {k.label}
            </button>
          ))}
        </div>
      </Card>

      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
              <Tag size={16} />
            </div>
            <h3 className="text-sm font-bold text-foreground">{kategori.label}</h3>
          </div>
          <form onSubmit={ekle} className="flex flex-wrap items-end gap-3">
            <label className="flex flex-1 min-w-[180px] flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Başlık</span>
              <input
                value={baslik}
                onChange={(e) => setBaslik(e.target.value)}
                className={inputClass}
                placeholder="Filtre adı"
              />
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
          <span className="text-xs font-semibold text-muted-text">{rows.length} filtre tanımlı</span>
          {rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-text">Bu kategoride henüz filtre eklenmedi.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {rows.map((r) => (
                <div key={r.__rowId} className="group relative">
                  <button type="button" onClick={() => setDuzenlenen(r)} title="Düzenlemek için tıklayın">
                    <ColorTagPill label={r.Başlık} swatch={{ label: r.Başlık, bg: r.Zemin, fg: r.Metin }} />
                  </button>
                  <button
                    type="button"
                    onClick={() => sil(r.__rowId)}
                    aria-label={`${r.Başlık} filtresini sil`}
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
      {duzenlenen ? (
        <SatirDuzenleModal
          baslik="Filtre Tanımını Düzenle"
          satir={{ ...duzenlenen, Renk: COLOR_PALETTE.find((c) => c.bg === duzenlenen.Zemin)?.label ?? "" }}
          alanlar={[
            { key: "Başlık", label: "Başlık", zorunlu: true, genis: true },
            { key: "Renk", label: "Renk", tur: "secim", secenekler: COLOR_PALETTE.map((c) => c.label) },
          ]}
          onKaydet={duzenlemeyiKaydet}
          onClose={() => setDuzenlenen(null)}
        />
      ) : null}
    </div>
  );
}
