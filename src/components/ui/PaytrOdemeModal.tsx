"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { paytrOdemeBaslat } from "@/app/actions/paytr";
import { SOZLESME_SURUMU, yasalLink } from "@/lib/yasal-sabitler";

declare global {
  interface Window {
    iFrameResize?: (opts: object, selector: string | HTMLElement) => void;
  }
}

/**
 * PayTR güvenli ödeme formu (iFrame API). Kart bilgileri PayTR'nin kendi
 * sayfasında girilir; gelirler.net kart bilgisi görmez ve saklamaz. Ödeme
 * tamamlanınca PayTR, iFrame içini /lisans-satin-al/sonuc sayfasına yönlendirir.
 */
export function PaytrOdemeModal({
  baslik,
  ozet,
  tutarEtiketi,
  plan,
  donem,
  onClose,
}: {
  baslik: string;
  ozet: string;
  tutarEtiketi: string;
  plan: string;
  donem: "aylik" | "yillik";
  onClose: () => void;
}) {
  const [onay, setOnay] = useState(false);
  const [basladi, setBasladi] = useState(false);
  const [token, setToken] = useState("");
  const [test, setTest] = useState(false);
  const [hata, setHata] = useState("");
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!basladi) return;
    let iptal = false;
    paytrOdemeBaslat(plan, donem, SOZLESME_SURUMU)
      .then((s) => {
        if (iptal) return;
        if (s.ok) {
          setToken(s.token);
          setTest(s.testMode);
        } else setHata(s.hata);
      })
      .catch(() => !iptal && setHata("Ödeme formu açılamadı, tekrar deneyin."));
    return () => {
      iptal = true;
    };
  }, [plan, donem, basladi]);

  // PayTR'nin önerdiği iframeResizer: form yüksekliğine göre iFrame boyunu ayarlar
  useEffect(() => {
    if (!token) return;
    const uygula = () => iframeRef.current && window.iFrameResize?.({}, iframeRef.current);
    if (window.iFrameResize) {
      uygula();
      return;
    }
    const s = document.createElement("script");
    s.src = "https://www.paytr.com/js/iframeResizer.min.js";
    s.async = true;
    s.onload = uygula;
    document.body.appendChild(s);
  }, [token]);

  return (
    <Modal title={baslik} onClose={onClose} maxWidth="max-w-xl">
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 rounded-lg bg-muted-bg px-3 py-2 text-xs">
          <span className="text-muted-text">{ozet}</span>
          <span className="font-bold text-foreground">{tutarEtiketi}</span>
        </div>
        {test ? (
          <p className="rounded-lg bg-warning-bg px-3 py-2 text-[11px] text-warning-text">
            Test modu açık: kartınızdan gerçek çekim yapılmaz. PayTR test kartlarıyla deneyebilirsiniz.
          </p>
        ) : null}
        {!basladi ? (
          <div className="flex flex-col gap-3 rounded-lg border border-border p-3.5">
            <label className="flex items-start gap-2.5 text-[13px] leading-relaxed text-foreground">
              <input type="checkbox" checked={onay} onChange={(e) => setOnay(e.target.checked)} className="mt-1 shrink-0" />
              <span>
                <a href={yasalLink("on-bilgilendirme-formu")} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
                  Ön Bilgilendirme Formu
                </a>{" "}
                ve{" "}
                <a href={yasalLink("mesafeli-satis-sozlesmesi")} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
                  Mesafeli Satış Sözleşmesi
                </a>
                &apos;ni okudum, onaylıyorum.
              </span>
            </label>
            <p className="text-[11.5px] text-muted-text">
              Ödemeden itibaren 14 gün içinde koşulsuz iade hakkınız vardır —{" "}
              <a href={yasalLink("iptal-ve-iade")} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
                İptal ve İade Koşulları
              </a>
              .
            </p>
            <button
              type="button"
              disabled={!onay}
              onClick={() => setBasladi(true)}
              className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Lock size={13} /> Onayla ve ödemeye geç
            </button>
          </div>
        ) : hata ? (
          <p className="rounded-lg bg-destructive-bg px-3 py-2.5 text-sm text-destructive-text">{hata}</p>
        ) : !token ? (
          <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-text">
            <Loader2 size={16} className="animate-spin" /> Güvenli ödeme formu hazırlanıyor…
          </div>
        ) : (
          <iframe
            ref={iframeRef}
            src={`https://www.paytr.com/odeme/guvenli/${token}`}
            id="paytriframe"
            title="PayTR güvenli ödeme"
            className="w-full rounded-lg border border-border"
            style={{ minHeight: 560 }}
            scrolling="no"
          />
        )}
        <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-text">
          <Lock size={11} /> Ödeme PayTR güvencesiyle alınır · <ShieldCheck size={11} /> Kart bilgileriniz gelirler.net’e iletilmez
        </p>
      </div>
    </Modal>
  );
}
