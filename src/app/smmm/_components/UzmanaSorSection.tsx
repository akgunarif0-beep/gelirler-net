"use client";

import { useState } from "react";
import { Loader2, MessageCircleQuestion, Send, Sparkles } from "lucide-react";
import { PageHeading, Card } from "@/components/ui/Card";

/**
 * "Uzmana Sor" — Mükellef Portal'daki eşdeğerini model alan, SMMM'nin GİB/SGK
 * mevzuatıyla ilgili sorularını (demo amaçlı sabit bir cevap havuzundan)
 * yanıtlayan basit bir soru-cevap ekranı. Gerçek bir yapay zekâ/uzman
 * entegrasyonu yoktur — cevaplar burada seedlenmiş örnek metinlerdir.
 */

interface Mesaj {
  id: number;
  rol: "soru" | "cevap";
  metin: string;
}

const ORNEK_SORULAR = [
  "KDV beyannamesi hangi tarihe kadar verilmeli?",
  "SGK işe giriş bildirgesi kaç gün içinde yapılmalı?",
  "e-Arşiv fatura ile e-Fatura arasındaki fark nedir?",
  "Geçici vergi dönemleri nasıl hesaplanır?",
];

const CEVAP_HAVUZU: { eslesme: RegExp; cevap: string }[] = [
  {
    eslesme: /kdv/i,
    cevap:
      "KDV beyannamesi, ilgili vergilendirme döneminin sonundan itibaren takip eden ayın 26'ncı günü akşamına kadar verilmelidir. Ödeme de aynı tarihe kadar yapılmalıdır.",
  },
  {
    eslesme: /işe giriş|sgk/i,
    cevap:
      "SGK işe giriş bildirgesi, sigortalının işe başladığı tarihten en geç bir gün önce, zorunlu hallerde ise işe başlama tarihinden itibaren aynı gün içinde (saat 23:59'a kadar) SGK'ya bildirilmelidir.",
  },
  {
    eslesme: /e-arşiv|e-fatura/i,
    cevap:
      "e-Fatura, GİB sistemine kayıtlı mükellefler arasında düzenlenir ve GİB üzerinden iletilir; e-Arşiv fatura ise e-Fatura mükellefi olmayan alıcılara (nihai tüketiciler dahil) kesilen, elektronik ortamda saklanan ve raporlanan faturadır.",
  },
  {
    eslesme: /geçici vergi/i,
    cevap:
      "Geçici vergi, hesap döneminin üçer aylık dönemleri itibarıyla hesaplanır (1., 2., 3. ve 4. dönem yerine yıl içinde 3 dönem beyan edilir: Ocak-Mart, Nisan-Haziran, Temmuz-Eylül); beyanname, dönemi izleyen ikinci ayın 17'nci günü akşamına kadar verilir.",
  },
];

function cevapBul(soru: string): string {
  const eslesen = CEVAP_HAVUZU.find((c) => c.eslesme.test(soru));
  if (eslesen) return eslesen.cevap;
  return "Bu konuda şu anda örnek bir cevabımız yok; talebinizi destek ekibimize ilettik, kısa sürede size dönüş yapılacaktır. Bu arada Sıkça Sorulan Sorular sayfasını da inceleyebilirsiniz.";
}

export function UzmanaSorSection() {
  const [mesajlar, setMesajlar] = useState<Mesaj[]>([
    {
      id: 0,
      rol: "cevap",
      metin: "Merhaba! GİB, SGK ve mevzuatla ilgili sorularınızı buradan sorabilirsiniz. Nasıl yardımcı olabilirim?",
    },
  ]);
  const [soru, setSoru] = useState("");
  const [yaziyor, setYaziyor] = useState(false);

  const soruGonder = (metin: string) => {
    const temiz = metin.trim();
    if (!temiz || yaziyor) return;
    setMesajlar((prev) => [...prev, { id: Date.now(), rol: "soru", metin: temiz }]);
    setSoru("");
    setYaziyor(true);
    window.setTimeout(() => {
      setMesajlar((prev) => [...prev, { id: Date.now(), rol: "cevap", metin: cevapBul(temiz) }]);
      setYaziyor(false);
    }, 900);
  };

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Uzmana Sor" subtitle="Mevzuat ve GİB/SGK süreçleriyle ilgili sorularınızı sorun" />

      <div className="flex flex-wrap gap-2">
        {ORNEK_SORULAR.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => soruGonder(s)}
            disabled={yaziyor}
            className="rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:border-[#0D9488] hover:text-[#0D9488] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {s}
          </button>
        ))}
      </div>

      <Card className="flex flex-col gap-3">
        <div className="flex max-h-[420px] flex-col gap-3 overflow-y-auto">
          {mesajlar.map((m) => (
            <div key={m.id} className={`flex ${m.rol === "soru" ? "justify-end" : "justify-start"}`}>
              <div
                className={`flex max-w-[80%] items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm ${
                  m.rol === "soru" ? "bg-[#0D9488] text-white" : "bg-muted-bg text-foreground"
                }`}
              >
                {m.rol === "cevap" ? <Sparkles size={14} className="mt-0.5 shrink-0 text-[#0D9488]" /> : null}
                <span>{m.metin}</span>
              </div>
            </div>
          ))}
          {yaziyor ? (
            <div className="flex items-center gap-2 text-xs text-muted-text">
              <Loader2 size={13} className="animate-spin" />
              Yanıt hazırlanıyor...
            </div>
          ) : null}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            soruGonder(soru);
          }}
          className="flex items-center gap-2 border-t border-border pt-3"
        >
          <MessageCircleQuestion size={16} className="shrink-0 text-muted-text" />
          <input
            value={soru}
            onChange={(e) => setSoru(e.target.value)}
            placeholder="Sorunuzu yazın..."
            disabled={yaziyor}
            className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-[#0D9488] disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={yaziyor || !soru.trim()}
            className="flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B7A70] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send size={13} />
            Gönder
          </button>
        </form>
        <p className="text-[11px] text-muted-text">
          Demo/Simülasyon: cevaplar sabit bir örnek havuzundan geliyor, gerçek bir uzman veya yapay zekâ
          servisine bağlı değildir.
        </p>
      </Card>
    </div>
  );
}
