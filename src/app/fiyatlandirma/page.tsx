import Link from "next/link";
import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { readPlanPricing } from "@/lib/plan-pricing-store";
import { PricingCycleSection } from "./_components/PricingCycleSection";

// Fiyatlar src/data/plan-pricing.json'dan okunur (bkz. plan-pricing-store.ts)
// ve Kurucu Paneli'nden değiştirilebilir — bu sayfanın build zamanında
// statik olarak dondurulmaması, her istekte güncel dosyayı okuması için.
export const dynamic = "force-dynamic";

type CompareValue = string | boolean;

interface CompareRow {
  feature: string;
  values: [CompareValue, CompareValue, CompareValue];
  boldPopular?: boolean;
}

const COMPARE_ROWS: CompareRow[] = [
  { feature: "Kullanıcı sayısı", values: ["1-3", "4-10", "10+ (sınırsız)"], boldPopular: true },
  { feature: "Sektörel panel sayısı", values: ["1", "Sınırsız", "Sınırsız + özel"], boldPopular: true },
  { feature: "Kurucu Paneli (CRM) erişimi", values: [false, true, true] },
  { feature: "SGK e-Bildirge entegrasyonu", values: ["Temel", true, true] },
  { feature: "GİB e-Beyanname entegrasyonu", values: [false, true, true] },
  { feature: "e-Fatura / e-Arşiv entegrasyonu", values: [false, true, true] },
  { feature: "e-Tebligat & e-Defter entegrasyonu", values: [false, true, true] },
  { feature: "API erişimi", values: [false, true, true] },
  { feature: "Öncelikli destek / canlı sohbet", values: [false, true, true] },
  { feature: "7/24 telefon destek hattı", values: [false, false, true] },
  { feature: "Depolama alanı", values: ["5GB", "50GB", "Sınırsız"], boldPopular: true },
  { feature: "Yedekleme sıklığı", values: ["Haftalık", "Günlük", "Gerçek zamanlı"], boldPopular: true },
  { feature: "Rol bazlı yetkilendirme", values: [false, true, true] },
  { feature: "Denetim kaydı (audit log)", values: [false, false, true] },
  { feature: "Özel hesap yöneticisi", values: [false, false, true] },
  { feature: "SLA garantisi", values: [false, false, "%99,9 çalışma süresi"] },
  { feature: "Özel entegrasyon geliştirme", values: [false, false, true] },
  { feature: "Mobil uygulama", values: [true, true, true] },
  {
    feature: "Eğitim ve kurulum desteği",
    values: ["Yardım merkezi", "1 onboarding oturumu", "Yerinde özel eğitim"],
  },
];

function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#059669"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  );
}

function CompareCell({
  value,
  popular,
  bold,
}: {
  value: CompareValue;
  popular?: boolean;
  bold?: boolean;
}) {
  const base = "px-5 py-[14px] text-center text-sm text-[#334155]";
  const bg = popular ? "bg-[#F8FBFF]" : "";

  if (value === true) {
    return (
      <td className={`${base} ${bg}`}>
        <CheckIcon className="mx-auto" />
      </td>
    );
  }
  if (value === false) {
    return <td className={`${base} ${bg} text-[#CBD5E1]`}>—</td>;
  }
  return (
    <td className={`${base} ${bg} ${bold ? "font-semibold" : ""}`}>{value}</td>
  );
}

const FAQ_ITEMS = [
  {
    q: "Yıllık ödemede indirim var mı?",
    a: "Evet, tüm planlarda yıllık ödeme seçildiğinde aylık listelenen fiyat üzerinden %20 indirim uygulanır ve tutar peşin olarak tek seferde tahsil edilir.",
  },
  {
    q: "Plan değişikliği ne zaman geçerli olur?",
    a: "Yükseltmeler anında etkin olur ve o anki döneme kalan gün sayısı oranında ara fark yansıtılır. Düşürmeler ise bir sonraki fatura döneminin başında devreye girer.",
  },
  {
    q: "Fatura kesiyor musunuz?",
    a: "Evet, her ödeme sonrasında e-Fatura/e-Arşiv fatura otomatik olarak düzenlenir ve kayıtlı e-posta adresinize gönderilir; Kurucu Paneli üzerinden geçmiş faturalarınıza da erişebilirsiniz.",
  },
  {
    q: "7 günlük deneme süresi sonunda ne olur?",
    a: "Deneme süresi boyunca kredi kartı bilginizi istemiyoruz. Süre sona erdiğinde hesabınız salt-okunur moda geçer; dilediğiniz planı seçerek verilerinizi kaybetmeden kaldığınız yerden devam edebilirsiniz.",
  },
  {
    q: "Ek kullanıcı eklersem ücret nasıl hesaplanır?",
    a: "Planınızın kullanıcı limitini aşan her ek kullanıcı için, bulunduğunuz plana göre değişen sabit bir kişi başı aylık ücret bir sonraki faturanıza kalan gün oranında yansıtılır. Limitin üzerine sık çıkıyorsanız bir üst plana geçmenizi öneririz.",
  },
  {
    q: "Kurumsal plan fiyatı nasıl belirleniyor?",
    a: 'Kurumsal fiyatlandırma; kullanıcı sayısı, ihtiyaç duyulan özel entegrasyonlar, şube sayısı ve SLA gereksinimlerine göre satış ekibimiz tarafından özel olarak hazırlanır. "Bize Ulaşın" üzerinden 1 iş günü içinde dönüş sağlıyoruz.',
  },
];

