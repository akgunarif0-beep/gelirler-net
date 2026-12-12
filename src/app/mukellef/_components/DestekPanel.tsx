"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Loader2, Lock, Plus } from "lucide-react";
import { PageHeading, Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import {
  DosyaSecici,
  HataKutusu,
  MesajAkisi,
  YanitFormu,
  dosyalarlaGonder,
} from "@/components/destek/DestekOrtak";
import { destekTalebiOlustur, destekTalebineYanitYaz } from "@/app/actions/destek";
import {
  DESTEK_KATEGORILERI,
  DESTEK_ONCELIKLERI,
  MESAJ_MAX_UZUNLUK,
  formatTarih,
  formatTarihSaat,
  destekYolu,
  type DestekMesaji,
  type DestekPaneli,
  type DestekTalebi,
} from "@/lib/destek";
import { cn } from "@/lib/utils";

const PRIORITY_DOT: Record<string, string> = {
  Yüksek: "bg-destructive-text",
  Orta: "bg-warning-text",
  Düşük: "bg-muted-text",
};

const DURUM_ACIKLAMA: Record<string, string> = {
  Açık: "Talebiniz destek ekibine iletildi, yanıt bekleniyor.",
  İşlemde: "Talebiniz ilgili birim tarafından inceleniyor.",
  Cevaplandı: "Destek ekibi talebinize yanıt verdi. Gerekirse aşağıdan cevap yazabilirsiniz.",
  Kapalı: "Bu talep kapatıldı.",
};

const inputClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

export function DestekPanel({
  panel,
  talepler,
  secili,
  mesajlar,
  yapilandirildi,
}: {
  panel: DestekPaneli;
  talepler: DestekTalebi[];
  secili: DestekTalebi | null;
  mesajlar: DestekMesaji[];
  yapilandirildi: boolean;
}) {
  const router = useRouter();
  const [yeniAcik, setYeniAcik] = useState(false);

  const rows = talepler.map((t) => ({
    id: t.id,
    kod: t.kod,
    konu: t.konu,
    kategori: t.kategori,
    guncelleme: formatTarih(t.updatedAt),
    Durum: t.durum,
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeading
          title="Destek Taleplerim"
          subtitle="gelirler.net ekibine ilettiğiniz destek taleplerini ve yanıtları buradan takip edin"
        />
        <button
          type="button"
          onClick={() => setYeniAcik(true)}
          disabled={!yapilandirildi}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:opacity-50"
        >
          <Plus size={13} />
          Yeni Talep Oluştur
        </button>
      </div>

      {!yapilandirildi ? (
        <Card className="text-sm text-muted-text">Destek sistemi şu anda kullanılamıyor.</Card>
      ) : null}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <DataTable
            searchable
            searchPlaceholder="Talep no, konu veya kategori ara..."
            columns={[
              { key: "kod", label: "Talep No" },
              { key: "konu", label: "Konu" },
              { key: "kategori", label: "Kategori" },
              { key: "guncelleme", label: "Son İşlem" },
              { key: "Durum", label: "Durum" },
            ]}
            rows={rows}
            rowKey={(row) => row.id}
            activeRowKey={secili?.id}
            onRowClick={(row) => router.push(`${destekYolu(panel)}?talep=${row.kod}`, { scroll: false })}
            emptyMessage="Henüz destek talebiniz yok. Sağ üstteki “Yeni Talep Oluştur” ile ilk talebinizi açabilirsiniz."
          />
        </div>

        <div className="w-full shrink-0 lg:w-[440px]">
          {secili ? (
            <Card className="flex flex-col gap-0 overflow-hidden p-0">
              <div className="flex items-start justify-between gap-2 border-b border-border p-4">
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-xs font-semibold text-muted-text">{secili.kod}</span>
                  <span className="break-words text-sm font-bold text-foreground">{secili.konu}</span>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-text">
                    <span>{secili.kategori}</span>
                    <span className="flex items-center gap-1">
                      <span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY_DOT[secili.oncelik])} />
                      {secili.oncelik} öncelik
                    </span>
                    <span>Açılış: {formatTarihSaat(secili.createdAt)}</span>
                  </div>
                </div>
                <StatusBadge status={secili.durum} />
              </div>

              <div
                className={cn(
                  "flex items-start gap-2 border-b border-border px-4 py-2 text-[11.5px]",
                  secili.durum === "Cevaplandı" ? "bg-success-bg text-success-text" : "bg-muted-bg/60 text-muted-text",
                )}
              >
                {secili.durum === "Cevaplandı" ? (
                  <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
                ) : secili.durum === "Kapalı" ? (
                  <Lock size={13} className="mt-0.5 shrink-0" />
                ) : (
                  <Clock size={13} className="mt-0.5 shrink-0" />
                )}
                <span>{DURUM_ACIKLAMA[secili.durum]}</span>
              </div>

              <div className="flex max-h-[460px] min-h-[220px] flex-col gap-3 overflow-y-auto bg-muted-bg/40 p-4">
                <MesajAkisi mesajlar={mesajlar} bakis="musteri" />
              </div>

              <div className="border-t border-border p-3">
                {secili.durum === "Kapalı" ? (
                  <p className="text-center text-xs text-muted-text">
                    Bu talep kapatıldığı için yeni mesaj yazılamaz. Başka bir konuda yardım için{" "}
                    <button type="button" onClick={() => setYeniAcik(true)} className="font-semibold text-primary hover:underline">
                      yeni talep oluşturun
                    </button>
                    .
                  </p>
                ) : (
                  <YanitFormu
                    action={destekTalebineYanitYaz}
                    talepId={secili.id}
                    placeholder="Destek ekibine cevap yazın..."
                  />
                )}
              </div>
            </Card>
          ) : (
            <Card className="text-center text-sm text-muted-text">Görüntülenecek talep yok.</Card>
          )}
        </div>
      </div>

      {yeniAcik ? <YeniTalepModal onClose={() => setYeniAcik(false)} /> : null}
    </div>
  );
}

function YeniTalepModal({ onClose }: { onClose: () => void }) {
  const [state, formAction, pending] = useActionState(destekTalebiOlustur, { ok: false });
  const [dosyalar, setDosyalar] = useState<File[]>([]);
  const [yerelHata, setYerelHata] = useState<string | null>(null);

  return (
    <Modal title="Yeni Destek Talebi" onClose={onClose} maxWidth="max-w-lg">
      <form action={dosyalarlaGonder(formAction, dosyalar)} className="flex flex-col gap-3.5">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Konu</span>
          <input name="konu" required minLength={3} maxLength={150} placeholder="Sorununuzu kısaca özetleyin" className={inputClass} />
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">İlgili birim / kategori</span>
            <select name="kategori" required defaultValue="" className={inputClass}>
              <option value="" disabled>
                Seçin
              </option>
              {DESTEK_KATEGORILERI.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Öncelik</span>
            <select name="oncelik" defaultValue="Orta" className={inputClass}>
              {DESTEK_ONCELIKLERI.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Açıklama</span>
          <textarea
            name="mesaj"
            required
            minLength={10}
            maxLength={MESAJ_MAX_UZUNLUK}
            rows={5}
            placeholder="Sorununuzu ayrıntılı olarak yazın"
            className={cn(inputClass, "resize-y")}
          />
        </label>
        <DosyaSecici dosyalar={dosyalar} onChange={setDosyalar} onHata={setYerelHata} />
        <HataKutusu kod={yerelHata ?? (!state.ok ? state.hata : null)} />
        <button
          type="submit"
          disabled={pending}
          className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
          {pending ? "Gönderiliyor..." : "Talebi Gönder"}
        </button>
        <p className="text-center text-[11px] text-muted-text">
          Talebiniz yanıtlandığında e-posta adresinize bilgilendirme gönderilir.
        </p>
      </form>
    </Modal>
  );
}
