import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

const DEGERLER = [
  {
    title: "Tek bir ekosistem",
    desc: "Mükellef, mali müşavir ve kurucu — aynı veriye, aynı anda, kendi paneli üzerinden bakabilsin istedik. Dağınık WhatsApp ve e-posta trafiğinin yerini tek bir panel almalı.",
  },
  {
    title: "Sektöre özel, kutudan çıktığı gibi",
    desc: "Genel geçer bir CRM değil; kuyumcudan doktora, avukattan oto kiralamaya kadar her meslek grubunun kendi iş akışına göre kurgulanmış modüller geliştiriyoruz.",
  },
  {
    title: "Şeffaf fiyatlandırma",
    desc: "Gizli ücret yok. Plan fiyatları ve lisans sayıları her zaman güncel ve herkese açık — kurucu panelinden yapılan her değişiklik anında yayına yansır.",
  },
];

export default function HakkimizdaPage() {
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      {/* HERO */}
      <section className="px-8 pb-14 pt-[72px] text-center lg:px-16">
        <div className="mx-auto flex max-w-[700px] flex-col items-center gap-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
            Hakkımızda
          </div>
          <h1 className="m-0 text-[42px] leading-[1.18] font-bold tracking-[-0.4px] text-foreground">
            Mali müşavirlik ekosistemini dijitalleştiriyoruz
          </h1>
          <p className="m-0 max-w-[620px] text-[17px] leading-[1.65] text-[#475569]">
            gelirler.net, SMMM ve YMM ofislerinin kendi mükellefleriyle ve
            bağlı sektörel işletmelerle olan iletişimini tek bir panelde
            topluyor. Küçük, odaklı bir ekip olarak her yeni sektör panelini
            o mesleğin gerçek iş akışını dinleyerek tasarlıyoruz.
          </p>
        </div>
      </section>

      {/* HİKAYE */}
      <section className="border-y border-border bg-card px-8 py-16 lg:px-16">
        <div className="mx-auto max-w-[760px]">
          <h2 className="m-0 mb-4 text-[28px] font-bold text-foreground">
            Neden gelirler.net?
          </h2>
          <p className="m-0 mb-4 text-[15.5px] leading-[1.75] text-muted-text">
            Bir SMMM ofisinde mükellef takibi genellikle birkaç ayrı araca
            dağılır: faturalar e-postada, beyanname hatırlatmaları takvimde,
            mükellef soruları WhatsApp&apos;ta. gelirler.net bu süreci tek bir
            panelde birleştirerek hem ofis içi ekibin hem de mükellefin aynı
            veriye gerçek zamanlı eriştiği bir yapı kuruyor.
          </p>
          <p className="m-0 text-[15.5px] leading-[1.75] text-muted-text">
            Bugün platform, mükellef ve SMMM panelleriyle canlıda; kurucu
            paneli üzerinden bağlı ofislerin lisans ve faturalama durumunu
            yönetiyoruz. Kuyumcu, dövizci, doktor, avukat ve diğer sektörel
            paneller ise aktif geliştirme aşamasında — ilerleyen bölümlerde
            her birinin durumunu ayrı ayrı görebilirsiniz.
          </p>
        </div>
      </section>

      {/* DEĞERLER */}
      <section className="px-8 py-16 lg:px-16">
        <div className="mx-auto mb-11 max-w-[640px] text-center">
          <h2 className="m-0 mb-3 text-[32px] font-bold text-foreground">
            Nasıl çalışıyoruz
          </h2>
        </div>
        <div className="mx-auto grid max-w-[1000px] grid-cols-1 gap-5 sm:grid-cols-3">
          {DEGERLER.map((d) => (
            <div
              key={d.title}
              className="rounded-2xl border border-border bg-card p-6"
            >
              <h3 className="m-0 mb-2.5 text-[16.5px] font-bold text-foreground">
                {d.title}
              </h3>
              <p className="m-0 text-[14px] leading-[1.65] text-muted-text">
                {d.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-card px-8 py-[72px] text-center lg:px-16">
        <h2 className="m-0 mb-4 text-[30px] font-bold text-foreground">
          Daha fazla bilgi almak ister misiniz?
        </h2>
        <p className="mx-auto m-0 mb-7 max-w-[520px] text-base text-muted-text">
          Ekibimiz ve platformun yol haritası hakkında konuşmaktan memnuniyet
          duyarız.
        </p>
        <div className="flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <Link
            href="/farklarimiz"
            className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-7 py-[15px] text-base font-semibold text-primary"
          >
            Farklarımızı İnceleyin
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
