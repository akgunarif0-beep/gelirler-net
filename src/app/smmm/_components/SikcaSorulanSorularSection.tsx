"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import { trUpper } from "@/lib/utils";

interface SSS {
  soru: string;
  cevap: string;
}

const KATEGORILER: { baslik: string; sorular: SSS[] }[] = [
  {
    baslik: "Genel",
    sorular: [
      {
        soru: "Yeni bir mükellefi panele nasıl eklerim?",
        cevap:
          "Mükelleflerim sayfasındaki \"Yeni Mükellef Ekle\" butonunu kullanarak VKN/TCKN, unvan ve mükellefiyet türü bilgileriyle yeni bir mükellef kaydı oluşturabilirsiniz.",
      },
      {
        soru: "Birden fazla kullanıcı aynı anda panele giriş yapabilir mi?",
        cevap:
          "Evet. Ayarlar > Entegrasyon Ayarları altındaki ofis kullanıcı yönetiminden ekibinize ayrı giriş bilgileri tanımlayabilirsiniz.",
      },
    ],
  },
  {
    baslik: "e-Beyanname / Vergi",
    sorular: [
      {
        soru: "Beyanname Kontrol ekranındaki \"eksik\" ne anlama geliyor?",
        cevap:
          "İlgili dönem için GİB'e henüz gönderilmemiş beyannameleri gösterir. Mükellef ve beyanname türü bazında filtreleyebilirsiniz.",
      },
      {
        soru: "Geçici vergi dönemleri sisteme otomatik mi tanımlanıyor?",
        cevap:
          "Evet, geçici vergi dönemleri (3 aylık) ve son tarihleri sistem tarafından otomatik hesaplanır ve Vergi & Beyanname > Geçici Vergi ekranında listelenir.",
      },
    ],
  },
  {
    baslik: "SGK",
    sorular: [
      {
        soru: "SGK E-Rapor nedir, neden teyit beklemede görünüyor?",
        cevap:
          "e-Rapor, SGK'ya elektronik ortamda iletilen istirahat/iş göremezlik raporlarıdır. İşveren onayı bekleyen raporlar \"Teyit Bekleyen\" olarak işaretlenir; SGK E-Rapor ekranından onaylayabilirsiniz.",
      },
      {
        soru: "İş kazası bildirimini ne zaman yapmalıyım?",
        cevap:
          "İş kazası, olay tarihinden itibaren en geç 3 iş günü içinde SGK'ya bildirilmelidir. İş Kazası Bildirimi ekranından mükellef ve çalışan bazında bildirim oluşturabilirsiniz.",
      },
    ],
  },
  {
    baslik: "Faturalama",
    sorular: [
      {
        soru: "e-SMM ile e-Fatura arasındaki fark nedir?",
        cevap:
          "e-SMM (Serbest Meslek Makbuzu), serbest meslek erbabının (avukat, mali müşavir, doktor vb.) hizmet karşılığı düzenlediği elektronik makbuzdur; e-Fatura ise mal/hizmet satışında düzenlenen fatura belgesidir.",
      },
      {
        soru: "Tevkifat Kontrol ekranı ne işe yarar?",
        cevap:
          "Tevkifata tabi faturalarda uygulanan tevkifat oranının ve tutarının doğru hesaplandığını, KDV2 beyannamesiyle uyumlu olduğunu kontrol etmenizi sağlar.",
      },
    ],
  },
  {
    baslik: "Ödeme",
    sorular: [
      {
        soru: "Online Ödeme ekranından hangi borçları ödeyebilirim?",
        cevap:
          "Mükellefleriniz adına tahakkuk eden güncel vergi ve SGK borçlarını, bağlı sanal POS üzerinden online olarak ödeyebilirsiniz.",
      },
    ],
  },
];

export function SikcaSorulanSorularSection() {
  const [acik, setAcik] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Sıkça Sorulan Sorular" subtitle="Panel kullanımı ve mevzuat süreçleriyle ilgili yanıtlar" />

      {KATEGORILER.map((kat) => (
        <div key={kat.baslik} className="flex flex-col gap-2.5">
          <SectionLabel>{trUpper(kat.baslik)}</SectionLabel>
          <div className="flex flex-col gap-2">
            {kat.sorular.map((s) => {
              const key = `${kat.baslik}-${s.soru}`;
              const isOpen = acik === key;
              return (
                <Card key={key} className="flex flex-col gap-0 p-0">
                  <button
                    type="button"
                    onClick={() => setAcik(isOpen ? null : key)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <span className="text-sm font-semibold text-foreground">{s.soru}</span>
                    <ChevronDown
                      size={15}
                      className={`shrink-0 text-muted-text transition-transform ${isOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {isOpen ? <p className="px-4 pb-3.5 text-sm text-muted-text">{s.cevap}</p> : null}
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
