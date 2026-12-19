"use client";

import { useState } from "react";
import { Ban, CheckCircle2, Eye, Loader2, Pencil, Trash2 } from "lucide-react";
import { useKurucuStore } from "@/lib/kurucu-store";
import { kurucuHesapDurum } from "@/app/actions/kurucu-hesap";
import type { HesapSekmesi } from "./HesapYonetimModal";

const ikon =
  "flex h-7 w-7 items-center justify-center rounded-lg text-muted-text transition-colors hover:bg-muted-bg disabled:opacity-40";

/** Tablo satırı işlemleri: görüntüle, düzenle, aktif/pasif, sil. */
export function HesapIslemleri({
  email,
  durum,
  onAc,
}: {
  email: string;
  durum: string;
  onAc: (email: string, sekme: HesapSekmesi) => void;
}) {
  const store = useKurucuStore();
  const [mesgul, setMesgul] = useState(false);
  const durumDegistir = async (yeni: "aktif" | "pasif") => {
    setMesgul(true);
    try {
      const s = await kurucuHesapDurum(email, yeni);
      if (s.ok) {
        store?.pushToast(yeni === "aktif" ? "Hesap etkinleştirildi." : "Hesap pasife alındı.", yeni === "aktif" ? "success" : "info");
        await store?.hesaplariYenile();
      } else store?.pushToast(s.hata, "destructive");
    } finally {
      setMesgul(false);
    }
  };
  return (
    <div className="flex items-center justify-end gap-0.5">
      {durum === "onay_bekliyor" ? (
        <button
          type="button"
          disabled={mesgul}
          onClick={() => void durumDegistir("aktif")}
          className="mr-1 flex items-center gap-1 rounded-lg border border-[#A7F3D0] bg-success-bg px-2 py-1 text-xs font-semibold text-success-text hover:bg-success hover:text-white"
        >
          {mesgul ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />} Onayla
        </button>
      ) : null}
      <button type="button" title="Bilgileri gör" aria-label="Bilgileri gör" className={`${ikon} hover:text-primary`} onClick={() => onAc(email, "genel")}>
        <Eye size={14} />
      </button>
      <button type="button" title="Düzenle" aria-label="Düzenle" className={`${ikon} hover:text-primary`} onClick={() => onAc(email, "duzenle")}>
        <Pencil size={14} />
      </button>
      {durum === "aktif" ? (
        <button type="button" title="Pasife al" aria-label="Pasife al" disabled={mesgul} className={`${ikon} hover:text-warning-text`} onClick={() => void durumDegistir("pasif")}>
          {mesgul ? <Loader2 size={14} className="animate-spin" /> : <Ban size={14} />}
        </button>
      ) : durum === "pasif" ? (
        <button type="button" title="Etkinleştir" aria-label="Etkinleştir" disabled={mesgul} className={`${ikon} hover:text-success-text`} onClick={() => void durumDegistir("aktif")}>
          {mesgul ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle2 size={14} />}
        </button>
      ) : null}
      <button type="button" title="Sil" aria-label="Sil" className={`${ikon} hover:bg-destructive-bg hover:text-destructive-text`} onClick={() => onAc(email, "guvenlik")}>
        <Trash2 size={14} />
      </button>
    </div>
  );
}
