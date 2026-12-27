"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ExternalLink, ImageUp, Loader2, QrCode, Save, Trash2, XCircle } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { kurucuEtbisDurumu, kurucuEtbisKaydet } from "@/app/actions/etbis";

const girdi = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";
const AZAMI = 300 * 1024;

/**
 * Kurucu > Ayarlar > Genel > ETBİS. ETBİS kaydından sonra verilen QR kodlu logo ve doğrulama bağlantısı burada girilir;
 * "Sitede göster" açıkken herkese açık sayfaların alt bilgisinde görünür. ETBİS'in verdiği HTML kodu doğrudan
 * yapıştırılabilir ya da görsel dosyası ve bağlantı ayrı ayrı girilebilir.
 */
export function EtbisAyarlari() {
  const [yuklendi, setYuklendi] = useState(false);
  const [aktif, setAktif] = useState(false);
  const [link, setLink] = useState("");
  const [gorsel, setGorsel] = useState("");
  const [yeniGorsel, setYeniGorsel] = useState("");
  const [html, setHtml] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [mesaj, setMesaj] = useState<{ ok: boolean; metin: string } | null>(null);
  const dosyaRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let iptal = false;
    kurucuEtbisDurumu()
      .then((d) => {
        if (iptal || !d) return;
        setAktif(d.aktif);
        setLink(d.link);
        setGorsel(d.gorsel);
        setYuklendi(true);
      })
      .catch(() => setYuklendi(true));
    return () => {
      iptal = true;
    };
  }, []);

  const dosyaSec = (f: File | undefined) => {
    setMesaj(null);
    if (!f) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(f.type)) return setMesaj({ ok: false, metin: "PNG, JPG, WEBP ya da GIF bir görsel seçin." });
    if (f.size > AZAMI) return setMesaj({ ok: false, metin: "Görsel en fazla 300 KB olabilir." });
    const r = new FileReader();
    r.onload = () => setYeniGorsel(String(r.result));
    r.readAsDataURL(f);
  };

  const kaydet = async (ek?: { gorseliSil?: boolean; aktif?: boolean }) => {
    setKaydediliyor(true);
    setMesaj(null);
    const hedefAktif = ek?.aktif ?? aktif;
    const r = await kurucuEtbisKaydet({ aktif: hedefAktif, link, gorsel: yeniGorsel || undefined, html: html || undefined, gorseliSil: ek?.gorseliSil }).catch(() => ({
      ok: false as const,
      hata: "Sunucuya ulaşılamadı.",
    }));
    setKaydediliyor(false);
    if (!r.ok) return setMesaj({ ok: false, metin: r.hata });
    const d = await kurucuEtbisDurumu().catch(() => null);
    if (d) {
      setAktif(d.aktif);
      setLink(d.link);
      setGorsel(d.gorsel);
    }
    setYeniGorsel("");
    setHtml("");
    if (dosyaRef.current) dosyaRef.current.value = "";
    setMesaj({ ok: true, metin: hedefAktif ? "Kaydedildi — logo sitenin alt bilgisinde görünüyor." : "Kaydedildi." });
  };

  const onizleme = yeniGorsel || gorsel;

  return (
    <Card className="flex max-w-3xl flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <QrCode size={16} className="text-primary" />
          <SectionLabel>ETBİS KAYDI</SectionLabel>
        </div>
        <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", aktif && gorsel ? "bg-success-bg text-success-text" : "bg-muted-bg text-muted-text")}>
          {aktif && gorsel ? "Sitede gösteriliyor" : "Sitede gösterilmiyor"}
        </span>
      </div>
      <p className="text-xs leading-relaxed text-muted-text">
        Elektronik Ticaret Bilgi Sistemi&apos;ne (ETBİS) kayıt sonrası verilen QR kodlu logo, herkese açık sayfaların alt bilgisinde gösterilir. ETBİS&apos;in
        &quot;sitenize ekleyin&quot; kodunu aşağıya yapıştırabilir ya da logoyu ve doğrulama bağlantısını ayrı ayrı girebilirsiniz.
      </p>

      {!yuklendi ? (
        <div className="flex items-center gap-2 text-xs text-muted-text">
          <Loader2 size={14} className="animate-spin" /> Yükleniyor…
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[140px_1fr]">
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-[150px] w-[130px] items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-muted-bg/40 p-1.5">
              {onizleme ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={onizleme} alt="ETBİS QR logosu önizleme" className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="text-center text-[11px] text-muted-text">Logo yok</span>
              )}
            </div>
            {yeniGorsel ? <span className="text-[11px] font-semibold text-warning-text">Kaydedilmedi</span> : null}
          </div>

          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">QR kodlu logo (PNG/JPG, en fazla 300 KB)</span>
              <input ref={dosyaRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => dosyaSec(e.target.files?.[0])} className="text-xs" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Doğrulama bağlantısı</span>
              <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://etbis.eticaret.gov.tr/sitedogrulama/..." className={girdi} />
              {link ? (
                <a href={link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline">
                  <ExternalLink size={11} /> Bağlantıyı aç
                </a>
              ) : null}
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">ya da ETBİS&apos;in verdiği HTML kodu</span>
              <textarea
                value={html}
                onChange={(e) => setHtml(e.target.value)}
                rows={3}
                placeholder={'<div id="ETBIS"><a href="https://etbis.eticaret.gov.tr/sitedogrulama/..."><img src="data:image/jpeg;base64,..."/></a></div>'}
                className={cn(girdi, "font-mono text-[11px]")}
              />
              <span className="text-[11px] text-muted-text">Kod yapıştırılırsa bağlantı ve logo otomatik alınır (yukarıda ayrıca girdiğiniz değerler önceliklidir).</span>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={aktif} onChange={(e) => setAktif(e.target.checked)} />
              <span className="font-medium text-foreground">Sitede göster</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={kaydediliyor}
                onClick={() => void kaydet()}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3696] disabled:opacity-50"
              >
                {kaydediliyor ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} Kaydet
              </button>
              {gorsel ? (
                <button
                  type="button"
                  disabled={kaydediliyor}
                  onClick={() => void kaydet({ gorseliSil: true, aktif: false })}
                  className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground/80 hover:border-destructive hover:text-destructive-text disabled:opacity-50"
                >
                  <Trash2 size={13} /> Logoyu kaldır
                </button>
              ) : null}
              <button type="button" onClick={() => dosyaRef.current?.click()} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary sm:hidden">
                <ImageUp size={13} /> Logo seç
              </button>
              {mesaj ? (
                <span className={cn("flex items-center gap-1 text-xs font-medium", mesaj.ok ? "text-success-text" : "text-destructive-text")}>
                  {mesaj.ok ? <CheckCircle2 size={13} /> : <XCircle size={13} />} {mesaj.metin}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
