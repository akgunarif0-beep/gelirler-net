"use client";

import { useState } from "react";
import { Check, FileSignature } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/Badge";
import { useKurucuStore } from "@/lib/kurucu-store";
import { useMarketTeklifleri, type MarketTeklifTalebi } from "@/lib/teklif-talep-store";
import { formatCurrency, formatDate } from "@/lib/utils";

/**
 * Kurucu panelinde Market Yönetimi > Teklifler sekmesi — Mükellef panelinin
 * Market sayfasından ("Teklif Al") gelen talepleri listeler. Her talepte
 * talep edilen ürünün içeriği, süre/personel sayısı tercihi ve firmanın
 * ticari + iletişim bilgileri görünür. "Beklemede" bir talep fiyat +
 * açıklama ile cevaplanınca durum "Yanıtlandı"ya geçer ve Mükellef panelinin
 * bildirim ziline düşer (bkz. teklif-talep-store.ts, MukellefHeader.tsx).
 */
export function MarketTeklifleriTab() {
  const store = useKurucuStore();
  const { teklifler, teklifYanitla } = useMarketTeklifleri();
  const [cevapTeklifi, setCevapTeklifi] = useState<MarketTeklifTalebi | null>(null);
  const [fiyat, setFiyat] = useState("");
  const [aciklama, setAciklama] = useState("");

  const openCevapla = (t: MarketTeklifTalebi) => {
    setCevapTeklifi(t);
    setFiyat("");
    setAciklama("");
  };

  const submitCevap = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cevapTeklifi) return;
    const tutar = Number(fiyat);
    if (!tutar || tutar <= 0 || !aciklama.trim()) return;
    teklifYanitla(cevapTeklifi.id, { teklifFiyati: tutar, aciklama: aciklama.trim() });
    store?.pushToast(`${cevapTeklifi.id} yanıtlandı — müşterinin portalına bildirim gönderildi.`, "success");
    setCevapTeklifi(null);
  };

  if (teklifler.length === 0) {
    return (
      <Card>
        <p className="py-10 text-center text-sm text-muted-text">
          Henüz gelen bir teklif talebi yok. Mükellef panelinin Market sayfasında &quot;Teklif Al&quot; ile gönderilen
          talepler burada listelenir.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {teklifler.map((t) => (
        <Card key={t.id} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="text-xs font-semibold text-muted-text">
                {t.id} · {formatDate(t.olusturmaTarihi)}
              </span>
              <h4 className="text-sm font-bold text-foreground">{t.urunAdi}</h4>
            </div>
            <StatusBadge status={t.durum} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-background p-3">
              <SectionLabel>Talep Edilen Ürün</SectionLabel>
              <p className="text-xs text-muted-text">{t.urunAciklama}</p>
              <div className="mt-1 flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-muted-bg px-2 py-0.5 font-semibold text-foreground">{t.sure}</span>
                <span className="rounded-full bg-muted-bg px-2 py-0.5 font-semibold text-foreground">
                  {t.personelSayisi} personel
                </span>
              </div>
              {t.not ? <p className="mt-1 text-xs italic text-muted-text">&quot;{t.not}&quot;</p> : null}
            </div>

            <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-background p-3 text-xs">
              <SectionLabel>Firma &amp; İletişim Bilgileri</SectionLabel>
              <span className="font-semibold text-foreground">{t.firmaUnvani}</span>
              <span className="text-muted-text">
                VKN: {t.vergiNo} · {t.vergiDairesi}
              </span>
              <span className="text-muted-text">{t.yetkiliAdSoyad}</span>
              <span className="text-muted-text">
                {t.telefon} · {t.eposta}
              </span>
            </div>
          </div>

          {t.durum === "Beklemede" ? (
            <button
              type="button"
              onClick={() => openCevapla(t)}
              className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <FileSignature size={13} />
              Fiyatı Açıklama Yazarak Cevapla
            </button>
          ) : (
            <div className="rounded-lg border border-border bg-background px-3 py-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-text">Verilen Teklif</span>
                <span className="font-bold text-foreground">
                  {t.teklifFiyati != null ? formatCurrency(t.teklifFiyati) : "—"}
                  {t.sure === "1 Yıl" ? " / yıl" : " (3 yıl toplam)"}
                </span>
              </div>
              {t.aciklama ? <p className="mt-1 text-xs text-muted-text">{t.aciklama}</p> : null}
              {t.durum === "Ödendi" && t.odemeTarihi ? (
                <p className="mt-1.5 text-xs font-semibold text-success-text">
                  {formatDate(t.odemeTarihi)} tarihinde ödeme alındı.
                </p>
              ) : null}
            </div>
          )}
        </Card>
      ))}

      {cevapTeklifi ? (
        <Modal title={`${cevapTeklifi.id} — Teklifi Cevapla`} onClose={() => setCevapTeklifi(null)}>
          <form onSubmit={submitCevap} className="flex flex-col gap-3.5">
            <div className="rounded-lg border border-border bg-background px-3 py-2.5 text-xs text-muted-text">
              <span className="font-semibold text-foreground">{cevapTeklifi.urunAdi}</span> — {cevapTeklifi.sure} ·{" "}
              {cevapTeklifi.personelSayisi} personel · {cevapTeklifi.firmaUnvani}
            </div>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">
                Teklif Fiyatı (₺{cevapTeklifi.sure === "1 Yıl" ? " / yıl" : " — 3 yıl toplam"})
              </span>
              <input
                type="number"
                min={1}
                value={fiyat}
                onChange={(e) => setFiyat(e.target.value)}
                required
                placeholder="Örn. 4500"
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Açıklama</span>
              <textarea
                value={aciklama}
                onChange={(e) => setAciklama(e.target.value)}
                rows={3}
                required
                placeholder="Fiyata dahil olanlar, ödeme koşulları vb. açıklayın"
                className="resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
            <button
              type="submit"
              className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
            >
              <Check size={14} />
              Teklifi Gönder
            </button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
