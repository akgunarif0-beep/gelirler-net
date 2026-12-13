"use client";

import { useMemo, useRef, useState } from "react";
import { AlertTriangle, Box, CheckCircle2, FileSpreadsheet, Loader2, UploadCloud, Users2, Wallet, XCircle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import {
  aktarimTanimi,
  normalBaslik,
  satirlariHazirla,
  type AktarimSatiri,
  type AktarimSecenekleri,
  type AktarimTuru,
} from "@/lib/iceri-aktarma";
import { BIRIMLER_STORE_KEY, buildSeedBirimRows } from "../stok/Birimler";
import { KATEGORILER_STORE_KEY } from "../stok/Kategoriler";
import { MARKALAR_STORE_KEY } from "../stok/Markalar";
import { DEPOLAR_STOK_STORE_KEY } from "../stok/Depolar";
import { STOK_LISTESI_STORE_KEY } from "../stok/StokKartiEkle";
import { CARI_LISTESI_STORE_KEY } from "../cari/CariEkle";

const TURLER: { id: AktarimTuru; label: string; icon: typeof Box; hedef: string }[] = [
  { id: "stok", label: "Stok İçeri Aktarma", icon: Box, hedef: STOK_LISTESI_STORE_KEY },
  { id: "cari", label: "Cari (Müşteri/Tedarikçi) İçeri Aktarma", icon: Wallet, hedef: CARI_LISTESI_STORE_KEY },
  { id: "personel", label: "Personel İçeri Aktarma", icon: Users2, hedef: "personel-listesi" },
];

export function IceriAktarmaTab() {
  const store = useMukellefStore();
  const [tur, setTur] = useState<AktarimTuru>("stok");
  const [dosyaAdi, setDosyaAdi] = useState<string | null>(null);
  const [sonuc, setSonuc] = useState<AktarimSatiri[] | null>(null);
  const [eksikBasliklar, setEksikBasliklar] = useState<string[]>([]);
  const [isleniyor, setIsleniyor] = useState<"" | "sablon" | "okuma">("");
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const secenekler = useMemo<AktarimSecenekleri>(() => {
    const satir = (k: string, seed: Record<string, string>[] = []) => store?.getExtraRows(k, seed) ?? seed;
    return {
      birimler: satir(BIRIMLER_STORE_KEY, buildSeedBirimRows())
        .filter((r) => r.Durum !== "Pasif")
        .map((r) => r["Birim Adı"]),
      kategoriler: satir(KATEGORILER_STORE_KEY).map((r) => r["Kategori Adı"]).filter(Boolean),
      markalar: satir(MARKALAR_STORE_KEY).map((r) => r["Marka Adı"]).filter(Boolean),
      depolar: satir(DEPOLAR_STOK_STORE_KEY).map((r) => r["Depo Adı"]).filter(Boolean),
    };
  }, [store]);

  const tanim = useMemo(() => aktarimTanimi(tur, secenekler), [tur, secenekler]);
  const aktif = TURLER.find((t) => t.id === tur)!;

  const temizle = () => {
    setDosyaAdi(null);
    setSonuc(null);
    setEksikBasliklar([]);
  };

  const sablon = async () => {
    setIsleniyor("sablon");
    try {
      const { sablonIndir } = await import("@/lib/excel-sablon");
      await sablonIndir(tanim);
      store?.pushToast(`${tanim.ad} şablonu indirildi.`, "success");
    } catch {
      store?.pushToast("Şablon oluşturulamadı.", "destructive");
    } finally {
      setIsleniyor("");
    }
  };

  const dosyaSec = async (files: FileList | null) => {
    const file = files?.[0];
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      store?.pushToast("Dosya en fazla 10 MB olabilir.", "destructive");
      return;
    }
    setIsleniyor("okuma");
    setDosyaAdi(file.name);
    try {
      const { dosyaOku } = await import("@/lib/excel-sablon");
      const { basliklar, satirlar } = await dosyaOku(file);
      const eksik = tanim.sutunlar.filter((s) => s.zorunlu && !basliklar.includes(normalBaslik(s.baslik))).map((s) => s.baslik);
      setEksikBasliklar(eksik);
      if (eksik.length) {
        setSonuc([]);
        return;
      }
      if (satirlar.length > 5000) {
        store?.pushToast("Tek seferde en fazla 5.000 satır aktarılabilir.", "destructive");
        temizle();
        return;
      }
      const mevcut = store?.getExtraRows(aktif.hedef, []) ?? [];
      setSonuc(satirlariHazirla(tanim, satirlar, mevcut, secenekler));
    } catch (e) {
      console.error("[iceri-aktarma]", e);
      store?.pushToast("Dosya okunamadı. Şablondaki .xlsx biçimini ya da CSV kullanın.", "destructive");
      temizle();
    } finally {
      setIsleniyor("");
    }
  };

  const gecerli = sonuc?.filter((s) => s.kayit) ?? [];
  const hatali = sonuc?.filter((s) => !s.kayit) ?? [];

  const aktar = () => {
    if (!gecerli.length || !store) return;
    store.addExtraRowsToplu(
      aktif.hedef,
      gecerli.map((s) => s.kayit!),
      [],
      `${gecerli.length} ${tanim.ad.toLocaleLowerCase("tr-TR")} kaydı içeri aktarıldı (${dosyaAdi})`,
    );
    store.pushToast(
      hatali.length ? `${gecerli.length} kayıt aktarıldı, ${hatali.length} hatalı satır atlandı.` : `${gecerli.length} kayıt aktarıldı.`,
      "success",
    );
    temizle();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {TURLER.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTur(t.id);
              temizle();
            }}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
              tur === t.id
                ? "border-primary bg-[#EFF6FF] text-primary"
                : "border-border bg-card text-foreground/80 hover:border-primary hover:text-primary"
            }`}
          >
            <t.icon size={13} />
            {t.label}
          </button>
        ))}
      </div>

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-sm font-bold text-foreground">{aktif.label}</h3>
            <p className="text-xs text-muted-text">
              Önce örnek şablonu indirin, kayıtlarınızı &quot;Veriler&quot; sayfasına girip yükleyin. Aktarmadan önce her satır
              kontrol edilir; hatalı satırlar atlanır.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void sablon()}
            disabled={isleniyor === "sablon"}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {isleniyor === "sablon" ? <Loader2 size={13} className="animate-spin" /> : <FileSpreadsheet size={13} />}
            Örnek Şablonu İndir (.xlsx)
          </button>
        </div>

        <details className="rounded-lg border border-border bg-background px-3 py-2 text-xs">
          <summary className="cursor-pointer font-semibold text-foreground">
            Şablondaki sütunlar ({tanim.sutunlar.length}) — * zorunlu
          </summary>
          <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
            {tanim.sutunlar.map((s) => (
              <div key={s.baslik}>
                <span className="font-semibold text-foreground">
                  {s.baslik}
                  {s.zorunlu ? " *" : ""}
                </span>
                <span className="text-muted-text"> — {s.aciklama}</span>
              </div>
            ))}
          </div>
        </details>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void dosyaSec(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
            dragOver ? "border-primary bg-[#EFF6FF]" : "border-border bg-background hover:border-primary/60"
          }`}
        >
          {isleniyor === "okuma" ? <Loader2 size={28} className="animate-spin text-primary" /> : <UploadCloud size={28} className="text-primary" />}
          <p className="text-sm font-semibold text-foreground">
            {dosyaAdi ?? "Doldurduğunuz şablonu buraya sürükleyin veya seçmek için tıklayın"}
          </p>
          <p className="text-xs text-muted-text">.xlsx veya .csv, en fazla 10 MB / 5.000 satır</p>
          <input
            ref={inputRef}
            type="file"
            accept=".xlsx,.csv"
            className="hidden"
            onChange={(e) => void dosyaSec(e.target.files)}
          />
        </div>

        {eksikBasliklar.length ? (
          <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-bg px-3 py-2.5 text-xs text-destructive-text">
            <XCircle size={15} className="mt-0.5 shrink-0" />
            <span>
              Dosyada zorunlu sütun(lar) bulunamadı: <strong>{eksikBasliklar.join(", ")}</strong>. Lütfen indirdiğiniz şablonun
              başlık satırını değiştirmeden kullanın.
            </span>
          </div>
        ) : null}

        {sonuc && sonuc.length > 0 ? (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="flex items-center gap-1 rounded-full bg-success-bg px-2.5 py-1 font-semibold text-success-text">
                <CheckCircle2 size={13} /> {gecerli.length} aktarılacak
              </span>
              {hatali.length ? (
                <span className="flex items-center gap-1 rounded-full bg-destructive-bg px-2.5 py-1 font-semibold text-destructive-text">
                  <XCircle size={13} /> {hatali.length} hatalı (atlanacak)
                </span>
              ) : null}
              {sonuc.some((s) => s.uyarilar.length) ? (
                <span className="flex items-center gap-1 rounded-full bg-warning-bg-strong px-2.5 py-1 font-semibold text-warning-text">
                  <AlertTriangle size={13} /> {sonuc.filter((s) => s.uyarilar.length).length} uyarılı
                </span>
              ) : null}
            </div>
            <div className="max-h-[360px] overflow-auto rounded-xl border border-border">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-muted-bg">
                  <tr className="text-left font-semibold text-muted-text">
                    <th className="px-3 py-2">Satır</th>
                    <th className="px-3 py-2">Kayıt</th>
                    <th className="px-3 py-2">Durum</th>
                  </tr>
                </thead>
                <tbody>
                  {sonuc.map((s) => (
                    <tr key={s.satirNo} className="border-t border-border align-top">
                      <td className="px-3 py-1.5 text-muted-text">{s.satirNo}</td>
                      <td className="px-3 py-1.5 font-medium text-foreground">{s.ozet}</td>
                      <td className="px-3 py-1.5">
                        {s.hatalar.length ? (
                          <span className="text-destructive-text">{s.hatalar.join(" · ")}</span>
                        ) : (
                          <span className="text-success-text">Hazır</span>
                        )}
                        {s.uyarilar.length ? <span className="block text-warning-text">{s.uyarilar.join(" · ")}</span> : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : sonuc && !eksikBasliklar.length ? (
          <p className="text-xs text-muted-text">Dosyada aktarılacak satır bulunamadı.</p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {dosyaAdi ? (
            <button
              type="button"
              onClick={temizle}
              className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
            >
              Vazgeç
            </button>
          ) : null}
          <button
            type="button"
            disabled={!gecerli.length}
            onClick={aktar}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {gecerli.length ? `${gecerli.length} Kaydı İçeri Aktar` : "İçeri Aktar"}
          </button>
        </div>
      </Card>
    </div>
  );
}