export default async function FiyatlandirmaPage() {
  const planPricing = await readPlanPricing();
  const baslangic = planPricing.find((p) => p.plan === "Başlangıç") ?? planPricing[0];
  const profesyonel = planPricing.find((p) => p.plan === "Profesyonel") ?? planPricing[1];

  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />

      <PricingCycleSection baslangic={baslangic} profesyonel={profesyonel} />

      {/* KARŞILAŞTIRMA TABLOSU */}
      <section className="shrink-0 bg-card px-8 pb-20 lg:px-16">
        <div className="py-16">
          <div className="mx-auto mb-10 max-w-[600px] text-center">
            <h2 className="mb-3.5 text-[32px] font-bold text-foreground">
              Planları detaylı karşılaştırın
            </h2>
            <p className="text-base leading-relaxed text-muted-text">
              Hangi planın ofisinize uygun olduğuna karar vermek için tüm
              özellikleri yan yana inceleyin.
            </p>
          </div>
          <div className="mx-auto max-w-[1120px] overflow-hidden rounded-[18px] border border-border bg-card">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="w-[34%] border-b border-border bg-background px-6 py-5 text-left text-[13px] font-semibold text-muted-text">
                    Özellik
                  </th>
                  <th className="border-b border-border bg-background px-4 py-5 text-center text-[14.5px] font-bold text-foreground">
                    Başlangıç
                  </th>
                  <th className="border-b-2 border-primary bg-[#EFF6FF] px-4 py-5 text-center text-[14.5px] font-bold text-primary">
                    Profesyonel
                  </th>
                  <th className="border-b border-border bg-background px-4 py-5 text-center text-[14.5px] font-bold text-foreground">
                    Kurumsal
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARE_ROWS.map((row, i) => {
                  const isLast = i === COMPARE_ROWS.length - 1;
                  const borderClass = isLast
                    ? ""
                    : "border-b border-[#F1F5F9]";
                  return (
                    <tr key={row.feature}>
                      <td
                        className={`${borderClass} px-6 py-[14px] text-sm font-semibold text-foreground`}
                      >
                        {row.feature}
                      </td>
                      <CompareCell value={row.values[0]} />
                      <CompareCell
                        value={row.values[1]}
                        popular
                        bold={row.boldPopular}
                      />
                      <CompareCell value={row.values[2]} />
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FİYATLANDIRMA SSS */}
      <section className="shrink-0 px-8 pb-20 lg:px-16">
        <div className="mx-auto max-w-[760px] py-16">
          <h2 className="mb-8 text-center text-[34px] font-bold text-foreground">
            Fiyatlandırma Hakkında Sorular
          </h2>
          {FAQ_ITEMS.map((item, i) => (
            <div
              key={item.q}
              className={`py-[22px] ${
                i === FAQ_ITEMS.length - 1 ? "" : "border-b border-border"
              }`}
            >
              <h3 className="mb-2 text-base font-bold text-foreground">
                {item.q}
              </h3>
              <p className="text-[14.5px] leading-relaxed text-muted-text">
                {item.a}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="shrink-0 px-8 py-[72px] text-center lg:px-16">
        <h2 className="mb-4 text-[30px] font-bold text-foreground">
          Size uygun planı bugün seçin
        </h2>
        <p className="mb-7 text-base text-muted-text">
          Kurulum 2 dakika sürer, kredi kartı bilgisi istemiyoruz. 7 gün
          ücretsiz deneyin.
        </p>
        <div className="flex flex-col items-center justify-center gap-3.5 sm:flex-row">
          <Link
            href="/kayit-ol"
            className="rounded-[10px] bg-primary px-8 py-4 text-base font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            Ücretsiz Hesap Oluştur
          </Link>
          <a
            href="mailto:destek@gelirler.net"
            className="rounded-[10px] border-[1.5px] border-[#BFDBFE] bg-card px-8 py-4 text-base font-semibold text-primary"
          >
            Satış Ekibiyle Görüş
          </a>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
