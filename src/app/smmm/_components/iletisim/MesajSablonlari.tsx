"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { useSmmmStore, type IletisimKanali } from "@/lib/smmm-store";

const KANAL_TONU: Record<IletisimKanali, "info" | "warning" | "success"> = {
  "E-posta": "info",
  SMS: "warning",
  WhatsApp: "success",
};

export function MesajSablonlariTab() {
  const store = useSmmmStore();
  const sablonlar = store?.gonderimSablonlari ?? [];

  const [modalAcik, setModalAcik] = useState(false);
  const [ad, setAd] = useState("");
  const [kanal, setKanal] = useState<IletisimKanali>("E-posta");
  const [konu, setKonu] = useState("");
  const [icerik, setIcerik] = useState("");

  const ac = () => {
    setAd("");
    setKanal("E-posta");
    setKonu("");
    setIcerik("");
    setModalAcik(true);
  };

  const kaydet = () => {
    if (!ad.trim() || !icerik.trim()) {
      store?.pushToast("Lütfen şablon adı ve içeriğini girin.", "destructive");
      return;
    }
    store?.addSablon({ ad: ad.trim(), kanal, konu: kanal === "E-posta" ? konu.trim() : undefined, icerik: icerik.trim() });
    setModalAcik(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={ac}
        className="flex w-fit items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B7A70]"
      >
        <Plus size={13} />
        Yeni Şablon
      </button>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {sablonlar.map((s) => (
          <Card key={s.id} className="flex flex-col gap-2">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-bold text-foreground">{s.ad}</p>
              <Badge tone={KANAL_TONU[s.kanal]}>{s.kanal}</Badge>
            </div>
            {s.konu ? <p className="text-xs font-medium text-muted-text">Konu: {s.konu}</p> : null}
            <p className="line-clamp-3 text-xs text-foreground/70">{s.icerik}</p>
            <button
              type="button"
              onClick={() => store?.deleteSablon(s.id)}
              className="flex w-fit items-center gap-1.5 self-end text-[11px] font-semibold text-muted-text hover:text-destructive-text"
            >
              <Trash2 size={11} />
              Sil
            </button>
          </Card>
        ))}
      </div>

      {modalAcik ? (
        <Modal title="Yeni Mesaj Şablonu" onClose={() => setModalAcik(false)}>
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Şablon Adı
              <input
                value={ad}
                onChange={(e) => setAd(e.target.value)}
                placeholder="Örn. Beyanname Hatırlatma"
                autoFocus
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              Kanal
              <select
                value={kanal}
                onChange={(e) => setKanal(e.target.value as IletisimKanali)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              >
                <option value="E-posta">E-posta</option>
                <option value="SMS">SMS</option>
                <option value="WhatsApp">WhatsApp</option>
              </select>
            </label>
            {kanal === "E-posta" ? (
              <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
                Konu
                <input
                  value={konu}
                  onChange={(e) => setKonu(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
                />
              </label>
            ) : null}
            <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
              İçerik
              <textarea
                value={icerik}
                onChange={(e) => setIcerik(e.target.value)}
                rows={4}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488]"
              />
            </label>
            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalAcik(false)}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted-bg"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={kaydet}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B7A70]"
              >
                Kaydet
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
