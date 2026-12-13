"use client";

import { useEffect, useState } from "react";
import { Copy, ExternalLink, Loader2, Save } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { firmaSayfasiAyariGetir, firmaSayfasiAyariKaydet } from "@/app/actions/firma-sayfasi";
import { slugUret, type FirmaSayfasiAyari } from "@/lib/firma-sayfasi";
import { useMukellefStore } from "@/lib/mukellef-store";

/** Ayarlar > Firma Bilgileri > Firma Tanıtım Sayfası (/firma/<adres>) */
export function FirmaTanitimAyarlari({ unvan }: { unvan: string }) {
  const store = useMukellefStore();
  const demo = store?.demo ?? true;
  const [ayar, setAyar] = useState<FirmaSayfasiAyari | null>(null);
  const [kayitli, setKayitli] = useState<FirmaSayfasiAyari | null>(null);
  const [hata, setHata] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [origin, setOrigin] = useState("https://gelirler.net");

  useEffect(() => {
    const t = setTimeout(() => setOrigin(window.location.origin), 0);
    if (demo) return () => clearTimeout(t);
    let iptal = false;
    void firmaSayfasiAyariGetir().then((s) => {
      if (iptal) return;
      if (!s.ok) {
        setHata(s.hata);
        return;
      }
      const a = { ...s.ayar, slug: s.ayar.slug || slugUret(unvan) };
      setAyar(a);
      setKayitli(s.kayitli ? s.ayar : null);
    });
    return () => {
      iptal = true;
      clearTimeout(t);
    };
    // unvan yalnızca ilk öneri için kullanılır
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo]);

  const guncelle = (p: Partial<FirmaSayfasiAyari>) => setAyar((a) => (a ? { ...a, ...p } : a));
  const url = kayitli ? `${origin}/firma/${kayitli.slug}` : "";
  const degisti = JSON.stringify(ayar) !== JSON.stringify(kayitli);

  const kaydet = async () => {
    if (!ayar) return;
    setKaydediliyor(true);
    const s = await firmaSayfasiAyariKaydet(ayar);
    setKaydediliyor(false);
    if (!s.ok) {
      store?.pushToast(s.hata, "destructive");
      return;
    }
    setKayitli(ayar);
    store?.pushToast(ayar.yayinda ? "Firma tanıtım sayfası yayında." : "Firma tanıtım sayfası ayarları kaydedildi (yayında değil).", "success");
  };

  const kopyala = async () => {
    try {
      await navigator.clipboard.writeText(url);
      store?.pushToast("Bağlantı kopyalandı.", "success");
    } catch {
      store?.pushToast(url, "info");
    }
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-bold text-foreground">Firma Tanıtım Sayfası</h3>
        <p className="text-xs text-muted-text">
          Müşterilerinizle paylaşabileceğiniz herkese açık firma sayfası. Ünvan, logo, iletişim, adres ve sosyal medya
          bilgileri bu sayfadaki (kaydedilmiş) firma bilgilerinden gelir.
        </p>
      </div>

      {demo ? (
        <p className="text-xs text-muted-text">Yönetici önizlemesinde firma sayfası yayınlanamaz.</p>
      ) : hata ? (
        <p className="text-xs text-destructive-text">{hata}</p>
      ) : !ayar ? (
        <p className="flex items-center gap-2 text-xs text-muted-text">
          <Loader2 size={13} className="animate-spin" /> Yükleniyor...
        </p>
      ) : (
        <>
          <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5">
            <span className="text-sm font-medium text-foreground">Sayfayı yayınla</span>
            <Toggle checked={ayar.yayinda} onChange={() => guncelle({ yayinda: !ayar.yayinda })} label="Sayfayı yayınla" />
          </div>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Sayfa Adresi</span>
            <div className="flex items-stretch overflow-hidden rounded-lg border border-border focus-within:border-primary">
              <span className="flex items-center bg-muted-bg px-3 text-xs text-muted-text">{origin.replace(/^https?:\/\//, "")}/firma/</span>
              <input
                value={ayar.slug}
                onChange={(e) => guncelle({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "") })}
                maxLength={60}
                className="min-w-0 flex-1 bg-background px-3 py-2 text-sm outline-none"
              />
            </div>
            <span className="text-[11px] text-muted-text">Küçük harf, rakam ve tire; en az 3 karakter.</span>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Hakkımızda</span>
            <textarea
              value={ayar.hakkimizda}
              onChange={(e) => guncelle({ hakkimizda: e.target.value })}
              rows={3}
              maxLength={2000}
              placeholder="Firmanızı birkaç cümleyle tanıtın (isteğe bağlı)"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <span className="text-xs font-medium text-foreground">Vergi bilgilerini göster</span>
              <Toggle checked={ayar.vergiGoster} onChange={() => guncelle({ vergiGoster: !ayar.vergiGoster })} label="Vergi bilgilerini göster" />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <span className="text-xs font-medium text-foreground">Banka / IBAN bilgilerini göster</span>
              <Toggle checked={ayar.bankaGoster} onChange={() => guncelle({ bankaGoster: !ayar.bankaGoster })} label="Banka bilgilerini göster" />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void kaydet()}
              disabled={kaydediliyor || !degisti}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:opacity-50"
            >
              {kaydediliyor ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              Sayfa Ayarlarını Kaydet
            </button>
            {kayitli?.yayinda ? (
              <>
                <code className="min-w-[200px] flex-1 truncate rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-text">
                  {url}
                </code>
                <button
                  type="button"
                  onClick={() => void kopyala()}
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
                >
                  <Copy size={13} />
                  Kopyala
                </button>
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-white transition-colors hover:opacity-90"
                  style={{ background: "#059669" }}
                >
                  <ExternalLink size={13} />
                  Sayfayı Aç
                </a>
              </>
            ) : (
              <span className="text-xs text-muted-text">Sayfa yayında değil; yayınlayıp kaydettiğinizde bağlantı burada görünür.</span>
            )}
          </div>
          <p className="text-[11px] text-muted-text">
            Firma bilgilerinde yaptığınız değişiklikler (Kaydet&apos;e bastıktan birkaç saniye sonra) sayfaya otomatik yansır.
          </p>
        </>
      )}
    </Card>
  );
}
