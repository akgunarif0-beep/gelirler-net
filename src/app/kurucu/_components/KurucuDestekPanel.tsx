"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail } from "lucide-react";
import { PageHeading, Card, SectionLabel } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { HataKutusu, MesajAkisi, YanitFormu } from "@/components/destek/DestekOrtak";
import { destekDurumGuncelle, destekYoneticiYaniti } from "@/app/actions/destek";
import {
  DESTEK_DURUMLARI,
  DESTEK_PANEL_ADLARI,
  formatTarih,
  formatTarihSaat,
  type DestekMesaji,
  type DestekTalebi,
} from "@/lib/destek";
import { cn } from "@/lib/utils";

const PRIORITY_TONE: Record<string, string> = {
  Yüksek: "text-destructive-text",
  Orta: "text-warning-text",
  Düşük: "text-muted-text",
};

const DURUM_EPOSTA_NOTU: Record<string, string> = {
  İşlemde: "Müşteriye “talebiniz işleme alındı” e-postası gider.",
  Kapalı: "Müşteriye “talebiniz kapatıldı” e-postası gider.",
};

type Filtre = "Tümü" | (typeof DESTEK_DURUMLARI)[number];

export function KurucuDestekPanel({
  talepler,
  secili,
  mesajlar,
  yapilandirildi,
}: {
  talepler: DestekTalebi[];
  secili: DestekTalebi | null;
  mesajlar: DestekMesaji[];
  yapilandirildi: boolean;
}) {
  const router = useRouter();
  const [filtre, setFiltre] = useState<Filtre>("Tümü");

  const sayilar = Object.fromEntries(
    DESTEK_DURUMLARI.map((d) => [d, talepler.filter((t) => t.durum === d).length]),
  ) as Record<string, number>;

  const rows = talepler
    .filter((t) => filtre === "Tümü" || t.durum === filtre)
    .map((t) => ({
      id: t.id,
      kod: t.kod,
      konu: t.konu,
      musteri: t.musteriAd ?? t.musteriEmail,
      panel: DESTEK_PANEL_ADLARI[t.panel],
      kategori: t.kategori,
      oncelik: t.oncelik,
      guncelleme: formatTarih(t.updatedAt),
      Durum: t.durum,
    }));

  return (
    <div className="flex flex-col gap-4">
      <PageHeading title="Destek Talepleri" subtitle="Müşterilerden gelen destek taleplerini yanıtla ve yönet" />

      {!yapilandirildi ? (
        <Card className="text-sm text-muted-text">Destek veritabanı yapılandırılmamış.</Card>
      ) : null}

      <div className="flex flex-wrap gap-1.5">
        {(["Tümü", ...DESTEK_DURUMLARI] as Filtre[]).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFiltre(f)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
              filtre === f
                ? "border-primary bg-primary text-white"
                : "border-border bg-card text-muted-text hover:text-foreground",
            )}
          >
            {f} {f === "Tümü" ? talepler.length : sayilar[f]}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1">
          <DataTable
            searchable
            searchPlaceholder="Talep no, konu, müşteri ara..."
            columns={[
              { key: "kod", label: "Talep No" },
              { key: "konu", label: "Konu" },
              { key: "musteri", label: "Müşteri" },
              { key: "panel", label: "Panel" },
              { key: "oncelik", label: "Öncelik" },
              { key: "guncelleme", label: "Son İşlem" },
              { key: "Durum", label: "Durum" },
            ]}
            rows={rows}
            rowKey={(row) => row.id}
            activeRowKey={secili?.id}
            onRowClick={(row) => router.push(`/kurucu/destek?talep=${row.kod}`, { scroll: false })}
            emptyMessage="Bu filtrede talep yok."
          />
        </div>

        <div className="w-full shrink-0 xl:w-[460px]">
          {secili ? (
            <Card className="flex flex-col gap-0 overflow-hidden p-0">
              <div className="flex flex-col gap-3 border-b border-border p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span className="text-xs font-semibold text-muted-text">{secili.kod}</span>
                    <span className="break-words text-sm font-bold text-foreground">{secili.konu}</span>
                  </div>
                  <StatusBadge status={secili.durum} />
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
                  <dt className="text-muted-text">Müşteri</dt>
                  <dd className="min-w-0 font-medium text-foreground">
                    {secili.musteriAd ?? "—"}
                    <a
                      href={`mailto:${secili.musteriEmail}`}
                      className="ml-1.5 inline-flex items-center gap-1 font-normal text-primary hover:underline"
                    >
                      <Mail size={11} />
                      {secili.musteriEmail}
                    </a>
                  </dd>
                  <dt className="text-muted-text">Panel</dt>
                  <dd className="text-foreground">{DESTEK_PANEL_ADLARI[secili.panel]}</dd>
                  <dt className="text-muted-text">Kategori</dt>
                  <dd className="text-foreground">{secili.kategori}</dd>
                  <dt className="text-muted-text">Öncelik</dt>
                  <dd className={cn("font-semibold", PRIORITY_TONE[secili.oncelik])}>{secili.oncelik}</dd>
                  <dt className="text-muted-text">Açılış</dt>
                  <dd className="text-foreground">{formatTarihSaat(secili.createdAt)}</dd>
                </dl>
                <DurumFormu talep={secili} />
              </div>

              <div className="flex max-h-[460px] min-h-[220px] flex-col gap-3 overflow-y-auto bg-muted-bg/40 p-4">
                <MesajAkisi mesajlar={mesajlar} bakis="destek" />
              </div>

              <div className="flex flex-col gap-1.5 border-t border-border p-3">
                <SectionLabel>YANIT YAZ</SectionLabel>
                <YanitFormu
                  action={destekYoneticiYaniti}
                  talepId={secili.id}
                  placeholder={`${secili.musteriAd ?? "Müşteriye"} yanıt yazın... (müşteriye “talebiniz cevaplandı” e-postası gider)`}
                  yonetici
                />
              </div>
            </Card>
          ) : (
            <Card className="text-center text-sm text-muted-text">Henüz destek talebi yok.</Card>
          )}
        </div>
      </div>
    </div>
  );
}

function DurumFormu({ talep }: { talep: DestekTalebi }) {
  const [state, formAction, pending] = useActionState(destekDurumGuncelle, { ok: false });
  const [durum, setDurum] = useState<string>(talep.durum);

  return (
    <form action={formAction} className="flex flex-col gap-1.5">
      <input type="hidden" name="talepId" value={talep.id} />
      <SectionLabel>DURUM</SectionLabel>
      <div className="flex items-center gap-2">
        <select
          name="durum"
          value={durum}
          onChange={(e) => setDurum(e.target.value)}
          className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        >
          {DESTEK_DURUMLARI.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={pending || durum === talep.durum}
          className="flex items-center gap-1.5 rounded-lg border border-primary px-3 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {pending ? <Loader2 size={13} className="animate-spin" /> : null}
          Kaydet
        </button>
      </div>
      {durum !== talep.durum && DURUM_EPOSTA_NOTU[durum] ? (
        <p className="text-[11px] text-muted-text">{DURUM_EPOSTA_NOTU[durum]}</p>
      ) : null}
      <HataKutusu kod={!state.ok ? state.hata : null} />
    </form>
  );
}
