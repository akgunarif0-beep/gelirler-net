"use client";

import { useState } from "react";
import { MessageCircle, Save } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore } from "@/lib/mukellef-store";
import { VARSAYILAN_WHATSAPP, waAc, waNumara, type WhatsAppAyarlari } from "@/lib/whatsapp";

/** Kayıtlı WhatsApp ayarları (varsayılanlarla birleştirilmiş) ve firma adı. */
export function useWhatsApp() {
  const store = useMukellefStore();
  const ayar: WhatsAppAyarlari = { ...VARSAYILAN_WHATSAPP, ...(store?.genelAyarlar?.whatsapp ?? {}) };
  return { ayar, firma: store?.firmaBilgileri?.unvan ?? "" };
}

const YER_TUTUCULAR = "{cari} {firma} {teklifNo} {tutar} {gecerlilik} {bakiye}";

/** Ayarlar > Genel > WhatsApp */
export function WhatsAppAyarlariBolumu() {
  const store = useMukellefStore();
  const { ayar: kayitli } = useWhatsApp();
  const [ayar, setAyar] = useState<WhatsAppAyarlari>(kayitli);
  const degisti = JSON.stringify(ayar) !== JSON.stringify(kayitli);
  const g = (p: Partial<WhatsAppAyarlari>) => setAyar((a) => ({ ...a, ...p }));
  const numaraGecersiz = Boolean(ayar.numara.trim()) && !waNumara(ayar.numara);

  const kaydet = () => {
    if (numaraGecersiz) {
      store?.pushToast("WhatsApp numarası geçersiz (ör. 0532 000 00 00).", "destructive");
      return;
    }
    store?.setGenelAyarlar({ whatsapp: ayar });
    store?.pushToast("WhatsApp ayarları kaydedildi.", "success");
  };

  const alan = (etiket: string, deger: string, k: keyof WhatsAppAyarlari) => (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-foreground">{etiket}</span>
      <textarea
        value={deger}
        onChange={(e) => g({ [k]: e.target.value } as Partial<WhatsAppAyarlari>)}
        rows={4}
        maxLength={1000}
        className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      />
    </label>
  );

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] text-[#15803D]">
          <MessageCircle size={18} />
        </span>
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-bold text-foreground">WhatsApp</h3>
          <p className="text-xs text-muted-text">
            Teklif, cari ve firma sayfasındaki WhatsApp düğmeleri bu ayarları kullanır. Düğmeye basınca WhatsApp hazır mesajla
            açılır; mesajı kontrol edip gönder tuşuna siz basarsınız. Ek bir hesap ya da ücret gerekmez.
          </p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Firma WhatsApp Numarası</span>
          <input
            value={ayar.numara}
            onChange={(e) => g({ numara: e.target.value })}
            placeholder="0532 000 00 00"
            inputMode="tel"
            className={`rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:border-primary ${numaraGecersiz ? "border-destructive" : "border-border"}`}
          />
          <span className={`text-[11px] ${numaraGecersiz ? "text-destructive-text" : "text-muted-text"}`}>
            {numaraGecersiz ? "Geçersiz numara." : "Müşterilerin size yazacağı numara (firma tanıtım sayfasında)."}
          </span>
        </label>
        <div className="flex items-center justify-between self-start rounded-lg border border-border px-3 py-2.5 sm:mt-6">
          <span className="text-xs font-medium text-foreground">Firma sayfasında &quot;WhatsApp&apos;tan yazın&quot; göster</span>
          <Toggle
            checked={ayar.firmaSayfasindaGoster}
            onChange={() => g({ firmaSayfasindaGoster: !ayar.firmaSayfasindaGoster })}
            label="Firma sayfasında göster"
          />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {alan("Teklif mesajı", ayar.teklifSablonu, "teklifSablonu")}
        {alan("Ödeme hatırlatma mesajı", ayar.hatirlatmaSablonu, "hatirlatmaSablonu")}
        {alan("Genel mesaj", ayar.genelSablon, "genelSablon")}
      </div>
      <p className="text-[11px] text-muted-text">Kullanılabilir alanlar: {YER_TUTUCULAR}</p>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={kaydet}
          disabled={!degisti}
          className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:opacity-50"
        >
          <Save size={13} />
          WhatsApp Ayarlarını Kaydet
        </button>
        <button
          type="button"
          onClick={() => setAyar({ ...VARSAYILAN_WHATSAPP, numara: ayar.numara })}
          className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
        >
          Varsayılan Mesajlar
        </button>
        {waNumara(ayar.numara) ? (
          <button
            type="button"
            onClick={() => waAc(ayar.numara, "gelirler.net WhatsApp bağlantı testi")}
            className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-[#15803D] hover:border-[#15803D]"
          >
            Numarayı Test Et
          </button>
        ) : null}
      </div>
    </Card>
  );
}
