"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Shapes, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass } from "./shared";

interface Varyant {
  id: string;
  ad: string;
  degerler: string;
}

export function VaryantTanimlari() {
  const store = useMukellefStore();
  const [varyantlar, setVaryantlar] = useState<Varyant[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [ad, setAd] = useState("");
  const [degerler, setDegerler] = useState("");

  const sil = (id: string) => {
    setVaryantlar((prev) => prev.filter((v) => v.id !== id));
    store?.pushToast("Varyant tanımı silindi.", "info");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ad.trim() || !degerler.trim()) {
      store?.pushToast("Lütfen varyant adı ve değerlerini girin.", "destructive");
      return;
    }
    setVaryantlar((prev) => [{ id: `varyant-${Date.now()}`, ad: ad.trim(), degerler: degerler.trim() }, ...prev]);
    setCreateOpen(false);
    setAd("");
    setDegerler("");
    store?.pushToast("Yeni varyant tanımı eklendi.", "success");
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <Shapes size={16} />
          </div>
          <div className="flex flex-col">
            <h3 className="text-sm font-bold text-foreground">Varyant Tanımları</h3>
            <p className="text-xs text-muted-text">Ürünleriniz için renk, beden gibi varyant seçeneklerini tanımlayın.</p>
          </div>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className={primaryButtonClass}>
          <Plus size={13} />
          Yeni Ekle
        </button>
      </div>

      {varyantlar.length === 0 ? (
        <p className="py-10 text-center text-sm text-muted-text">Henüz varyant tanımı eklenmedi.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {varyantlar.map((v) => (
            <div key={v.id} className="flex items-center justify-between rounded-lg border border-border bg-background px-3.5 py-2.5">
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-foreground">{v.ad}</span>
                <span className="text-xs text-muted-text">{v.degerler}</span>
              </div>
              <button type="button" onClick={() => sil(v.id)} aria-label={`${v.ad} sil`} className="text-muted-text hover:text-destructive-text">
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <Link href="/mukellef/urun-hizmet/urunler" className="flex w-fit items-center gap-1.5 text-xs font-semibold text-muted-text transition-colors hover:text-primary">
        <ArrowLeft size={13} />
        Geri Git
      </Link>

      {createOpen ? (
        <Modal title="Yeni Varyant Tanımı" onClose={() => setCreateOpen(false)}>
          <form onSubmit={submit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Varyant Adı</span>
              <input value={ad} onChange={(e) => setAd(e.target.value)} placeholder="Örn. Renk, Beden" required className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Değerler</span>
              <input
                value={degerler}
                onChange={(e) => setDegerler(e.target.value)}
                placeholder="Örn. Kırmızı, Mavi, Yeşil (virgülle ayırın)"
                required
                className={inputClass}
              />
            </label>
            <button type="submit" className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]">
              <Plus size={14} />
              Kaydet
            </button>
          </form>
        </Modal>
      ) : null}
    </Card>
  );
}
