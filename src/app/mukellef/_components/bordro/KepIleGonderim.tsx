"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Mail, Send, ShieldCheck, Signature, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { useMukellefStore } from "@/lib/mukellef-store";
import { formatDate } from "@/lib/utils";
import {
  BORDRO_DONEMLERI,
  bordroKey,
  efektifKepKaydi,
  personelKepAdresi,
  seedBordroPersonelListesi,
} from "./bordro-utils";

type Asama = "idle" | "imzalaniyor" | "iletiliyor" | "tamam";

export function KepIleGonderim() {
  const store = useMukellefStore();
  const demo = store?.demo ?? true;
  // Bordro, Personel > Personel Listesi'ndeki kayıtlarla çalışır.
  const personelSeed = useMemo(() => seedBordroPersonelListesi(), []);
  const personel = store?.getExtraRows("personel-listesi", personelSeed) ?? personelSeed;
  const [donemKey, setDonemKey] = useState(BORDRO_DONEMLERI[BORDRO_DONEMLERI.length - 1].key);
  const [secili, setSecili] = useState<Set<string>>(new Set());
  const [asama, setAsama] = useState<Asama>("idle");

  const donem = BORDRO_DONEMLERI.find((d) => d.key === donemKey) ?? BORDRO_DONEMLERI[0];
  const parkKepIkEtkin = !!store?.activatedModules?.["park-kep-ik"];

  const kayitlar = useMemo(
    () =>
      personel.map((p) => {
        const id = p.__rowId;
        const ad = p["Adı Soyadı"];
        const kepKaydi = efektifKepKaydi(store?.bordroKepKayitlari?.[bordroKey(id, donem.key)], donem, id, ad, demo);
        return { personelId: id, adSoyad: ad, kepKaydi };
      }),
    [personel, donem, store?.bordroKepKayitlari, demo],
  );

  const gonderilmemis = kayitlar.filter((k) => k.kepKaydi.durum !== "Gönderildi");
  const gonderilmis = kayitlar.filter((k) => k.kepKaydi.durum === "Gönderildi");

  const toggle = (id: string) => {
    setSecili((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const hepsiniSec = () => {
    setSecili(new Set(gonderilmemis.map((k) => k.personelId)));
  };

  const gonder = async () => {
    if (!parkKepIkEtkin) {
      store?.pushToast("KEP ile gönderim için önce Market'ten Park KEP-İK modülünü etkinleştirin.", "destructive");
      return;
    }
    if (secili.size === 0) {
      store?.pushToast("Lütfen en az bir personel seçin.", "destructive");
      return;
    }
    setAsama("imzalaniyor");
    await new Promise((resolve) => setTimeout(resolve, 900));
    setAsama("iletiliyor");
    await new Promise((resolve) => setTimeout(resolve, 900));
    const entries = Array.from(secili).map((id) => {
      const k = kayitlar.find((x) => x.personelId === id)!;
      return { key: bordroKey(id, donem.key), kepAdresi: personelKepAdresi(k.adSoyad) };
    });
    store?.kepIleGonder(entries);
    setAsama("tamam");
    store?.pushToast(`${entries.length} bordro e-imza ile imzalanıp KEP ile gönderildi (demo).`, "success");
    setSecili(new Set());
    setTimeout(() => setAsama("idle"), 1200);
  };

  const logRows = kayitlar
    .filter((k) => k.kepKaydi.durum === "Gönderildi")
    .map((k) => ({
      __rowId: k.personelId,
      Personel: k.adSoyad,
      "KEP Adresi": k.kepKaydi.kepAdresi ?? "—",
      "İleti No": k.kepKaydi.kepIletiNo ?? "—",
      "Gönderim Tarihi": k.kepKaydi.gonderimTarihi ? formatDate(k.kepKaydi.gonderimTarihi) : "—",
      Durum: k.kepKaydi.durum,
    }));

  return (
    <div className="flex flex-col gap-4">
      {!parkKepIkEtkin ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            KEP ile gönderim, Park KEP-İK modülünün etkinleştirilmesini gerektirir.{" "}
            <Link href="/mukellef/ayarlar/market" className="font-semibold text-primary hover:underline">
              Market&apos;ten etkinleştirin
            </Link>
            .
          </span>
        </div>
      ) : null}

      <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
        <TriangleAlert size={15} className="mt-0.5 shrink-0" />
        <span>
          <strong>Demo/Simülasyon:</strong> Bu ekran Park Entegrasyon&apos;un KEP-İK ürününün akışını (imzalama →
          KEP&apos;e iletim → teslim kanıtı → elektronik arşiv) model alır. Hiçbir gerçek KEP sağlayıcısına (PTT KEP,
          e-Güven KEP, vb.) ağ çağrısı yapılmaz, gerçek bir e-imza oluşturulmaz ve personele gerçekte hiçbir e-posta
          veya SMS gönderilmez — tüm KEP adresleri ve ileti numaraları kurgusaldır.
        </span>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="font-medium text-foreground">Dönem</span>
          <select
            value={donemKey}
            onChange={(e) => {
              setDonemKey(e.target.value);
              setSecili(new Set());
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          >
            {BORDRO_DONEMLERI.map((d) => (
              <option key={d.key} value={d.key}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={hepsiniSec}
            disabled={gonderilmemis.length === 0}
            className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            Tümünü Seç
          </button>
          <button
            type="button"
            onClick={gonder}
            disabled={asama !== "idle" || !parkKepIkEtkin || secili.size === 0}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:opacity-50"
          >
            {asama === "idle" && <Signature size={14} />}
            {asama === "imzalaniyor" && <Loader2 size={14} className="animate-spin" />}
            {asama === "iletiliyor" && <Send size={14} className="animate-pulse" />}
            {asama === "tamam" && <ShieldCheck size={14} />}
            {asama === "idle" && `Seçilenleri İmzala ve KEP ile Gönder (${secili.size})`}
            {asama === "imzalaniyor" && "İmzalanıyor..."}
            {asama === "iletiliyor" && "KEP'e İletiliyor..."}
            {asama === "tamam" && "Gönderildi"}
          </button>
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-0">
        <div className="px-5 pt-4">
          <h3 className="text-sm font-bold text-foreground">{donem.label} — Gönderim Bekleyenler</h3>
        </div>
        <div className="flex flex-col gap-1.5 px-5 pb-4">
          {gonderilmemis.length === 0 ? (
            <p className="py-3 text-center text-sm text-muted-text">
              Bu dönem için tüm bordrolar KEP ile gönderilmiş.
            </p>
          ) : (
            gonderilmemis.map((k) => (
              <label
                key={k.personelId}
                className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2.5 text-sm"
              >
                <input
                  type="checkbox"
                  checked={secili.has(k.personelId)}
                  onChange={() => toggle(k.personelId)}
                  disabled={asama !== "idle"}
                  className="h-4 w-4 accent-primary"
                />
                <span className="flex-1 font-medium text-foreground">{k.adSoyad}</span>
                <span className="flex items-center gap-1.5 text-xs text-muted-text">
                  <Mail size={12} />
                  {personelKepAdresi(k.adSoyad)}
                </span>
              </label>
            ))
          )}
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-0">
        <div className="px-5 pt-4">
          <h3 className="text-sm font-bold text-foreground">Teslim Kanıtı / Arşiv Kaydı</h3>
          <p className="text-xs text-muted-text">
            {gonderilmis.length} kayıt — gönderen/alıcı/zaman damgası bilgisi (SGK denetimlerinde kanıt olarak
            kullanılabilir biçimde ~10-20 yıl arşivlenir).
          </p>
        </div>
        <div className="px-5 pb-4">
          <DataTable
            columns={["Personel", "KEP Adresi", "İleti No", "Gönderim Tarihi", "Durum"]}
            rows={logRows}
            rowKey={(r) => r.__rowId}
            emptyMessage="Bu dönem için henüz KEP ile gönderim yapılmamış."
          />
        </div>
      </Card>
    </div>
  );
}
