"use client";

import { Calendar, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { useSmmmStore, type ZamanlanmisGonderim } from "@/lib/smmm-store";

const DURUM_TONU: Record<ZamanlanmisGonderim["durum"], "warning" | "success" | "muted"> = {
  Bekliyor: "warning",
  Gönderildi: "success",
  "İptal Edildi": "muted",
};

export function ZamanlanmisGonderimlerTab() {
  const store = useSmmmStore();
  const liste = store?.zamanlanmisGonderimler ?? [];

  if (liste.length === 0) {
    return (
      <Card className="flex flex-col items-center gap-2 py-10 text-center">
        <Calendar size={22} className="text-muted-text" />
        <p className="text-sm font-semibold text-foreground">Zamanlanmış bir gönderim yok</p>
        <p className="max-w-sm text-xs text-muted-text">
          &quot;Toplu Gönderim&quot; sekmesinde &quot;İleri tarihli (zamanlanmış) gönderim&quot; kutucuğunu işaretleyip
          bir tarih/saat seçerek buraya bir gönderim ekleyebilirsiniz.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {liste.map((z) => (
        <Card key={z.id} className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-foreground">{z.konu}</p>
              <p className="text-xs text-muted-text">
                {z.kanallar.join(" + ")} · {z.aliciAdlari.length} alıcı · Planlanan: {z.planlananZaman}
              </p>
            </div>
            <Badge tone={DURUM_TONU[z.durum]}>{z.durum}</Badge>
          </div>
          <p className="rounded-lg bg-muted-bg px-3 py-2 text-xs text-foreground/80">{z.mesaj}</p>
          {z.durum === "Bekliyor" ? (
            <button
              type="button"
              onClick={() => store?.zamanlanmisIptalEt(z.id)}
              className="flex w-fit items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-destructive-text hover:text-destructive-text"
            >
              <X size={12} />
              İptal Et
            </button>
          ) : null}
        </Card>
      ))}
    </div>
  );
}
