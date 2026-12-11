import { PageHeading, Card } from "@/components/ui/Card";

interface YenilikMaddesi {
  tur: "Yeni" | "İyileştirme" | "Düzeltme";
  metin: string;
}

interface YenilikKaydi {
  versiyon: string;
  tarih: string;
  maddeler: YenilikMaddesi[];
}

const TUR_TONU: Record<YenilikMaddesi["tur"], string> = {
  Yeni: "bg-success-bg text-success-text",
  İyileştirme: "bg-[#EFF6FF] text-primary",
  Düzeltme: "bg-warning-bg-strong text-warning-text",
};

const YENILIKLER: YenilikKaydi[] = [
  {
    versiyon: "v2.6",
    tarih: "18.10.2026",
    maddeler: [
      { tur: "Yeni", metin: "SGK E-Rapor ve İş Kazası Bildirimi modülleri eklendi." },
      { tur: "Yeni", metin: "Faturalar menüsüne e-SMM, Fiş Takip ve Tevkifat Kontrol alt modülleri eklendi." },
      { tur: "Yeni", metin: "Uzmana Sor, Öneriler, Sıkça Sorulan Sorular ve Personel Yönetimi sayfaları eklendi." },
      { tur: "İyileştirme", metin: "Ana Sayfa (Dashboard) yeniden tasarlandı: haftalık takvim, yaklaşan son tarihler ve bağlantı durumu kartları eklendi." },
    ],
  },
  {
    versiyon: "v2.5",
    tarih: "28.09.2026",
    maddeler: [
      { tur: "Yeni", metin: "Bordro & KEP Gönderim modülü (Park KEP-İK entegrasyonu) yayınlandı." },
      { tur: "Yeni", metin: "Market'e yeni entegratör ve kontör paketleri eklendi (Park Entegrasyon, Hızlı Teknoloji, Luca/TÜRMOB)." },
      { tur: "Düzeltme", metin: "Abonelik & Faturalama ekranında bazı faturaların yanlış durumda görünmesi giderildi." },
    ],
  },
  {
    versiyon: "v2.4",
    tarih: "02.09.2026",
    maddeler: [
      { tur: "İyileştirme", metin: "SGK Kontrol Listesi ve Beyanname Kontrol ekranlarına toplu işlem desteği eklendi." },
      { tur: "Yeni", metin: "İletişim Merkezi'ne zamanlanmış gönderim özelliği eklendi." },
    ],
  },
  {
    versiyon: "v2.3",
    tarih: "11.08.2026",
    maddeler: [
      { tur: "Yeni", metin: "Mükellef Portalı üzerinden evrak talebi ve paylaşılan belgeler desteği eklendi." },
      { tur: "Düzeltme", metin: "Cari Kasa ekranında bakiye hesaplama hatası giderildi." },
    ],
  },
];

export function YeniliklerSection() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Yenilikler" subtitle="gelirler.net SMMM panelindeki son güncellemeler" />

      <div className="flex flex-col gap-4">
        {YENILIKLER.map((y) => (
          <Card key={y.versiyon} className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-foreground">{y.versiyon}</span>
              <span className="text-xs text-muted-text">{y.tarih}</span>
            </div>
            <ul className="flex flex-col gap-2">
              {y.maddeler.map((m, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${TUR_TONU[m.tur]}`}>
                    {m.tur}
                  </span>
                  <span className="text-foreground">{m.metin}</span>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
