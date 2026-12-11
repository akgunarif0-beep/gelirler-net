"use client";

import { useState } from "react";
import {
  BarChart4,
  Boxes,
  Check,
  CreditCard,
  Factory,
  Landmark,
  Mail,
  MessageSquare,
  Plug,
  Plus,
  QrCode,
  Receipt,
  RotateCcw,
  Send,
  Signature,
  Smartphone,
  Stamp,
  Trash2,
  Truck,
  Users2,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Card, PageHeading, SectionLabel } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useKurucuStore } from "@/lib/kurucu-store";
import {
  MARKET_KIND_LABELS,
  useMarketCatalog,
  type MarketProduct,
  type MarketProductKind,
} from "@/lib/market-catalog";
import { useMarketTeklifleri } from "@/lib/teklif-talep-store";
import { MarketTeklifleriTab } from "./MarketTeklifleriTab";

const ICONS: Record<string, LucideIcon> = {
  Factory,
  QrCode,
  Users2,
  BarChart4,
  Truck,
  Smartphone,
  CreditCard,
  Boxes,
  MessageSquare,
  Receipt,
  Signature,
  Stamp,
  Mail,
  Plug,
  Zap,
  Landmark,
  Send,
};

const ICON_OPTIONS = Object.keys(ICONS);
const KIND_OPTIONS: MarketProductKind[] = ["modul", "entegrasyon", "kontor", "sertifika"];

function PriceInput({
  value,
  onCommit,
}: {
  value: number;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));
  // Tracks the `value` prop as of the last render, so a change coming
  // from outside this input (e.g. "Varsayılana Sıfırla", or the same
  // product edited elsewhere) can be detected and applied to `draft`
  // during render — the React-recommended way to reset derived state
  // when a prop changes, without the extra render pass an effect would
  // add (see "Adjusting state when a prop changes" in the React docs).
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setDraft(String(value));
  }

  const commitIfValid = (raw: string) => {
    const n = Number(raw);
    if (raw.trim() !== "" && !Number.isNaN(n) && n >= 0 && n !== value) {
      onCommit(n);
    }
  };

  return (
    <input
      type="number"
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        // Commit as soon as a valid number is typed, not only on blur —
        // this makes the sync to the Mükellef Market page immediate and
        // removes any dependency on the blur event actually firing
        // before the admin navigates away.
        commitIfValid(e.target.value);
      }}
      onBlur={() => {
        const n = Number(draft);
        if (Number.isNaN(n) || n < 0 || draft.trim() === "") setDraft(String(value));
      }}
      className="w-24 rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
    />
  );
}

const VIEW_TABS = [
  { slug: "katalog", label: "Katalog" },
  { slug: "teklifler", label: "Teklifler" },
] as const;

