"use client";

import { useState } from "react";
import { Check, CircleCheck, CircleX, Loader2, TriangleAlert, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { isnetIrsaliyeYanitGonder, type ReceiptAdviceDurumu } from "@/lib/isnet-eirsaliye-servisi";

/** Gelen e-İrsaliyeler > kayıt detayında gösterilen "irsaliye yanıtı" iş
 * akışı — İsNet'in ReceiptAdvice modelini yansıtır (bkz.
 * src/lib/isnet-eirsaliye-servisi.ts). Gerçek serviste malı teslim alan
 * taraf, gönderilen DespatchAdvice'a (e-İrsaliye) karşılık bir ReceiptAdvice
 * ("irsaliye yanıtı") gönderir: Tamamı Kabul, Kısmi Kabul (eksik/hasarlı
 * teslimat) veya Red. Bu demo ortamında gerçek bir SOAP çağrısı yapılmaz —
 * yalnızca satıra kalıcı olmayan bir `kabulDurumu` alanı yazılır (bkz.
 * DocumentListPage.tsx'in `receiptAdviceWorkflow` dalı), tıpkı Gelen
 * e-Faturalar'daki kabul/red panelinde olduğu gibi. */
export function GelenIrsaliyeKabulPaneli({
  row,
  onRowPatched,
}: {
  row: Record<string, string>;
  onRowPatched: (patch: Record<string, string>) => void;
}) {
  const store = useMukellefStore();
  const kabulDurumu = row.kabulDurumu ?? "Bekliyor";
  const [gonderiliyor, setGonderiliyor] = useState<ReceiptAdviceDurumu | null>(null);
  const [asama, setAsama] = useState<"durum" | "kismi-form">("durum");
  const [eksikAciklama, setEksikAciklama] = useState("");

  const yanitGonder = async (durum: ReceiptAdviceDurumu) => {
    setGonderiliyor(durum);
    const sonuc = await isnetIrsaliyeYanitGonder(row.ettn ?? row.__rowId ?? "", durum);
    setGonderiliyor(null);
    onRowPatched({ kabulDurumu: durum, receiptAdviceEttn: sonuc.yanitEttn });
    setAsama("durum");
    store?.pushToast(
      `"${row.irsaliyeSeriNo}" için irsaliye yanıtı (demo) gönderildi — ${durum}. Yanıt ETTN: ${sonuc.yanitEttn}. Bu bir simülasyondur, göndericiye gerçekte iletilmez.`,
      durum === "Reddedildi" ? "destructive" : "success",
    );
  };

  if (kabulDurumu === "Kabul Edildi" || kabulDurumu === "Kısmi Kabul Edildi") {
    return (
      <Card className="flex items-center gap-2.5 border-success/30 bg-[#ECFDF5] text-success">
        <CircleCheck size={16} className="shrink-0" />
        <span className="text-xs font-semibold">
          Bu irsaliyeye {kabulDurumu === "Kısmi Kabul Edildi" ? "kısmi kabul" : "kabul"} yanıtı (ReceiptAdvice,
          demo) gönderildi.
        </span>
      </Card>
    );
  }

  if (kabulDurumu === "Reddedildi") {
    return (
      <Card className="flex items-center gap-2.5 border-destructive-text/30 bg-destructive-bg text-destructive-text">
        <CircleX size={16} className="shrink-0" />
        <span className="text-xs font-semibold">Bu irsaliyeye red yanıtı (ReceiptAdvice, demo) gönderildi.</span>
      </Card>
    );
  }

  if (asama === "kismi-form") {
    return (
      <Card className="flex flex-col gap-3">
        <div>
          <h3 className="text-sm font-bold text-foreground">Kısmi Kabul — Eksik/Hasarlı Teslimat</h3>
          <p className="text-xs text-muted-text">
            Gerçek ReceiptAdvice&apos;ta satır bazlı ReceivedQuantity/ShortQuantity/RejectedQuantity alanları
            bildirilir; bu demo ortamında kalem bazlı veri tutulmadığından yalnızca bir açıklama girin.
          </p>
        </div>
        <label className="flex flex-col gap-1 text-xs font-semibold text-muted-text">
          Eksik/Hasar Açıklaması
          <textarea
            value={eksikAciklama}
            onChange={(e) => setEksikAciklama(e.target.value)}
            placeholder="Örn. 2 koli eksik teslim edildi."
            rows={3}
            autoFocus
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setAsama("durum")}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted-bg"
          >
            <X size={13} />
            Geri
          </button>
          <button
            type="button"
            disabled={!eksikAciklama.trim() || gonderiliyor !== null}
            onClick={() => yanitGonder("Kısmi Kabul Edildi")}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:opacity-60"
          >
            {gonderiliyor ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
            Yanıtı Gönder
          </button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-3">
      <h3 className="text-sm font-bold text-foreground">İrsaliye Yanıtı (ReceiptAdvice)</h3>
      <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
        <TriangleAlert size={15} className="mt-0.5 shrink-0" />
        <span>
          <strong>Demo/Simülasyon:</strong> Aşağıdaki yanıt İsNet&apos;in SendReceiptAdviceXml servisini model
          alır ancak gönderene gerçekte iletilmez.
        </span>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={gonderiliyor !== null}
          onClick={() => yanitGonder("Kabul Edildi")}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-success px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
        >
          {gonderiliyor === "Kabul Edildi" ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
          Tamamını Kabul Et
        </button>
        <button
          type="button"
          disabled={gonderiliyor !== null}
          onClick={() => setAsama("kismi-form")}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
        >
          Kısmi Kabul Et
        </button>
        <button
          type="button"
          disabled={gonderiliyor !== null}
          onClick={() => yanitGonder("Reddedildi")}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-destructive px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60"
        >
          {gonderiliyor === "Reddedildi" ? <Loader2 size={14} className="animate-spin" /> : <X size={14} />}
          Reddet
        </button>
      </div>
    </Card>
  );
}
