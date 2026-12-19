"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { genericModuleRowsDemo } from "@/lib/mock-data";
import { useDemoIcerik } from "@/lib/mukellef-store";
import { ProjeRaporuGercek } from "./GercekRaporlar";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

interface Panel {
  key: string;
  title: string;
  columns: string[];
  toplamLabel: string;
  toplamValue: string;
}

const PANELS: Panel[] = [
  { key: "cari-hareketler", title: "Cari Hareketler", columns: ["Cari", "Tarih", "Tutar"], toplamLabel: "Toplam Hareket", toplamValue: "₺412.800,00" },
  { key: "satis-faturalari", title: "Satış Faturaları", columns: ["Fatura No", "Müşteri", "Tutar"], toplamLabel: "Toplam Satış", toplamValue: "₺318.450,00" },
  { key: "alis-faturalari", title: "Alış Faturaları", columns: ["Fatura No", "Tedarikçi", "Tutar"], toplamLabel: "Toplam Alış", toplamValue: "₺204.120,00" },
  { key: "teklifler", title: "Teklifler", columns: ["Teklif No", "Müşteri", "Tutar"], toplamLabel: "Toplam Teklif", toplamValue: "₺96.700,00" },
  { key: "irsaliyeler", title: "İrsaliyeler", columns: ["İrsaliye No", "Müşteri", "Tarih"], toplamLabel: "Toplam İrsaliye", toplamValue: "48 adet" },
  { key: "stok-hareketleri", title: "Stok Hareketleri", columns: ["Ürün Adı", "Hareket Tipi", "Miktar"], toplamLabel: "Toplam Hareket", toplamValue: "212 adet" },
  { key: "kasa-banka-hareketleri", title: "Kasa-Banka Hareketleri", columns: ["Hesap", "Tarih", "Tutar"], toplamLabel: "Net Hareket", toplamValue: "+₺48.920,00" },
  { key: "giderler", title: "Giderler", columns: ["Belge No", "Tedarikçi", "Tutar"], toplamLabel: "Toplam Gider", toplamValue: "₺142.980,00" },
  { key: "cek-senet-hareketleri", title: "Çek-Senet Hareketleri", columns: ["Belge No", "Vade Tarihi", "Tutar"], toplamLabel: "Toplam Portföy", toplamValue: "₺76.300,00" },
  { key: "personel", title: "Personel", columns: ["Personel", "Departman", "Bakiye"], toplamLabel: "Personel Sayısı", toplamValue: "14 kişi" },
];

function ProjeRaporuDemo() {
  const demo = useDemoIcerik();
  const [detail, setDetail] = useState<Panel | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-text">
        Seçili proje kapsamındaki tüm modüllerin özet görünümü. Her panel ilgili modülün son hareketlerini listeler.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {PANELS.map((panel) => {
          const rows = genericModuleRowsDemo(demo, `rapor-proje-${panel.key}`, panel.columns, 6);
          return (
            <div key={panel.key} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-foreground">{panel.title}</h3>
                <button
                  type="button"
                  onClick={() => setDetail(panel)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Tümü
                </button>
              </div>
              <div className="max-h-40 overflow-y-auto rounded-lg border border-border">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-muted-bg">
                    <tr className="text-left font-semibold text-muted-text">
                      {panel.columns.map((c) => (
                        <th key={c} className="whitespace-nowrap px-2.5 py-1.5">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.slice(0, 4).map((r, i) => (
                      <tr key={i} className="border-t border-border">
                        {panel.columns.map((c) => (
                          <td key={c} className="whitespace-nowrap px-2.5 py-1.5 text-foreground">
                            {r[c]}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2 text-xs">
                <span className="text-muted-text">{panel.toplamLabel}</span>
                <span className="font-bold text-foreground">{panel.toplamValue}</span>
              </div>
            </div>
          );
        })}
      </div>

      {detail ? (
        <Modal title={detail.title} onClose={() => setDetail(null)} maxWidth="max-w-2xl">
          <YatayKaydirma className="rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                  {detail.columns.map((c) => (
                    <th key={c} className="whitespace-nowrap px-4 py-2.5">
                      {c}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {genericModuleRowsDemo(demo, `rapor-proje-${detail.key}`, detail.columns, 6).map((r, i) => (
                  <tr key={i} className="border-t border-border">
                    {detail.columns.map((c) => (
                      <td key={c} className="whitespace-nowrap px-4 py-2.5 text-foreground">
                        {r[c]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </YatayKaydirma>
        </Modal>
      ) : null}
    </div>
  );
}

/** Yönetici önizlemesinde örnek rapor, gerçek hesaplarda yalnızca girilen kayıtlardan hesaplanan rapor. */
export function ProjeRaporu() {
  const demo = useDemoIcerik();
  return demo ? <ProjeRaporuDemo /> : <ProjeRaporuGercek />;
}
