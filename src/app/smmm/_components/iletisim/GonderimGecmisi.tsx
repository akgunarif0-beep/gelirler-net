"use client";

import { useState } from "react";
import { CircleCheck, CircleX, MailOpen, Send as SendIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { useSmmmStore, type GonderimKaydi } from "@/lib/smmm-store";

const DURUM_IKON: Record<GonderimKaydi["aliciDurumlari"][number]["durum"], React.ElementType> = {
  Görüldü: MailOpen,
  İletildi: SendIcon,
  Başarısız: CircleX,
};

const DURUM_RENK: Record<GonderimKaydi["aliciDurumlari"][number]["durum"], string> = {
  Görüldü: "text-success",
  İletildi: "text-primary",
  Başarısız: "text-destructive-text",
};

export function GonderimGecmisiTab() {
  const store = useSmmmStore();
  const gecmis = store?.gonderimGecmisi ?? [];
  const [detay, setDetay] = useState<GonderimKaydi | null>(null);

  if (gecmis.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-2 py-10 text-center">
        <SendIcon size={22} className="text-muted-text" />
        <p className="text-sm font-semibold text-foreground">Henüz bir gönderim yapılmadı</p>
        <p className="max-w-sm text-xs text-muted-text">
          &quot;Toplu Gönderim&quot; sekmesinden mükelleflerinize e-posta, SMS veya WhatsApp ile bir mesaj gönderin —
          burada görülme (okunma) durumuyla birlikte listelenecektir.
        </p>
      </Card>
    );
  }

  return (
    <>
      <DataTable
        columns={[
          { key: "konu", label: "Konu" },
          { key: "kanallar", label: "Kanallar" },
          { key: "aliciSayisi", label: "Alıcı Sayısı" },
          { key: "gorulmeOrani", label: "Görülme Oranı" },
          { key: "gonderimZamani", label: "Gönderim Zamanı" },
        ]}
        rows={gecmis.map((g) => ({
          __rowId: g.id,
          konu: g.konu,
          kanallar: g.kanallar.join(", "),
          aliciSayisi: String(g.aliciSayisi),
          gorulmeOrani: `${g.aliciDurumlari.filter((a) => a.durum === "Görüldü").length}/${g.aliciDurumlari.length}`,
          gonderimZamani: g.gonderimZamani,
        }))}
        rowKey={(row) => row.__rowId}
        onRowClick={(row) => setDetay(gecmis.find((g) => g.id === row.__rowId) ?? null)}
      />

      {detay ? (
        <Modal title={detay.konu} onClose={() => setDetay(null)} maxWidth="max-w-lg">
          <div className="flex flex-col gap-3">
            <p className="text-xs text-muted-text">
              {detay.kanallar.join(" + ")} · {detay.gonderimZamani} · {detay.aliciSayisi} alıcı
            </p>
            <p className="rounded-lg bg-muted-bg px-3 py-2 text-xs text-foreground/80">{detay.mesajOzeti}</p>
            <div className="flex flex-col divide-y divide-border">
              {detay.aliciDurumlari.map((a, i) => {
                const Icon = DURUM_IKON[a.durum];
                return (
                  <div key={`${a.mukellefAdi}-${a.kanal}-${i}`} className="flex flex-col gap-0.5 py-2.5 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-foreground">
                        {a.mukellefAdi} <span className="text-[11px] font-normal text-muted-text">({a.kanal})</span>
                      </span>
                      <span className={`flex items-center gap-1 text-xs font-semibold ${DURUM_RENK[a.durum]}`}>
                        <Icon size={12} />
                        {a.durum}
                      </span>
                    </div>
                    {a.durum === "Görüldü" ? (
                      <span className="flex items-center gap-1 text-[11px] text-muted-text">
                        <CircleCheck size={11} />
                        {a.gorulmeZamani} · {a.cihaz} · {a.ip}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </Modal>
      ) : null}
    </>
  );
}
