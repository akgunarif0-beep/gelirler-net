"use client";

import { useState } from "react";
import { Building2, ImagePlus, Palette, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore } from "@/lib/mukellef-store";
import { logoKucult } from "@/lib/logo";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { useTeklifTasarim, type TeklifTasarim } from "./teklif-ortak";

/** Teklif formunun üstündeki "Teklif Veren" kartı. */
export function TeklifVerenKarti() {
  const [tasarim] = useTeklifTasarim();
  const [acik, setAcik] = useState(false);
  const eksik = !tasarim.unvan;

  return (
    <Card className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex h-16 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-white">
        {tasarim.logoDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={tasarim.logoDataUrl} alt="Logo" className="max-h-14 max-w-[150px] object-contain" />
        ) : (
          <span className="flex flex-col items-center text-[11px] text-muted-text">
            <ImagePlus size={16} />
            Logo yok
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[11px] font-bold uppercase tracking-wide text-muted-text">Teklif Veren</div>
        <div className={eksik ? "text-sm font-semibold text-destructive-text" : "text-sm font-bold text-foreground"}>
          {tasarim.unvan || "Firma bilgileriniz girilmemiş"}
        </div>
        <div className="truncate text-xs text-muted-text">
          {[tasarim.adres, tasarim.telefon, tasarim.eposta, tasarim.website].filter(Boolean).join(" · ") ||
            "Teklif çıktısının üst kısmında görünecek bilgileri girin."}
        </div>
      </div>
      <button type="button" onClick={() => setAcik(true)} className={`${primaryButtonClass} shrink-0`}>
        <Palette size={13} />
        Teklif Tasarımı / Logo
      </button>
      {acik ? <TeklifTasarimModal onClose={() => setAcik(false)} /> : null}
    </Card>
  );
}

const ALANLAR: { anahtar: keyof TeklifTasarim; etiket: string; ipucu?: string; genis?: boolean; cok?: boolean }[] = [
  { anahtar: "unvan", etiket: "Firma Ünvanı", genis: true },
  { anahtar: "adres", etiket: "Adres", genis: true, cok: true },
  { anahtar: "telefon", etiket: "Telefon" },
  { anahtar: "gsm", etiket: "GSM" },
  { anahtar: "eposta", etiket: "E-posta" },
  { anahtar: "website", etiket: "Web Sitesi" },
  { anahtar: "vergiDairesi", etiket: "Vergi Dairesi" },
  { anahtar: "vergiNo", etiket: "Vergi No" },
  { anahtar: "baslik", etiket: "Teklif Başlığı", ipucu: "Gri bantta görünür, ör. Fiyat Teklifi, Proforma" },
  { anahtar: "altBilgi", etiket: "Alt Bilgi Metni", ipucu: "Her sayfanın altında görünür (boşsa web adresi)" },
  {
    anahtar: "varsayilanAciklama",
    etiket: "Varsayılan Teklif Açıklaması",
    ipucu: "Yeni teklifte açıklama alanına otomatik yazılır. Her satır çıktıda ayrı bir madde olur.",
    genis: true,
    cok: true,
  },
  {
    anahtar: "varsayilanOdemeBilgileri",
    etiket: "Ödeme / Banka Bilgileri",
    ipucu: "Her teklifin en altında \"Ödeme Bilgileri\" kutusunda görünür (banka, IBAN, hesap sahibi vb.)",
    genis: true,
    cok: true,
  },
];

export function TeklifTasarimModal({ onClose }: { onClose: () => void }) {
  const store = useMukellefStore();
  const [tasarim, setTasarim] = useTeklifTasarim();
  const [taslak, setTaslak] = useState<TeklifTasarim>(tasarim);

  const logoSec = async (file: File | undefined) => {
    if (!file) return;
    try {
      const url = await logoKucult(file);
      setTaslak((t) => ({ ...t, logoDataUrl: url }));
    } catch {
      store?.pushToast("Logo okunamadı. PNG, JPG veya SVG bir dosya deneyin.", "destructive");
    }
  };

  const firmaBilgilerindenDoldur = () => {
    const f = store?.firmaBilgileri;
    if (!f) return;
    setTaslak((t) => ({
      ...t,
      unvan: f.unvan,
      adres: f.adresler?.[0]?.detay ?? "",
      telefon: f.telefon,
      eposta: f.eposta,
      website: f.website,
      vergiDairesi: f.vergiDairesi,
      vergiNo: f.vergiNo,
      logoDataUrl: t.logoDataUrl ?? store?.genelAyarlar?.logoDataUrl ?? null,
    }));
  };

  const kaydet = () => {
    setTasarim({ ...taslak });
    store?.pushToast("Teklif tasarımı kaydedildi.", "success");
    onClose();
  };

  return (
    <Modal title="Teklif Tasarımı" onClose={onClose} maxWidth="max-w-2xl">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-foreground">Logo</span>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-20 w-48 items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-white">
              {taslak.logoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={taslak.logoDataUrl} alt="Logo önizleme" className="max-h-[72px] max-w-[180px] object-contain" />
              ) : (
                <span className="text-xs text-muted-text">Logo seçilmedi</span>
              )}
            </div>
            <label className={`${secondaryButtonClass} cursor-pointer`}>
              <ImagePlus size={13} />
              Logo Yükle
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  void logoSec(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            {taslak.logoDataUrl ? (
              <button
                type="button"
                onClick={() => setTaslak((t) => ({ ...t, logoDataUrl: null }))}
                className="flex items-center gap-1 text-xs font-semibold text-destructive-text hover:underline"
              >
                <Trash2 size={12} />
                Kaldır
              </button>
            ) : null}
          </div>
          <span className="text-[11px] text-muted-text">
            Yatay ve şeffaf arka planlı (PNG) logo en iyi sonucu verir. Logo teklifin sol üst köşesinde görünür.
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
          <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
            <Building2 size={14} />
            Teklif Veren (Firmanız)
          </span>
          <button type="button" onClick={firmaBilgilerindenDoldur} className="text-xs font-semibold text-primary hover:underline">
            Firma Bilgileri&apos;nden doldur
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ALANLAR.map((a) => (
            <label key={a.anahtar} className={`flex flex-col gap-1.5 text-sm ${a.genis ? "sm:col-span-2" : ""}`}>
              <span className="font-medium text-foreground">{a.etiket}</span>
              {a.cok ? (
                <textarea
                  rows={a.anahtar === "adres" ? 2 : 4}
                  value={String(taslak[a.anahtar] ?? "")}
                  onChange={(e) => setTaslak((t) => ({ ...t, [a.anahtar]: e.target.value }))}
                  className={`${inputClass} resize-y`}
                />
              ) : (
                <input
                  value={String(taslak[a.anahtar] ?? "")}
                  onChange={(e) => setTaslak((t) => ({ ...t, [a.anahtar]: e.target.value }))}
                  className={inputClass}
                />
              )}
              {a.ipucu ? <span className="text-[11px] text-muted-text">{a.ipucu}</span> : null}
            </label>
          ))}
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-3">
          <button type="button" onClick={onClose} className={secondaryButtonClass}>
            Vazgeç
          </button>
          <button type="button" onClick={kaydet} className={primaryButtonClass}>
            Kaydet
          </button>
        </div>
      </div>
    </Modal>
  );
}
