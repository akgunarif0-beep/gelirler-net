import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

const GUNCELLEMELER = [
  {
    tarih: "28 Kasım 2026",
    etiket: "Yeni",
    etiketRenk: "bg-success-bg text-success-text",
    baslik: "Ödeme akışında aylık / yıllık plan seçimi",
    aciklama:
      "Fiyatlandırma sayfasından \"Başla\"ya tıklandığında açılan ödeme ekranına aylık/yıllık ödeme planı seçimi ve buna göre hesaplanan toplam tutar eklendi.",
  },
  {
    tarih: "28 Kasım 2026",
    etiket: "Yeni",
    etiketRenk: "bg-success-bg text-success-text",
    baslik: "İletişim sayfası yayında",
    aciklama:
      "\"Bize Ulaşın\" bağlantıları artık konuya göre önceden doldurulmuş bir iletişim formu açıyor.",
  },
  {
    tarih: "21 Kasım 2026",
    etiket: "Düzeltme",
    etiketRenk: "bg-warning-bg text-warning-text",
    baslik: "Ana sayfa fiyat kartları senkronizasyonu",
    aciklama:
      "Ana sayfadaki fiyatlandırma önizlemesi, kurucu panelinden yapılan plan fiyatı güncellemelerini artık /fiyatlandirma sayfasıyla birebir aynı şekilde yansıtıyor.",
  },
  {
    tarih: "10 Kasım 2026",
    etiket: "Yeni",
    etiketRenk: "bg-success-bg text-success-text",
    baslik: "Mükellef panelinde doğrudan mesajlaşma",
    aciklama:
      "Mükellefler, danışmanlarıyla panel içinden doğrudan mesajlaşabiliyor.",
  },
  {
    tarih: "27 Ekim 2026",
    etiket: "İyileştirme",
    etiketRenk: "bg-muted-bg text-primary",
    baslik: "Kurucu panelinde toplu faturalama görünümü",
    aciklama:
      "Bağlı ofislerin lisans ve faturalama durumu artık tek bir özet ekrandan izlenebiliyor.",
  },
  {
    tarih: "6 Ekim 2026",
    etiket: "Yeni",
    etiketRenk: "bg-success-bg text-success-text",
    baslik: "SMMM panelinde beyanname takvimi",
    aciklama:
      "Beyanname ve ödeme tarihleri için otomatik hatırlatma gönderen takvim görünümü eklendi.",
  },
];

export default function GuncellemelerPage() {
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      <section className="px-8 pb-14 pt-[72px] text-center lg:px-16">
        <div className="mx-auto flex max-w-[700px] flex-col items-center gap-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
            Güncellemeler
          </div>
          <h1 className="m-0 text-[42px] leading-[1.18] font-bold tracking-[-0.4px] text-foreground">
            Platformda neler değişti?
          </h1>
          <p className="m-0 max-w-[620px] text-[17px] leading-[1.65] text-[#475569]">
            Yayınlanan yeni özellikleri, iyileştirmeleri ve düzeltmeleri
            kronolojik olarak burada paylaşıyoruz.
          </p>
        </div>
      </section>

      <section className="border-y border-border bg-card px-8 py-16 lg:px-16">
        <div className="mx-auto flex max-w-[760px] flex-col gap-5">
          {GUNCELLEMELER.map((item) => (
            <div
              key={item.baslik}
              className="flex flex-col gap-2.5 rounded-2xl border border-border bg-background p-6"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={
                    "rounded-full px-2.5 py-1 text-[12px] font-semibold " +
                    item.etiketRenk
                  }
                >
                  {item.etiket}
                </span>
                <span className="text-[13px] text-muted-text">{item.tarih}</span>
              </div>
              <h3 className="m-0 text-[17px] font-bold text-foreground">
                {item.baslik}
              </h3>
              <p className="m-0 text-[14.5px] leading-[1.65] text-muted-text">
                {item.aciklama}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="px-8 py-[72px] text-center lg:px-16">
        <h2 className="m-0 mb-4 text-[30px] font-bold text-foreground">
          Yakında gelecekler hakkında bilgi almak ister misiniz?
        </h2>
        <div className="flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <Link
            href="/kategoriler"
            className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-7 py-[15px] text-base font-semibold text-primary"
          >
            Sektörel Panel Yol Haritası
          </Link>
          <Link
            href="/iletisim"
            className="rounded-[10px] bg-primary px-7 py-[15px] text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Bize Ulaşın
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
