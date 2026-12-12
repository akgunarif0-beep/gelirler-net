"use client";

import { useState } from "react";
import { FileText, Plus, StickyNote, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore, useKaliciDurum } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "./shared";

const NOT_TIPLERI = ["Fatura", "Teklif", "Sipariş", "İrsaliye"] as const;
type NotTipi = (typeof NOT_TIPLERI)[number];

interface TanimliNot {
  id: string;
  tip: NotTipi;
  baslik: string;
  icerik: string;
}

const DEFAULT_NOTLAR: TanimliNot[] = [
  {
    id: "n1",
    tip: "Fatura",
    baslik: "Hesap Bilgisi",
    icerik: "Ödemelerinizi aşağıdaki IBAN'a yapabilirsiniz: TR12 0006 4000 0011 2345 6789 01 — Gelirler A.Ş.",
  },
];

export function TanimliNotlar() {
  const store = useMukellefStore();
  const [notlar, setNotlar] = useKaliciDurum<TanimliNot[]>("tanimlar/notlar", DEFAULT_NOTLAR, []);
  const [createOpen, setCreateOpen] = useState(false);
  const [tip, setTip] = useState<NotTipi>("Fatura");
  const [baslik, setBaslik] = useState("");
  const [icerik, setIcerik] = useState("");

  const sil = (id: string) => {
    setNotlar((prev) => prev.filter((n) => n.id !== id));
    store?.pushToast("Not silindi.", "info");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!baslik.trim() || !icerik.trim()) {
      store?.pushToast("Lütfen başlık ve içerik girin.", "destructive");
      return;
    }
    setNotlar((prev) => [{ id: `not-${Date.now()}`, tip, baslik: baslik.trim(), icerik: icerik.trim() }, ...prev]);
    setCreateOpen(false);
    setBaslik("");
    setIcerik("");
    store?.pushToast("Tanımlı not oluşturuldu.", "success");
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <StickyNote size={16} />
          </div>
          <div className="flex flex-col">
            <h3 className="text-sm font-bold text-foreground">Tanımlı Notlar</h3>
            <p className="text-xs text-muted-text">Belge yazdırırken tek tıkla ekleyebileceğiniz hazır metinler.</p>
          </div>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className={primaryButtonClass}>
          <Plus size={13} />
          Not Oluştur
        </button>
      </div>

      {notlar.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted-text">Henüz tanımlı not eklenmedi.</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {notlar.map((n) => (
            <div key={n.id} className="flex flex-col gap-2 rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText size={14} className="text-primary" />
                  <span className="text-sm font-bold text-foreground">{n.baslik}</span>
                </div>
                <button type="button" onClick={() => sil(n.id)} aria-label={`${n.baslik} sil`} className="text-muted-text hover:text-destructive-text">
                  <Trash2 size={13} />
                </button>
              </div>
              <Badge tone="info" className="w-fit">
                {n.tip}
              </Badge>
              <p className="line-clamp-3 text-xs text-muted-text">{n.icerik}</p>
            </div>
          ))}
        </div>
      )}

      {createOpen ? (
        <Modal title="Not Oluştur" onClose={() => setCreateOpen(false)}>
          <form onSubmit={submit} className="flex flex-col gap-3.5">
            <div className="flex overflow-hidden rounded-lg border border-border">
              {NOT_TIPLERI.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTip(t)}
                  className={`flex-1 px-3 py-2 text-xs font-semibold transition-colors ${
                    tip === t ? "bg-primary text-white" : "bg-card text-foreground/80 hover:bg-muted-bg"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Başlık</span>
              <input value={baslik} onChange={(e) => setBaslik(e.target.value)} required className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">İçerik</span>
              <textarea value={icerik} onChange={(e) => setIcerik(e.target.value)} rows={4} required className={inputClass} />
            </label>
            <div className="flex items-center gap-2">
              <button type="submit" className={primaryButtonClass}>
                <Plus size={13} />
                Kaydet
              </button>
              <button type="button" onClick={() => setCreateOpen(false)} className={secondaryButtonClass}>
                Vazgeç
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
    </Card>
  );
}
