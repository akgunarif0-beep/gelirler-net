import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

const KATEGORILER = [
  {
    baslik: "Başlarken",
    aciklama: "Hesap oluşturma, rol seçimi ve ilk kurulum adımları.",
  },
  {
    baslik: "Faturalama & Planlar",
    aciklama: "Plan yükseltme/düşürme, ödeme yöntemleri ve fatura geçmişi.",
  },
  {
    baslik: "Entegrasyonlar",
    aciklama: "e-Fatura, e-Arşiv, SGK e-Bildirge ve GİB e-Beyanname bağlantıları.",
  },
  {
    baslik: "Sektörel Paneller",
    aciklama: "Her sektöre özel modüller ve geliştirme durumları.",
  },
  {
    baslik: "Güvenlik & KVKK",
    aciklama: "Veri şifreleme, yedekleme ve KVKK uyumluluğu.",
  },
  {
    baslik: "Hesap Yönetimi",
    aciklama: "Ekip üyeleri, yetkilendirme ve rol değişiklikleri.",
  },
];

const SSS = [
  {
    q: "gelirler.net kimler için uygun?",
    a: "SMMM ve YMM ofisleri, bu ofislerin bağlı olduğu ekosistemi yöneten kurucu ekipler ve kuyumcu, dövizci, doktor, avukat gibi sektörel işletmeler için tasarlandı.",
  },
  {
    q: "SGK, e-Fatura gibi resmi sistemlerle entegre mi?",
    a: "Evet, SGK e-Bildirge, GİB e-Beyanname, e-Fatura/e-Arşiv, e-Tebligat ve e-Defter ile entegre çalışacak şekilde geliştiriliyor.",
  },
  {
    q: "Ücretsiz deneme süresi var mı?",
    a: "Evet, kredi kartı bilgisi istemeden hesabınızı 7 gün boyunca ücretsiz deneyebilirsiniz.",
  },
  {
    q: "Verilerim güvende mi?",
    a: "Tüm veriler şifrelenerek saklanır, KVKK'ya uygun şekilde işlenir ve düzenli olarak yedeklenir.",
  },
  {
    q: "Planımı sonradan değiştirebilir miyim?",
    a: "Evet, planınızı istediğiniz zaman yükseltebilir veya düşürebilirsiniz; fark bir sonraki fatura döneminde yansıtılır.",
  },
  {
    q: "Sektörüm listede yok, ne yapmalıyım?",
    a: "Sektörler sayfasında yer almayan bir iş kolundaysanız iletişim sayfasından bize ulaşabilirsiniz; temel modüller çoğu sektöre uyarlanabilir.",
  },
  {
    q: "Mükellefim panele nasıl erişir?",
    a: "Mükellefleriniz için oluşturduğunuz hesap bilgileriyle kendi panellerinden faturalarını, beyanname takvimlerini ve sizinle olan yazışmalarını görebilirler.",
  },
];

export default function YardimMerkeziPage() {
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      <section className="px-8 pb-14 pt-[72px] text-center lg:px-16">
        <div className="mx-auto flex max-w-[700px] flex-col items-center gap-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
            Yardım Merkezi
          </div>
          <h1 className="m-0 text-[42px] leading-[1.18] font-bold tracking-[-0.4px] text-foreground">
            Size nasıl yardımcı olabiliriz?
          </h1>
          <p className="m-0 max-w-[620px] text-[17px] leading-[1.65] text-[#475569]">
            Sık sorulan sorulara göz atın; aradığınızı bulamazsanız
            iletişim sayfasından doğrudan ekibimize ulaşabilirsiniz.
          </p>
        </div>
      </section>

      {/* KATEGORİLER */}
      <section className="border-y border-border bg-card px-8 py-16 lg:px-16">
        <div className="mx-auto grid max-w-[1000px] grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {KATEGORILER.map((kat) => (
            <div
              key={kat.baslik}
              className="rounded-2xl border border-border bg-background p-6"
            >
              <h3 className="m-0 mb-2 text-[16px] font-bold text-foreground">
                {kat.baslik}
              </h3>
              <p className="m-0 text-[13.5px] leading-[1.6] text-muted-text">
                {kat.aciklama}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* SSS */}
      <section className="px-8 py-16 lg:px-16">
        <div className="mx-auto mb-11 max-w-[640px] text-center">
          <h2 className="m-0 mb-3 text-[32px] font-bold text-foreground">
            Sık Sorulan Sorular
          </h2>
        </div>
        <div className="mx-auto flex max-w-[760px] flex-col gap-3.5">
          {SSS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-border bg-card p-6"
            >
              <h3 className="m-0 mb-2 text-[16px] font-bold text-foreground">
                {item.q}
              </h3>
              <p className="m-0 text-[14.5px] leading-[1.65] text-muted-text">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border bg-card px-8 py-[72px] text-center lg:px-16">
        <h2 className="m-0 mb-4 text-[30px] font-bold text-foreground">
          Aradığınızı bulamadınız mı?
        </h2>
        <div className="flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <Link
            href="/iletisim"
            className="rounded-[10px] bg-primary px-7 py-[15px] text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Bize Ulaşın
          </Link>
          <Link
            href="/guncellemeler"
            className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-7 py-[15px] text-base font-semibold text-primary"
          >
            Güncellemeleri Gör
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
