"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronUp, Inbox, Loader2, Mail, Phone, RefreshCw } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { kurucuIletisimDurum, kurucuIletisimMesajlari, type IletisimMesaji } from "@/app/actions/iletisim";

const DURUM: Record<IletisimMesaji["durum"], { ad: string; sinif: string }> = {
  yeni: { ad: "Yeni", sinif: "bg-warning-bg-strong text-warning-text" },
  okundu: { ad: "Okundu", sinif: "bg-muted-bg text-muted-text" },
  yanitlandi: { ad: "Yanıtlandı", sinif: "bg-success-bg text-success-text" },
};
const tarih = (iso: string) => new Date(iso).toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Kurucu > Destek Talepleri altında: web sitesi iletişim formundan gelen mesajlar. */
export function IletisimGelenKutusu() {
  const [liste, setListe] = useState<IletisimMesaji[] | null>(null);
  const [hata, setHata] = useState(false);
  const [acik, setAcik] = useState<number | null>(null);
  const [filtre, setFiltre] = useState<"hepsi" | IletisimMesaji["durum"]>("hepsi");

  const uygula = useCallback((r: IletisimMesaji[] | null) => {
    if (r) setListe(r);
    else setHata(true);
  }, []);
  const yenile = useCallback(() => kurucuIletisimMesajlari().then(uygula).catch(() => setHata(true)), [uygula]);
  useEffect(() => {
    let iptal = false;
    kurucuIletisimMesajlari()
      .then((r) => !iptal && uygula(r))
      .catch(() => !iptal && setHata(true));
    return () => {
      iptal = true;
    };
  }, [uygula]);

  const durumYap = async (m: IletisimMesaji, durum: IletisimMesaji["durum"]) => {
    setListe((l) => l?.map((x) => (x.id === m.id ? { ...x, durum } : x)) ?? l);
    await kurucuIletisimDurum(m.id, durum).catch(() => undefined);
  };

  const yeniSayisi = liste?.filter((m) => m.durum === "yeni").length ?? 0;
  const gorunen = (liste ?? []).filter((m) => filtre === "hepsi" || m.durum === filtre);

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Inbox size={16} className="text-primary" />
          <SectionLabel>WEB SİTESİ İLETİŞİM FORMU {yeniSayisi ? `(${yeniSayisi} yeni)` : ""}</SectionLabel>
        </div>
        <div className="flex items-center gap-1.5">
          {(["hepsi", "yeni", "okundu", "yanitlandi"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFiltre(f)}
              className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", filtre === f ? "bg-primary text-white" : "bg-muted-bg text-muted-text hover:text-foreground")}
            >
              {f === "hepsi" ? "Hepsi" : DURUM[f].ad}
            </button>
          ))}
          <button type="button" onClick={() => void yenile()} className="ml-1 rounded-lg border border-border p-1.5 text-muted-text hover:text-primary" aria-label="Yenile">
            <RefreshCw size={13} />
          </button>
        </div>
      </div>
      {liste === null ? (
        <div className="flex items-center gap-2 py-3 text-xs text-muted-text">
          {hata ? "Mesajlar okunamadı." : (
            <>
              <Loader2 size={14} className="animate-spin" /> Yükleniyor…
            </>
          )}
        </div>
      ) : gorunen.length === 0 ? (
        <p className="py-3 text-xs text-muted-text">{liste.length ? "Bu filtrede mesaj yok." : "Henüz iletişim formundan mesaj gelmedi."}</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          {gorunen.map((m) => (
            <div key={m.id} className="border-b border-border last:border-b-0">
              <button
                type="button"
                onClick={() => {
                  setAcik(acik === m.id ? null : m.id);
                  if (m.durum === "yeni") void durumYap(m, "okundu");
                }}
                className="flex w-full flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2.5 text-left text-xs hover:bg-muted-bg/50"
              >
                <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", DURUM[m.durum].sinif)}>{DURUM[m.durum].ad}</span>
                <span className={cn("font-semibold text-foreground", m.durum === "yeni" && "font-bold")}>{m.adSoyad}</span>
                {m.sirket ? <span className="text-muted-text">· {m.sirket}</span> : null}
                <span className="text-muted-text">· {m.konu}</span>
                <span className="ml-auto text-muted-text">{tarih(m.createdAt)}</span>
                {acik === m.id ? <ChevronUp size={14} className="text-muted-text" /> : <ChevronDown size={14} className="text-muted-text" />}
              </button>
              {acik === m.id ? (
                <div className="flex flex-col gap-3 bg-muted-bg/30 px-4 pb-4 pt-1 text-sm">
                  <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">{m.mesaj}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <a
                      href={`mailto:${m.eposta}?subject=${encodeURIComponent(`Re: ${m.konu} — gelirler.net`)}`}
                      onClick={() => void durumYap(m, "yanitlandi")}
                      className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-semibold text-white hover:bg-[#1B3696]"
                    >
                      <Mail size={12} /> {m.eposta}
                    </a>
                    {m.telefon ? (
                      <a href={`tel:${m.telefon.replace(/[^\d+]/g, "")}`} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 font-semibold text-foreground/80 hover:border-primary hover:text-primary">
                        <Phone size={12} /> {m.telefon}
                      </a>
                    ) : null}
                    <span className="ml-auto flex gap-1.5">
                      {m.durum !== "yanitlandi" ? (
                        <button type="button" onClick={() => void durumYap(m, "yanitlandi")} className="rounded-lg border border-border px-2.5 py-1.5 font-semibold text-foreground/80 hover:border-primary hover:text-primary">
                          Yanıtlandı işaretle
                        </button>
                      ) : null}
                      {m.durum !== "yeni" ? (
                        <button type="button" onClick={() => void durumYap(m, "yeni")} className="rounded-lg border border-border px-2.5 py-1.5 font-semibold text-foreground/80 hover:border-primary hover:text-primary">
                          Okunmadı yap
                        </button>
                      ) : null}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
