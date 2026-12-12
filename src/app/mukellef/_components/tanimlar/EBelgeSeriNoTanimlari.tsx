"use client";

import { useState } from "react";
import { FileStack, Plus, Trash2 } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useMukellefStore, useKaliciDurum } from "@/lib/mukellef-store";
import { cn } from "@/lib/utils";
import { avatarColorFor, inputClass, primaryButtonClass } from "./shared";

interface Seri {
  id: string;
  ad: string;
  onEk: string;
  varsayilan: boolean;
}

interface DocType {
  slug: string;
  label: string;
}

const DOC_TYPES: DocType[] = [
  { slug: "e-fatura", label: "E-Fatura Seri No Tanımları" },
  { slug: "e-arsiv-fatura", label: "E-Arşiv Fatura Seri No Tanımları" },
  { slug: "e-irsaliye", label: "E-İrsaliye Seri No Tanımları" },
  { slug: "e-ihracat", label: "E-İhracat Seri No Tanımları" },
];

const INITIAL_SERILER: Record<string, Seri[]> = {
  "e-fatura": [
    { id: "s-aks", ad: "AKS", onEk: "AKS2026", varsayilan: true },
    { id: "s-eft", ad: "EFT", onEk: "EFT2026", varsayilan: false },
  ],
  "e-arsiv-fatura": [],
  "e-irsaliye": [],
  "e-ihracat": [],
};

export function EBelgeSeriNoTanimlari() {
  const store = useMukellefStore();
  const [activeType, setActiveType] = useState(DOC_TYPES[0].slug);
  const [seriler, setSeriler] = useKaliciDurum<Record<string, Seri[]>>("tanimlar/ebelge-seri-no", INITIAL_SERILER, { "e-fatura": [], "e-arsiv-fatura": [], "e-irsaliye": [], "e-ihracat": [] });
  const [formOpen, setFormOpen] = useState(false);
  const [ad, setAd] = useState("");
  const [onEk, setOnEk] = useState("");
  const [varsayilan, setVarsayilan] = useState(false);

  const docType = DOC_TYPES.find((d) => d.slug === activeType) ?? DOC_TYPES[0];
  const list = seriler[activeType] ?? [];

  const setDefault = (id: string) => {
    setSeriler((prev) => ({
      ...prev,
      [activeType]: (prev[activeType] ?? []).map((s) => ({ ...s, varsayilan: s.id === id })),
    }));
  };

  const sil = (id: string) => {
    setSeriler((prev) => ({ ...prev, [activeType]: (prev[activeType] ?? []).filter((s) => s.id !== id) }));
    store?.pushToast("Seri no tanımı silindi.", "info");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ad.trim() || !onEk.trim()) {
      store?.pushToast("Lütfen seri adı ve ön ekini girin.", "destructive");
      return;
    }
    setSeriler((prev) => {
      const current = prev[activeType] ?? [];
      const next: Seri[] = [
        { id: `seri-${Date.now()}`, ad: ad.trim(), onEk: onEk.trim(), varsayilan },
        ...(varsayilan ? current.map((s) => ({ ...s, varsayilan: false })) : current),
      ];
      return { ...prev, [activeType]: next };
    });
    setFormOpen(false);
    setAd("");
    setOnEk("");
    setVarsayilan(false);
    store?.pushToast(`${docType.label} için yeni seri eklendi.`, "success");
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
      <Card className="flex flex-col gap-1 p-2">
        <SectionLabel>
          <span className="px-2">Belge Türleri</span>
        </SectionLabel>
        <div className="flex flex-col gap-0.5">
          {DOC_TYPES.map((d) => (
            <button
              key={d.slug}
              type="button"
              onClick={() => {
                setActiveType(d.slug);
                setFormOpen(false);
              }}
              className={cn(
                "flex items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors",
                d.slug === activeType ? "bg-[#EFF6FF] text-primary" : "text-foreground/80 hover:bg-muted-bg",
              )}
            >
              {d.label}
              <span className="text-[10px] font-bold text-muted-text">{seriler[d.slug]?.length ?? 0}</span>
            </button>
          ))}
        </div>
      </Card>

      <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-3 p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
                <FileStack size={16} />
              </div>
              <h3 className="text-sm font-bold text-foreground">{docType.label}</h3>
            </div>
            <button type="button" onClick={() => setFormOpen((v) => !v)} className={primaryButtonClass}>
              <Plus size={13} />
              Seri No Ekle
            </button>
          </div>

          <div className="flex flex-col gap-1.5 px-5 pb-4">
            {list.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-text">Bu belge türü için tanımlı seri yok.</p>
            ) : (
              list.map((s) => {
                const avatar = avatarColorFor(s.ad);
                return (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5">
                    <div className="flex items-center gap-3">
                      <div
                        style={{ background: avatar.bg, color: avatar.fg }}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold"
                      >
                        {s.ad.slice(0, 3).toUpperCase()}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold text-foreground">{s.ad}</span>
                        <span className="text-xs text-muted-text">Ön Ek: {s.onEk}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.varsayilan ? (
                        <Badge tone="success">Varsayılan</Badge>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setDefault(s.id)}
                          className="text-xs font-semibold text-primary hover:underline"
                        >
                          Varsayılan Yap
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => sil(s.id)}
                        aria-label={`${s.ad} sil`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {formOpen ? (
          <Card className="flex flex-col gap-3.5">
            <h3 className="text-sm font-bold text-foreground">Yeni Seri No — {docType.label}</h3>
            <form onSubmit={submit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Seri Adı</span>
                <input value={ad} onChange={(e) => setAd(e.target.value)} placeholder="Örn. AKS" required className={inputClass} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Seri Ön Eki</span>
                <input value={onEk} onChange={(e) => setOnEk(e.target.value)} placeholder="Örn. AKS2026" required className={inputClass} />
              </label>
              <label className="flex items-center gap-2.5 pt-6 text-sm sm:col-span-2">
                <input type="checkbox" checked={varsayilan} onChange={(e) => setVarsayilan(e.target.checked)} className="h-4 w-4 rounded border-border accent-[#22368F]" />
                <span className="font-medium text-foreground">Bu seriyi varsayılan yap</span>
              </label>
              <div className="sm:col-span-2">
                <button type="submit" className={primaryButtonClass}>
                  <Plus size={13} />
                  Kaydet
                </button>
              </div>
            </form>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
