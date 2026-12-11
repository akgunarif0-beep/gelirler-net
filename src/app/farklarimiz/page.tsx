import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";

const KARSILASTIRMA = [
  {
    baslik: "Mükellef erişimi",
    genel: "Mükellef, verilerini görmek için ofisi arar veya e-posta bekler.",
    bizde: "Mükellef kendi panelinden faturasını, beyanname takvimini ve borcunu anında görür.",
  },
  {
    baslik: "Sektörel uyum",
    genel: "Tek tip, genel amaçlı arayüz — her sektör aynı ekranları kullanır.",
    bizde: "Kuyumcudan doktora, avukattan oto kiralamaya kadar her sektör kendi modülleriyle gelir.",
  },
  {
    baslik: "Fiyat şeffaflığı",
    genel: "Fiyat teklifi almak için satış ekibiyle görüşmek gerekir.",
    bizde: "Tüm planlar ve fiyatlar herkese açık; kurucu panelinden yapılan değişiklik anında yayına yansır.",
  },
  {
    baslik: "Ofisler arası görünürlük",
    genel: "Bağlı ofislerin lisans ve faturalama durumu ayrı ayrı takip edilir.",
    bizde: "Kurucu paneli, bağlı tüm ofislerin lisans ve faturalama durumunu tek ekrandan gösterir.",
  },
];

export default function FarklarimizPage() {
  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      <section className="px-8 pb-14 pt-[72px] text-center lg:px-16">
        <div className="mx-auto flex max-w-[700px] flex-col items-center gap-5">
          <div className="inline-flex w-fit items-center gap-2 rounded-full bg-success-bg px-3.5 py-[7px] text-[13px] font-semibold text-success-text">
            <span className="h-1.5 w-1.5 rounded-full bg-success"></span>
            Farklarımız
          </div>
          <h1 className="m-0 text-[42px] leading-[1.18] font-bold tracking-[-0.4px] text-foreground">
            Genel amaçlı bir yazılım değil, sektörünüze özel bir panel
          </h1>
          <p className="m-0 max-w-[620px] text-[17px] leading-[1.65] text-[#475569]">
            Çoğu muhasebe/CRM yazılımı her sektöre aynı ekranı sunar.
            gelirler.net, mükellef-SMMM-kurucu ilişkisini ve her sektörün
            kendi iş akışını merkeze koyarak tasarlandı.
          </p>
        </div>
      </section>

      {/* KARŞILAŞTIRMA TABLOSU */}
      <section className="border-y border-border bg-card px-8 py-16 lg:px-16">
        <div className="mx-auto max-w-[920px] overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th className="w-1/3 border-b border-border px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-muted-text">
                  Konu
                </th>
                <th className="w-1/3 border-b border-border px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-muted-text">
                  Genel amaçlı yazılımlar
                </th>
                <th className="w-1/3 border-b border-border bg-[#EFF6FF] px-4 py-3 text-left text-[13px] font-semibold uppercase tracking-wide text-primary">
                  gelirler.net
                </th>
              </tr>
            </thead>
            <tbody>
              {KARSILASTIRMA.map((row) => (
                <tr key={row.baslik}>
                  <td className="border-b border-border px-4 py-4 align-top text-[14.5px] font-bold text-foreground">
                    {row.baslik}
                  </td>
                  <td className="border-b border-border px-4 py-4 align-top text-[14px] leading-[1.6] text-muted-text">
                    {row.genel}
                  </td>
                  <td className="border-b border-border bg-[#EFF6FF]/60 px-4 py-4 align-top text-[14px] leading-[1.6] text-[#1E3A8A]">
                    {row.bizde}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="px-8 py-[72px] text-center lg:px-16">
        <h2 className="m-0 mb-4 text-[30px] font-bold text-foreground">
          Farkı kendi gözlerinizle görün
        </h2>
        <p className="mx-auto m-0 mb-7 max-w-[520px] text-base text-muted-text">
          Mükellef ve SMMM panelleri bugün canlıda — ücretsiz bir hesapla
          hemen deneyebilirsiniz.
        </p>
        <div className="flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <Link
            href="/kayit-ol"
            className="rounded-[10px] bg-primary px-7 py-[15px] text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Ücretsiz Hesap Oluştur
          </Link>
          <Link
            href="/musteri-yorumlari"
            className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-7 py-[15px] text-base font-semibold text-primary"
          >
            Müşteri Yorumlarını Gör
          </Link>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
