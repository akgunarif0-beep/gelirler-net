"use client";

import { useMemo, useState } from "react";
import { Download, FileText } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { Modal } from "@/components/ui/Modal";
import { KpiCard } from "@/components/panel/KpiCard";
import { useMukellefStore } from "@/lib/mukellef-store";
import { downloadCsv } from "@/lib/utils";
import {
  BORDRO_DONEMLERI,
  bordroKey,
  efektifKepKaydi,
  formatTl,
  hesaplaBordro,
  personelBrutUcret,
  seedBordroPersonelListesi,
  type BordroHesap,
} from "./bordro-utils";

export function BordrolarListesi() {
  const store = useMukellefStore();
  const demo = store?.demo ?? true;
  // Bordro, Personel > Personel Listesi'ndeki kayıtlarla çalışır.
  const personelSeed = useMemo(() => seedBordroPersonelListesi(), []);
  const personel = store?.getExtraRows("personel-listesi", personelSeed) ?? personelSeed;
  const [donemKey, setDonemKey] = useState(BORDRO_DONEMLERI[BORDRO_DONEMLERI.length - 1].key);
  const [detay, setDetay] = useState<BordroHesap | null>(null);

  const donem = BORDRO_DONEMLERI.find((d) => d.key === donemKey) ?? BORDRO_DONEMLERI[0];

  const kayitlar = useMemo(() => {
    return personel.map((p) => {
      const id = p.__rowId;
      const ad = p["Adı Soyadı"];
      const hesap = hesaplaBordro(
        id,
        ad,
        donem.key,
        donem.label,
        demo && !(p as Record<string, string>)["Brüt Ücret"] ? undefined : personelBrutUcret(p),
      );
      const kepKaydi = efektifKepKaydi(store?.bordroKepKayitlari?.[bordroKey(id, donem.key)], donem, id, ad, demo);
      return { hesap, kepKaydi };
    });
  }, [personel, donem, store?.bordroKepKayitlari, demo]);

  const toplamNet = kayitlar.reduce((sum, k) => sum + k.hesap.netUcret, 0);
  const gonderilenSayisi = kayitlar.filter((k) => k.kepKaydi.durum === "Gönderildi").length;

  const tableRows = kayitlar.map((k) => ({
    __rowId: k.hesap.personelId,
    Personel: k.hesap.adSoyad,
    Dönem: k.hesap.donemLabel,
    Brüt: formatTl(k.hesap.brutUcret),
    Net: formatTl(k.hesap.netUcret),
    "KEP Durumu": k.kepKaydi.durum,
  }));

  const exportCsv = () => {
    downloadCsv(
      `bordrolar-${donem.key}.csv`,
      kayitlar.map((k) => ({
        Personel: k.hesap.adSoyad,
        Donem: k.hesap.donemLabel,
        BrutUcret: String(k.hesap.brutUcret),
        SgkPrimiIsci: String(k.hesap.sgkPrimiIsci),
        IssizlikSigortasiIsci: String(k.hesap.issizlikSigortasiIsci),
        GelirVergisi: String(k.hesap.gelirVergisi),
        DamgaVergisi: String(k.hesap.damgaVergisi),
        NetUcret: String(k.hesap.netUcret),
        KepDurumu: k.kepKaydi.durum,
      })),
      [
        { key: "Personel", label: "Personel" },
        { key: "Donem", label: "Dönem" },
        { key: "BrutUcret", label: "Brüt Ücret" },
        { key: "SgkPrimiIsci", label: "SGK Primi (İşçi)" },
        { key: "IssizlikSigortasiIsci", label: "İşsizlik Sigortası (İşçi)" },
        { key: "GelirVergisi", label: "Gelir Vergisi" },
        { key: "DamgaVergisi", label: "Damga Vergisi" },
        { key: "NetUcret", label: "Net Ücret" },
        { key: "KepDurumu", label: "KEP Durumu" },
      ],
    );
    store?.pushToast("Bordro listesi CSV olarak indirildi.", "success");
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="font-medium text-foreground">Dönem</span>
          <select
            value={donemKey}
            onChange={(e) => setDonemKey(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            {BORDRO_DONEMLERI.map((d) => (
              <option key={d.key} value={d.key}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={exportCsv}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
        >
          <Download size={13} />
          CSV Olarak Dışa Aktar
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Toplam Bordro Sayısı" value={String(kayitlar.length)} tone="flat" />
        <KpiCard label="Toplam Net Ödeme" value={formatTl(toplamNet)} tone="up" />
        <KpiCard
          label="KEP ile Gönderilen"
          value={`${gonderilenSayisi} / ${kayitlar.length}`}
          tone={gonderilenSayisi === kayitlar.length ? "up" : "flat"}
        />
      </div>

      <Card className="flex flex-col gap-3 p-0">
        <div className="flex items-center justify-between px-5 pt-4">
          <h3 className="text-sm font-bold text-foreground">{donem.label} Bordroları</h3>
        </div>
        <div className="px-5 pb-4">
          <DataTable
            searchable
            searchPlaceholder="Personel ara..."
            columns={["Personel", "Dönem", "Brüt", "Net", "KEP Durumu"]}
            rows={tableRows}
            rowKey={(r) => r.__rowId}
            renderRowActions={(row) => {
              const k = kayitlar.find((x) => x.hesap.personelId === row.__rowId);
              if (!k) return null;
              return (
                <button
                  type="button"
                  onClick={() => setDetay(k.hesap)}
                  className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
                >
                  <FileText size={12} />
                  Pusulayı Görüntüle
                </button>
              );
            }}
          />
        </div>
      </Card>

      {detay ? (
        <Modal title={`Ücret Hesap Pusulası — ${detay.adSoyad}`} onClose={() => setDetay(null)} maxWidth="max-w-lg">
          <PusulaDetay hesap={detay} />
        </Modal>
      ) : null}
    </div>
  );
}

export function PusulaDetay({ hesap }: { hesap: BordroHesap }) {
  const satirlar: { label: string; value: string; vurgu?: boolean; eksi?: boolean }[] = [
    { label: "Brüt Ücret", value: formatTl(hesap.brutUcret), vurgu: true },
    { label: "SGK Primi (İşçi Payı %14)", value: `-${formatTl(hesap.sgkPrimiIsci)}`, eksi: true },
    { label: "İşsizlik Sigortası (İşçi Payı %1)", value: `-${formatTl(hesap.issizlikSigortasiIsci)}`, eksi: true },
    { label: "Gelir Vergisi Matrahı", value: formatTl(hesap.gelirVergisiMatrahi) },
    { label: "Gelir Vergisi (basitleştirilmiş %15)", value: `-${formatTl(hesap.gelirVergisi)}`, eksi: true },
    { label: "Damga Vergisi (‰7,59)", value: `-${formatTl(hesap.damgaVergisi)}`, eksi: true },
    { label: "Net Ücret", value: formatTl(hesap.netUcret), vurgu: true },
    { label: "İşveren SGK Primi (%15,5 — bilgi amaçlı)", value: formatTl(hesap.sgkPrimiIsveren) },
  ];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2 text-sm">
        <span className="text-muted-text">Dönem</span>
        <span className="font-semibold text-foreground">{hesap.donemLabel}</span>
      </div>
      <div className="flex flex-col gap-1.5 rounded-xl border border-border">
        {satirlar.map((s) => (
          <div
            key={s.label}
            className={`flex items-center justify-between px-3 py-2 text-sm ${
              s.vurgu ? "bg-muted-bg font-bold text-foreground" : "text-foreground/80"
            }`}
          >
            <span>{s.label}</span>
            <span className={s.eksi ? "text-destructive-text" : ""}>{s.value}</span>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted-text">
        Bu hesaplama basitleştirilmiş bir demo modelidir; kümülatif gelir vergisi dilimlerini, AGİ/engellilik
        indirimlerini ve güncel SGK taban/tavan tutarlarını yansıtmaz. Gerçek bordro hesaplaması için muhasebe
        yazılımınızın resmi bordro modülünü kullanın.
      </p>
    </div>
  );
}
