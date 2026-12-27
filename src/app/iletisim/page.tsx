import { PublicHeader } from "@/components/public/PublicHeader";
import { PublicFooter } from "@/components/public/PublicFooter";
import { IletisimForm } from "./_components/IletisimForm";
import { ILETISIM } from "@/lib/iletisim-bilgileri";

const KONU_BY_QUERY: Record<string, string> = {
  kurumsal: "Kurumsal plan teklifi",
  baslangic: "Başlangıç planı",
  profesyonel: "Profesyonel plan",
  sektor: "Sektörel panel bilgisi",
};

export default async function IletisimPage({
  searchParams,
}: {
  searchParams: Promise<{ konu?: string }>;
}) {
  const { konu } = await searchParams;
  const defaultKonu = konu ? KONU_BY_QUERY[konu] : undefined;

  return (
    <div className="flex flex-1 flex-col">
      <PublicHeader />
      <section className="px-6 py-16 lg:px-16">
        <div className="mx-auto mb-10 max-w-[600px] text-center">
          <h1 className="mb-3.5 text-[28px] font-bold text-foreground sm:text-[34px]">
            Bize Ulaşın
          </h1>
          <p className="text-base leading-[1.6] text-muted-text">
            Sorularınız veya Kurumsal plan için özel teklif talebiniz mi var?
            Formu doldurun, satış ekibimiz 1 iş günü içinde size dönüş yapsın.
          </p>
        </div>
        <div className="mx-auto grid max-w-[920px] grid-cols-1 gap-8 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col gap-5">
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="mb-1 text-xs font-semibold text-muted-text">TELEFON</div>
              <a href={ILETISIM.telefonHref} className="text-sm font-semibold text-primary hover:underline">
                {ILETISIM.telefon}
              </a>
              <div className="text-xs text-muted-text">Hafta içi 09:00–18:00</div>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="mb-1 text-xs font-semibold text-muted-text">ADRES</div>
              <address className="text-sm font-semibold not-italic leading-relaxed text-foreground">{ILETISIM.adres}</address>
              <div className="mt-1 text-xs text-muted-text">{ILETISIM.sirket}</div>
              <a href={ILETISIM.haritaHref} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-block text-xs font-semibold text-primary hover:underline">
                Haritada göster
              </a>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="mb-1 text-xs font-semibold text-muted-text">
                E-POSTA
              </div>
              <a
                href="mailto:destek@gelirler.net"
                className="text-sm font-semibold text-primary hover:underline"
              >
                destek@gelirler.net
              </a>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="mb-1 text-xs font-semibold text-muted-text">
                WHATSAPP DESTEK HATTI
              </div>
              <div className="text-sm font-semibold text-foreground">
                Hafta içi 09:00–18:00
              </div>
              <div className="text-xs text-muted-text">Ort. 5dk yanıt süresi</div>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <div className="mb-1 text-xs font-semibold text-muted-text">
                KURUMSAL TEKLİFLER
              </div>
              <p className="text-xs leading-relaxed text-muted-text">
                Kullanıcı sayınıza, şube sayınıza ve ihtiyaç duyduğunuz
                entegrasyonlara göre özel fiyatlandırma hazırlıyoruz.
              </p>
            </div>
          </div>
          <IletisimForm defaultKonu={defaultKonu} />
        </div>
      </section>
      <PublicFooter />
    </div>
  );
}
