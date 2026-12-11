import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

const YAZILAR = [
  {
    kategori: "Mevzuat",
    tarih: "28 Kasım 2026",
    baslik: "e-Fatura ve e-Arşiv'de 2026 yılı değişiklikleri",
    ozet:
      "SMMM ofislerini ve mükelleflerini ilgilendiren e-Fatura/e-Arşiv mevzuat güncellemelerini ve panel üzerinde nelerin değiştiğini özetledik.",
  },
  {
    kategori: "Ürün",
    tarih: "14 Kasım 2026",
    baslik: "Mükellef panelinde yeni: doğrudan mesajlaşma",
    ozet:
      "Mükellefler artık danışmanlarına WhatsApp yerine panel üzerinden doğrudan mesaj gönderebiliyor. Özelliğin nasıl çalıştığını anlattık.",
  },
  {
    kategori: "Rehber",
    tarih: "2 Kasım 2026",
    baslik: "SMMM ofisleri için beyanname takvimi nasıl kurulur?",
    ozet:
      "Beyanname ve ödeme takviminizi panelde kurup mükelleflerinize otomatik hatırlatma göndermenin adım adım anlatımı.",
  },
  {
    kategori: "Sektör",
    tarih: "19 Ekim 2026",
    baslik: "Sektörel paneller yol haritası: sırada ne var?",
    ozet:
      "Kuyumcu, dövizci, doktor ve avukat panellerinin geliştirme durumunu ve önceliklendirme kriterlerimizi paylaştık.",
  },
  {
    kategori: "Ürün",
    tarih: "5 Ekim 2026",
    baslik: "Kurucu paneli: bağlı ofisler için toplu faturalama",
    ozet:
      "Birden fazla ofisi yöneten kurucu ekipler için lisans ve faturalama durumunu tek ekrandan takip etme özelliğini tanıttık.",
  },
  {
    kategori: "Mevzuat",
    tarih: "22 Eylül 2026",
    baslik: "SGK bildirimlerinde dikkat edilmesi gereken 5 nokta",
    ozet:
      "Mükellef panelinden takip edilebilen SGK bildirim süreçlerinde en sık karşılaşılan hatalar ve çözüm önerileri.",
  },
];

export default function BlogPage() {
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      <section className="px-8 pb-14 pt-[72px] text-center lg:px-16">
        <div className="mx-auto flex max-w-[700px] flex-col items-center gap-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
            Blog
          </div>
          <h1 className="m-0 text-[42px] leading-[1.18] font-bold tracking-[-0.4px] text-foreground">
            Mevzuat, ürün ve sektör notları
          </h1>
          <p className="m-0 max-w-[620px] text-[17px] leading-[1.65] text-[#475569]">
            SMMM ofisleri, mükellefler ve bağlı sektörler için güncel mevzuat
            özetleri, ürün duyuruları ve pratik rehberler.
          </p>
        </div>
      </section>

      <section className="px-8 pb-[88px] lg:px-16">
        <div className="mx-auto grid max-w-[1000px] grid-cols-1 gap-5 sm:grid-cols-2">
          {YAZILAR.map((yazi) => (
            <div
              key={yazi.baslik}
              className="flex flex-col rounded-2xl border border-border bg-card p-6"
            >
              <div className="mb-3 flex items-center gap-2.5 text-[12.5px] font-semibold">
                <span className="rounded-full bg-muted-bg px-2.5 py-1 text-primary">
                  {yazi.kategori}
                </span>
                <span className="text-muted-text">{yazi.tarih}</span>
              </div>
              <h2 className="m-0 mb-2.5 text-[17.5px] font-bold leading-snug text-foreground">
                {yazi.baslik}
              </h2>
              <p className="m-0 text-[14px] leading-[1.65] text-muted-text">
                {yazi.ozet}
              </p>
            </div>
          ))}
        </div>
        <p className="mx-auto mt-10 max-w-[1000px] text-center text-[13.5px] text-muted-text">
          Yazıların tam metinleri yakında yayınlanacak — şimdilik başlıklar ve
          özetler üzerinden içerik planımızı takip edebilirsiniz.
        </p>
      </section>

      <section className="border-t border-border bg-card px-8 py-[72px] text-center lg:px-16">
        <h2 className="m-0 mb-4 text-[30px] font-bold text-foreground">
          Yeni yazılardan haberdar olun
        </h2>
        <p className="mx-auto m-0 mb-7 max-w-[520px] text-base text-muted-text">
          Sorularınız için yardım merkezini inceleyebilir ya da doğrudan bize
          ulaşabilirsiniz.
        </p>
        <div className="flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <Link
            href="/yardim-merkezi"
            className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-7 py-[15px] text-base font-semibold text-primary"
          >
            Yardım Merkezi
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
