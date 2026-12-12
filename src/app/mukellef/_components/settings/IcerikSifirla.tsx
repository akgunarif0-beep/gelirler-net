"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2, Mail, MessageSquare, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { useMukellefStore } from "@/lib/mukellef-store";
import {
  icerikSifirla,
  icerikSifirlamaKoduGonder,
  sifirlamaKanallari,
  type SifirlamaKanali,
} from "@/app/actions/icerik-sifirla";
import { cn } from "@/lib/utils";

/** Ayarlar > Genel en altındaki "Tehlikeli Alan". */
export function IcerikSifirlaBolumu() {
  const store = useMukellefStore();
  const [acik, setAcik] = useState(false);
  const demo = store?.demo ?? true;

  return (
    <Card className="flex flex-col gap-3 border-[#FECACA]">
      <div className="flex items-center gap-2">
        <AlertTriangle size={16} className="text-destructive-text" />
        <h3 className="text-sm font-bold text-destructive-text">Tehlikeli Alan</h3>
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-[#FECACA] bg-destructive-bg/40 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-foreground">İçeriği sıfırla</span>
          <span className="text-xs text-muted-text">
            Faturalar, cariler, irsaliyeler, stok, personel, hatırlatıcılar, tanımlar ve ayarlar dahil panelinizdeki
            tüm veriler kalıcı olarak silinir. Bu işlem geri alınamaz. Hesabınız, lisansınız ve destek talepleriniz
            silinmez.
          </span>
        </div>
        <button
          type="button"
          disabled={demo}
          title={demo ? "Yönetici önizlemesinde kullanılamaz" : undefined}
          onClick={() => setAcik(true)}
          className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-destructive px-4 py-2 text-sm font-semibold text-white transition-colors hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 size={14} />
          İçeriği Sıfırla
        </button>
      </div>
      {acik ? <SifirlaModal onClose={() => setAcik(false)} /> : null}
    </Card>
  );
}

type Adim = "kanal" | "kod";

function SifirlaModal({ onClose }: { onClose: () => void }) {
  const store = useMukellefStore();
  const [adim, setAdim] = useState<Adim>("kanal");
  const [kanallar, setKanallar] = useState<{ email?: string; sms?: string | null } | null>(null);
  const [kanal, setKanal] = useState<SifirlamaKanali>("email");
  const [onay, setOnay] = useState("");
  const [kod, setKod] = useState("");
  const [hata, setHata] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);

  useEffect(() => {
    let iptal = false;
    void sifirlamaKanallari().then((k) => {
      if (iptal) return;
      if (k.ok) setKanallar({ email: k.email, sms: k.sms });
      else setHata("Bu işlem yalnızca kendi hesabınızla giriş yaptığınızda yapılabilir.");
    });
    return () => {
      iptal = true;
    };
  }, []);

  const kodGonder = async () => {
    setBekliyor(true);
    setHata(null);
    const sonuc = await icerikSifirlamaKoduGonder(kanal);
    setBekliyor(false);
    if (!sonuc.ok) {
      setHata(sonuc.hata ?? "Kod gönderilemedi.");
      return;
    }
    setAdim("kod");
  };

  const sifirla = async () => {
    setBekliyor(true);
    setHata(null);
    // Bekleyen otomatik kayıt, silinen verileri geri yazmasın.
    const surdur = store?.kaydiDurdur();
    const sonuc = await icerikSifirla(kod).catch(() => ({ ok: false, hata: "Bağlantı hatası." }));
    if (!sonuc.ok) {
      // Silme yapılmadı — otomatik kayda devam.
      surdur?.();
      setBekliyor(false);
      setHata(sonuc.hata ?? "İçerik sıfırlanamadı.");
      return;
    }
    store?.pushToast("Panel içeriği sıfırlandı.", "success");
    window.location.reload();
  };

  const onayMetni = "SIFIRLA";

  return (
    <Modal title="İçeriği Sıfırla" onClose={() => (bekliyor ? undefined : onClose())} maxWidth="max-w-md">
      <div className="flex flex-col gap-3.5">
        <p className="rounded-lg bg-destructive-bg px-3 py-2 text-xs font-medium text-destructive-text">
          Panelinizdeki tüm veriler kalıcı olarak silinecek. Bu işlem geri alınamaz.
        </p>

        {adim === "kanal" ? (
          <>
            <span className="text-sm font-medium text-foreground">Onay kodu nereye gönderilsin?</span>
            {!kanallar ? (
              <span className="flex items-center gap-2 text-xs text-muted-text">
                <Loader2 size={13} className="animate-spin" /> Yükleniyor...
              </span>
            ) : (
              <div className="flex flex-col gap-2">
                <KanalSecenegi
                  secili={kanal === "email"}
                  onClick={() => setKanal("email")}
                  ikon={<Mail size={15} />}
                  baslik="E-posta"
                  aciklama={kanallar.email ?? ""}
                />
                {kanallar.sms ? (
                  <KanalSecenegi
                    secili={kanal === "sms"}
                    onClick={() => setKanal("sms")}
                    ikon={<MessageSquare size={15} />}
                    baslik="SMS"
                    aciklama={kanallar.sms}
                  />
                ) : null}
              </div>
            )}
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="text-foreground">
                Onaylamak için <b>{onayMetni}</b> yazın
              </span>
              <input
                value={onay}
                onChange={(e) => setOnay(e.target.value)}
                autoComplete="off"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-destructive"
              />
            </label>
            {hata ? <p className="text-xs font-medium text-destructive-text">{hata}</p> : null}
            <button
              type="button"
              disabled={!kanallar || onay.trim().toLocaleUpperCase("tr-TR") !== onayMetni || bekliyor}
              onClick={kodGonder}
              className="flex items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {bekliyor ? <Loader2 size={14} className="animate-spin" /> : null}
              Onay Kodu Gönder
            </button>
          </>
        ) : (
          <>
            <span className="text-sm text-foreground">
              {kanal === "sms" ? kanallar?.sms : kanallar?.email} adresine gönderilen 6 haneli kodu girin. Kod 10 dakika
              geçerlidir.
            </span>
            <input
              value={kod}
              onChange={(e) => setKod(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="000000"
              className="rounded-lg border border-border bg-background px-3 py-2 text-center text-lg font-bold tracking-[0.4em] outline-none focus:border-destructive"
            />
            {hata ? <p className="text-xs font-medium text-destructive-text">{hata}</p> : null}
            <button
              type="button"
              disabled={kod.length !== 6 || bekliyor}
              onClick={sifirla}
              className="flex items-center justify-center gap-2 rounded-lg bg-destructive px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {bekliyor ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Tüm İçeriği Kalıcı Olarak Sil
            </button>
            <button
              type="button"
              disabled={bekliyor}
              onClick={() => {
                setAdim("kanal");
                setKod("");
                setHata(null);
              }}
              className="text-xs font-semibold text-muted-text hover:text-foreground"
            >
              Kodu tekrar gönder
            </button>
          </>
        )}
      </div>
    </Modal>
  );
}

function KanalSecenegi({
  secili,
  onClick,
  ikon,
  baslik,
  aciklama,
}: {
  secili: boolean;
  onClick: () => void;
  ikon: React.ReactNode;
  baslik: string;
  aciklama: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors",
        secili ? "border-destructive bg-destructive-bg/40" : "border-border hover:bg-muted-bg",
      )}
    >
      <span className={cn("text-muted-text", secili && "text-destructive-text")}>{ikon}</span>
      <span className="flex flex-col">
        <span className="text-sm font-semibold text-foreground">{baslik}</span>
        <span className="text-xs text-muted-text">{aciklama}</span>
      </span>
    </button>
  );
}