export function MarketManagementSection() {
  const store = useKurucuStore();
  const { products, updateProduct, updateTierPrice, addProduct, removeProduct, resetCatalog } = useMarketCatalog();
  const { teklifler } = useMarketTeklifleri();
  const bekleyenTeklifSayisi = teklifler.filter((t) => t.durum === "Beklemede").length;
  const [view, setView] = useState<(typeof VIEW_TABS)[number]["slug"]>("katalog");
  const [addOpen, setAddOpen] = useState(false);
  const [draft, setDraft] = useState({
    name: "",
    description: "",
    kind: "modul" as MarketProductKind,
    icon: "Boxes",
    price: "",
    unit: "",
  });

  const submitAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) return;
    const product: MarketProduct = {
      id: `custom-${Date.now()}`,
      kind: draft.kind,
      name: draft.name.trim(),
      description: draft.description.trim() || "—",
      icon: draft.icon,
      price: draft.price ? Number(draft.price) : 0,
      unit: draft.unit || undefined,
      active: true,
      custom: true,
    };
    addProduct(product);
    store?.pushToast(`${product.name} Market kataloğuna eklendi.`, "success");
    setAddOpen(false);
    setDraft({ name: "", description: "", kind: "modul", icon: "Boxes", price: "", unit: "" });
  };

  const grouped = KIND_OPTIONS.map((kind) => ({
    kind,
    items: products.filter((p) => p.kind === kind),
  })).filter((g) => g.items.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading
          title="Market Yönetimi"
          subtitle="Mükellef panelindeki Market sayfasında satışa sunulan ürün ve hizmetlerin fiyatlarını yönetin."
        />
        {view === "katalog" ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                resetCatalog();
                store?.pushToast("Katalog varsayılan fiyatlara sıfırlandı.", "info");
              }}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
            >
              <RotateCcw size={13} />
              Varsayılana Sıfırla
            </button>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <Plus size={13} />
              Yeni Ürün/Hizmet Ekle
            </button>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-2">
        {VIEW_TABS.map((t) => (
          <button
            key={t.slug}
            type="button"
            onClick={() => setView(t.slug)}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              view === t.slug
                ? "border-primary bg-[#EFF6FF] text-primary"
                : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary"
            }`}
          >
            {t.label}
            {t.slug === "teklifler" && bekleyenTeklifSayisi > 0 ? (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
                {bekleyenTeklifSayisi}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {view === "teklifler" ? (
        <MarketTeklifleriTab />
      ) : (
        <>
          <div className="flex items-start gap-2 rounded-lg bg-[#EFF6FF] px-3.5 py-2.5 text-xs font-medium text-primary">
            Buradaki fiyat değişiklikleri anında tüm mükelleflerin Market sayfasına yansır. Örneğin e-Belge kontör
            fiyatını güncellediğinizde, her kullanıcının Ayarlar → Market sayfasında yeni fiyat görünür.
          </div>

          {grouped.map(({ kind, items }) => (
        <Card key={kind} className="flex flex-col gap-3">
          <SectionLabel>{MARKET_KIND_LABELS[kind].toUpperCase()}</SectionLabel>
          <div className="flex flex-col gap-2.5">
            {items.map((p) => {
              const Icon = ICONS[p.icon] ?? Boxes;
              return (
                <div key={p.id} className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
                        <Icon size={16} />
                      </div>
                      <div className="flex flex-col">
                        <span className="flex items-center gap-1.5 text-sm font-bold text-foreground">
                          {p.name}
                          {p.custom ? (
                            <span className="rounded-full bg-muted-bg px-1.5 py-0.5 text-[10px] font-semibold text-muted-text">
                              Özel
                            </span>
                          ) : null}
                        </span>
                        <span className="text-xs text-muted-text">{p.description}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {p.kind !== "kontor" ? (
                        <>
                          <PriceInput value={p.price ?? 0} onCommit={(v) => updateProduct(p.id, { price: v })} />
                          <span className="text-xs text-muted-text">{p.unit}</span>
                        </>
                      ) : null}
                      {p.custom ? (
                        <button
                          type="button"
                          onClick={() => {
                            removeProduct(p.id);
                            store?.pushToast(`${p.name} kataloğdan kaldırıldı.`, "destructive");
                          }}
                          aria-label={`${p.name} sil`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                        >
                          <Trash2 size={14} />
                        </button>
                      ) : null}
                    </div>
                  </div>

                  {p.kind === "kontor" && p.tiers ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                      {p.tiers.map((t) => (
                        <div
                          key={t.id}
                          className="flex flex-col items-center gap-1 rounded-lg border border-border bg-card px-2 py-2"
                        >
                          <span className="text-[11px] font-semibold text-muted-text">
                            {t.miktar.toLocaleString("tr-TR")} {p.unit}
                          </span>
                          <div className="flex items-center gap-1">
                            <span className="text-xs text-muted-text">₺</span>
                            <PriceInput value={t.fiyat} onCommit={(v) => updateTierPrice(p.id, t.id, v)} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Card>
          ))}
        </>
      )}

      {addOpen ? (
        <Modal title="Yeni Ürün/Hizmet Ekle" onClose={() => setAddOpen(false)}>
          <form onSubmit={submitAdd} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Ürün/Hizmet Adı</span>
              <input
                value={draft.name}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                required
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Açıklama</span>
              <input
                value={draft.description}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Kategori</span>
                <select
                  value={draft.kind}
                  onChange={(e) => setDraft((p) => ({ ...p, kind: e.target.value as MarketProductKind }))}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  {KIND_OPTIONS.filter((k) => k !== "kontor").map((k) => (
                    <option key={k} value={k}>
                      {MARKET_KIND_LABELS[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">İkon</span>
                <select
                  value={draft.icon}
                  onChange={(e) => setDraft((p) => ({ ...p, icon: e.target.value }))}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  {ICON_OPTIONS.map((i) => (
                    <option key={i} value={i}>
                      {i}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Fiyat (₺)</span>
                <input
                  type="number"
                  value={draft.price}
                  onChange={(e) => setDraft((p) => ({ ...p, price: e.target.value }))}
                  required
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Birim</span>
                <input
                  value={draft.unit}
                  onChange={(e) => setDraft((p) => ({ ...p, unit: e.target.value }))}
                  placeholder="opsiyonel, örn. kullanıcı başı (süre belirtmeyin)"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            </div>
            <button
              type="submit"
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <Check size={14} />
              Kataloğa Ekle
            </button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
