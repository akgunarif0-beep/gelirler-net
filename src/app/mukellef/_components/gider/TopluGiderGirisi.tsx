"use client";

/**
 * Robom.com incelemesinde görülen "Toplu Gider Girişi" (fiş/fatura
 * fotoğraflarından yapay zeka ile toplu gider okuma) özelliğinin gerçekçi
 * simülasyonu.
 *
 * Bu ortamda gerçek bir görüntü işleme / OCR / yapay zeka servisi
 * ÇALIŞMAZ. Kullanıcı bir veya daha fazla fiş/fatura görseli (veya PDF)
 * seçtiğinde, dosya adı ve boyutundan türetilen deterministik bir tohuma
 * (seed) göre örnek Tedarikçi / Tutar / Tarih / KDV değerleri üretilir ve
 * "Onayınızı Bekleyen Giderler" kuyruğuna eklenir. Kullanıcı bu değerleri
 * onaylamadan önce serbestçe düzenleyebilir; "Onayla" dediğinde satır,
 * GiderEkle.tsx'teki manuel akışla birebir aynı şekilde Gider Listesi'ne
 * (GIDER_LISTESI_STORE_KEY) eklenir.
 */

import { useEffect, useRef, useState } from "react";
import { fisOkuAction, fisOkuyucuDurumu } from "@/app/actions/fis-oku";
import { fisDosyasiHazirla } from "@/lib/logo";
import {
  Check,
  FileImage,
  Loader2,
  Sparkles,
  Trash2,
  TriangleAlert,
  Upload,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { KategoriSecici } from "@/components/panel/KategoriSecici";
import { useMukellefStore } from "@/lib/mukellef-store";
import { mukellefler } from "@/lib/mock-data";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { GIDER_LISTESI_STORE_KEY, SEED_GIDERLER } from "./GiderEkle";

const KDV_ORANLARI = [0, 0.01, 0.1, 0.2];
const MAX_DOSYA = 20;

interface KuyrukKalemi {
  id: string;
  dosyaAdi: string;
  tedarikci: string;
  tutar: string;
  tarih: string;
  kdvOran: number;
  aciklama: string;
  /** Gider kategorisi (Gelir-Gider raporu için) */
  kategori?: string;
  fisNo?: string;
  kdvTutari?: string;
  /** Yapay zekanın belgeden okuduğu tedarikçi adı (carilerde yoksa) */
  okunanTedarikci?: string;
  /** Okuma sonucu: hata varsa kullanıcıya gösterilir */
  not?: string;
}

const pad2 = (n: number) => String(n).padStart(2, "0");
const bugunIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const normal = (s: string) =>
  s
    .toLocaleLowerCase("tr-TR")
    .replace(/\b(ltd|şti|sti|a\.?ş|as|san|tic|ve)\b\.?/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** Dosya adı + boyutundan basit, deterministik bir sayısal tohum üretir —
 * aynı dosya her seferinde aynı "AI sonucunu" üretsin diye (gerçek bir hash
 * değildir, sadece demo amaçlı tekrarlanabilirlik sağlar). */
function seedFromFile(file: File): number {
  let hash = 0;
  const kaynak = `${file.name}:${file.size}`;
  for (let i = 0; i < kaynak.length; i++) hash = (hash * 31 + kaynak.charCodeAt(i)) >>> 0;
  return hash;
}

function dosyaAdindanAciklama(dosyaAdi: string): string {
  const uzantisiz = dosyaAdi.replace(/\.[^/.]+$/, "");
  const temiz = uzantisiz.replace(/[-_]+/g, " ").trim();
  if (!temiz || /^(img|photo|resim|foto|scan|image|fiş|fis)?\s*\d*$/i.test(temiz)) {
    return "Fiş/Fatura Görseli (AI ile okundu)";
  }
  return temiz
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0].toLocaleUpperCase("tr-TR") + w.slice(1))
    .join(" ");
}

function kuyrukKalemiUret(file: File, demo: boolean): KuyrukKalemi {
  const seed = seedFromFile(file);
  const tedarikciIdx = seed % mukellefler.length;
  const tutar = 45 + (seed % 48500) / 100; // ~45,00 – 530,00 ₺ aralığında, dosyaya özel sabit tutar
  const gunOnce = seed % 30;
  const tarihObj = new Date();
  tarihObj.setDate(tarihObj.getDate() - gunOnce);
  const kdvOran = KDV_ORANLARI[seed % KDV_ORANLARI.length];

  const pad = (n: number) => String(n).padStart(2, "0");

  return {
    id: `kuyruk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    dosyaAdi: file.name,
    // Demo dışında tedarikçi otomatik atanmaz; kullanıcı kendi carilerinden seçer.
    tedarikci: demo ? (mukellefler[tedarikciIdx]?.name ?? "—") : "",
    tutar: tutar.toFixed(2),
    tarih: `${tarihObj.getFullYear()}-${pad(tarihObj.getMonth() + 1)}-${pad(tarihObj.getDate())}`,
    kdvOran,
    aciklama: dosyaAdindanAciklama(file.name),
  };
}

/** Okunan KDV tutarı yoksa KDV dahil tutardan orana göre hesaplanır. */
function kdvMetni(kalem: KuyrukKalemi, toplam: number) {
  const okunan = Number(kalem.kdvTutari);
  const kdv = okunan > 0 ? okunan : kalem.kdvOran > 0 ? toplam - toplam / (1 + kalem.kdvOran) : 0;
  return kdv > 0 ? `${kdv.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺` : "—";
}

function toTrDate(isoDate: string) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("tr-TR");
}

export function TopluGiderGirisi() {
  const store = useMukellefStore();
  const inputRef = useRef<HTMLInputElement>(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [kuyruk, setKuyruk] = useState<KuyrukKalemi[]>([]);
  const demo = store?.demo ?? true;
  const [aiHazir, setAiHazir] = useState<boolean | null>(null);
  const [ilerleme, setIlerleme] = useState("");

  useEffect(() => {
    if (demo) return;
    let iptal = false;
    void fisOkuyucuDurumu()
      .then((d) => !iptal && setAiHazir(d.hazir))
      .catch(() => !iptal && setAiHazir(false));
    return () => {
      iptal = true;
    };
  }, [demo]);

  /** Okunan tedarikçiyi kullanıcının carileriyle (VKN ya da ünvan) eşleştirir. */
  const cariEsle = (ad: string | null, vkn: string | null) => {
    const cariler = store?.cariler ?? [];
    if (vkn) {
      const c = cariler.find((x) => x.vkn && x.vkn.replace(/\D/g, "") === vkn);
      if (c) return c.name;
    }
    if (ad) {
      const n = normal(ad);
      const c = cariler.find((x) => {
        const m = normal(x.name);
        return m && n && (m === n || m.includes(n) || n.includes(m));
      });
      if (c) return c.name;
    }
    return "";
  };

  const gercekOku = async (files: File[]) => {
    setIsProcessing(true);
    let basarili = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setIlerleme(`${i + 1}/${files.length}: ${f.name}`);
      const kalem: KuyrukKalemi = {
        id: `kuyruk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dosyaAdi: f.name,
        tedarikci: "",
        tutar: "",
        tarih: bugunIso(),
        kdvOran: 0.2,
        aciklama: dosyaAdindanAciklama(f.name).replace(" (AI ile okundu)", ""),
      };
      try {
        const hazir = await fisDosyasiHazirla(f);
        const yanit = await fisOkuAction(hazir);
        if (yanit.ok) {
          const s = yanit.sonuc;
          basarili++;
          const eslesen = cariEsle(s.tedarikci, s.vkn);
          kalem.tedarikci = eslesen || s.tedarikci || "";
          kalem.okunanTedarikci = eslesen ? undefined : (s.tedarikci ?? undefined);
          if (s.toplam) kalem.tutar = s.toplam.toFixed(2);
          if (s.tarih) kalem.tarih = s.tarih;
          if (s.kdvOrani !== null) {
            const yakin = KDV_ORANLARI.reduce((a, b) => (Math.abs(b * 100 - s.kdvOrani!) < Math.abs(a * 100 - s.kdvOrani!) ? b : a));
            kalem.kdvOran = yakin;
          }
          if (s.kdvTutari !== null) kalem.kdvTutari = s.kdvTutari.toFixed(2);
          if (s.fisNo) kalem.fisNo = s.fisNo;
          if (s.aciklama) kalem.aciklama = s.aciklama;
          if (!s.toplam) kalem.not = "Tutar okunamadı, lütfen elle girin.";
        } else {
          kalem.not = yanit.hata;
          if (yanit.yapilandirilmadi) setAiHazir(false);
        }
      } catch {
        kalem.not = "Dosya açılamadı. JPG, PNG, WEBP veya PDF yükleyin (iPhone HEIC fotoğraflarını JPG olarak kaydedin).";
      }
      setKuyruk((prev) => [...prev, kalem]);
    }
    setIsProcessing(false);
    setIlerleme("");
    store?.pushToast(
      basarili === files.length
        ? `${files.length} belge okundu — onaylamadan önce bilgileri kontrol edin.`
        : `${basarili}/${files.length} belge okundu; okunamayanların bilgilerini elle girin.`,
      basarili === files.length ? "success" : "info",
    );
  };

  const dosyalariIsle = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).slice(0, MAX_DOSYA);
    if (fileList.length > MAX_DOSYA) {
      store?.pushToast(`Tek seferde en fazla ${MAX_DOSYA} dosya yükleyebilirsiniz — ilk ${MAX_DOSYA} dosya alındı.`, "info");
    }
    if (!demo) {
      void gercekOku(files);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setIsProcessing(true);
    // Gerçek bir AI/OCR servisine istek yokken dahi kullanıcıya "işleniyor"
    // hissi vermek için kısa bir gecikme simüle edilir.
    window.setTimeout(() => {
      const yeniKalemler = files.map((f) => kuyrukKalemiUret(f, store?.demo ?? true));
      setKuyruk((prev) => [...prev, ...yeniKalemler]);
      setIsProcessing(false);
      store?.pushToast(
        `${files.length} dosya okundu — tutarları onaylamadan önce kontrol edin.`,
        "success",
      );
    }, 900);
    if (inputRef.current) inputRef.current.value = "";
  };

  const kalemGuncelle = (id: string, patch: Partial<KuyrukKalemi>) => {
    setKuyruk((prev) => prev.map((k) => (k.id === id ? { ...k, ...patch } : k)));
  };

  const kalemSil = (id: string) => setKuyruk((prev) => prev.filter((k) => k.id !== id));

  const kalemOnayla = (id: string) => {
    const kalem = kuyruk.find((k) => k.id === id);
    if (!kalem) return;
    const tutarSayi = Number(kalem.tutar) || 0;
    if (tutarSayi <= 0) {
      store?.pushToast("Onaylamadan önce geçerli bir tutar girin.", "destructive");
      return;
    }
    if (store?.genelAyarlar?.giderKategoriZorunlu && !kalem.kategori) {
      store.pushToast("Gider kategorisi seçimi zorunlu (Ayarlar > Genel).", "destructive");
      return;
    }
    store?.addExtraRow(
      GIDER_LISTESI_STORE_KEY,
      {
        __rowId: `gider-${Date.now()}`,
        Tarih: toTrDate(kalem.tarih),
        "Fiş No": kalem.fisNo || "—",
        Cari: kalem.tedarikci || "—",
        Açıklama: `${kalem.aciklama} (Toplu Gider Girişi)`,
        Ödeme: "Ödenecek",
        Tutar: `${tutarSayi.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺`,
        Bakiye: `${tutarSayi.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺`,
        "Ödeme Tarihi": toTrDate(kalem.tarih),
        Kategori: kalem.kategori || "—",
        "KDV Tutarı": kdvMetni(kalem, tutarSayi),
        __tarih: kalem.tarih,
      },
      SEED_GIDERLER,
    );
    setKuyruk((prev) => prev.filter((k) => k.id !== id));
    store?.pushToast(`"${kalem.dosyaAdi}" Gider Listesi'ne eklendi.`, "success");
  };

  const tumunuOnayla = () => {
    if (kuyruk.length === 0) return;
    const zorunlu = !!store?.genelAyarlar?.giderKategoriZorunlu;
    const gecerli = kuyruk.filter((k) => (Number(k.tutar) || 0) > 0 && (!zorunlu || !!k.kategori));
    const gecersizSayisi = kuyruk.length - gecerli.length;
    for (const kalem of gecerli) {
      const tutarSayi = Number(kalem.tutar) || 0;
      store?.addExtraRow(
        GIDER_LISTESI_STORE_KEY,
        {
          __rowId: `gider-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          Tarih: toTrDate(kalem.tarih),
          "Fiş No": kalem.fisNo || "—",
          Cari: kalem.tedarikci || "—",
          Açıklama: `${kalem.aciklama} (Toplu Gider Girişi)`,
          Ödeme: "Ödenecek",
          Tutar: `${tutarSayi.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺`,
          Bakiye: `${tutarSayi.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺`,
          "Ödeme Tarihi": toTrDate(kalem.tarih),
          Kategori: kalem.kategori || "—",
          "KDV Tutarı": kdvMetni(kalem, tutarSayi),
          __tarih: kalem.tarih,
        },
        SEED_GIDERLER,
      );
    }
    const eklenenler = new Set(gecerli.map((k) => k.id));
    setKuyruk((prev) => prev.filter((k) => !eklenenler.has(k.id)));
    store?.pushToast(
      gecersizSayisi > 0
        ? `${gecerli.length} gider eklendi, ${gecersizSayisi} kayıt geçersiz tutar${zorunlu ? " veya eksik kategori" : ""} nedeniyle kuyrukta bırakıldı.`
        : `${gecerli.length} gider Gider Listesi'ne eklendi.`,
      gecersizSayisi > 0 ? "info" : "success",
    );
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      {demo ? (
      <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>Demo/Simülasyon:</strong> Bu ortamda gerçek bir görüntü işleme/OCR/yapay zeka servisi
            çalışmıyor. Seçtiğiniz dosyaların adı ve boyutu temel alınarak örnek Tedarikçi, Tutar, Tarih ve KDV
            değerleri öneriliyor — Gider Listesi&apos;ne eklemeden önce bu değerleri mutlaka kontrol edip
            düzeltin.
          </span>
        </div>
      ) : aiHazir === false ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            Yapay zeka ile fiş okuma henüz etkin değil. Yüklediğiniz dosyalar onay listesine eklenir; tedarikçi,
            tutar ve tarihi elle girip onaylayabilirsiniz.
          </span>
        </div>
      ) : (
        <div className="flex items-start gap-2 rounded-lg bg-[#EFF6FF] px-3 py-2.5 text-xs text-primary">
          <Sparkles size={14} className="mt-0.5 shrink-0" />
          <span>
            Fiş ve faturalar yapay zeka ile okunur (tedarikçi, tarih, tutar, KDV, fiş no). Okunan bilgiler onayınızdan
            önce Gider Listesi&apos;ne eklenmez — kaydetmeden önce kontrol edin.
          </span>
        </div>
      )}

      <Card className="flex flex-col items-center gap-3 border-dashed py-8 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#EFF6FF] text-primary">
          <Sparkles size={20} />
        </span>
        <div>
          <h3 className="text-sm font-bold text-foreground">Fiş / Fatura Fotoğraflarını Yükleyin</h3>
          <p className="mt-1 text-xs text-muted-text">
            Tek seferde en fazla {MAX_DOSYA} görsel veya PDF seçebilirsiniz. Yapay zeka her dosyadan tutar,
            tarih ve tedarikçi bilgisini okumaya çalışır{demo ? " (demo verisiyle simüle edilir)" : ""}.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,.pdf"
          multiple
          className="hidden"
          onChange={(e) => dosyalariIsle(e.target.files)}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isProcessing}
          className={`${primaryButtonClass} disabled:cursor-not-allowed disabled:opacity-60`}
        >
          {isProcessing ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
          {isProcessing ? "AI ile Okunuyor..." : "Dosya Seç"}
        </button>
        {ilerleme ? <span className="text-xs text-muted-text">{ilerleme}</span> : null}
      </Card>

      {kuyruk.length > 0 ? (
        <Card className="flex flex-col gap-3 p-0">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
            <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">
              Onayınızı Bekleyen Giderler ({kuyruk.length})
            </h3>
            <button type="button" onClick={tumunuOnayla} className={primaryButtonClass}>
              <Check size={13} />
              Tümünü Onayla
            </button>
          </div>
          <div className="flex flex-col divide-y divide-border">
            {kuyruk.map((k) => (
              <div key={k.id} className="flex flex-col gap-2.5 px-5 py-4">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-text">
                  <FileImage size={14} />
                  {k.dosyaAdi}
                  {k.fisNo ? <span className="font-normal">· Fiş No: {k.fisNo}</span> : null}
                  {k.not ? <span className="font-medium text-amber-700">· {k.not}</span> : null}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                  <label className="flex flex-col gap-1 text-xs font-medium text-foreground sm:col-span-2">
                    Tedarikçi
                    <select
                      value={k.tedarikci}
                      onChange={(e) => kalemGuncelle(k.id, { tedarikci: e.target.value })}
                      className={inputClass}
                    >
                      <option value="">Tedarikçi seçin</option>
                      {k.tedarikci && !(store?.cariler ?? []).some((m) => m.name === k.tedarikci) ? (
                        <option value={k.tedarikci}>{k.tedarikci} (belgeden okundu)</option>
                      ) : null}
                      {(store?.cariler ?? []).map((m) => (
                        <option key={m.name} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-foreground">
                    Tutar (₺)
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={k.tutar}
                      onChange={(e) => kalemGuncelle(k.id, { tutar: e.target.value })}
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-foreground">
                    Tarih
                    <input
                      type="date"
                      value={k.tarih}
                      onChange={(e) => kalemGuncelle(k.id, { tarih: e.target.value })}
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-foreground">
                    KDV Oranı
                    <select
                      value={k.kdvOran}
                      onChange={(e) => kalemGuncelle(k.id, { kdvOran: Number(e.target.value) })}
                      className={inputClass}
                    >
                      {KDV_ORANLARI.map((o) => (
                        <option key={o} value={o}>
                          %{Math.round(o * 100)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-5">
                  <label className="flex flex-col gap-1 text-xs font-medium text-foreground sm:col-span-3">
                    Açıklama
                    <input
                      value={k.aciklama}
                      onChange={(e) => kalemGuncelle(k.id, { aciklama: e.target.value })}
                      className={inputClass}
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-xs font-medium text-foreground sm:col-span-2">
                    Gider Kategorisi
                    <KategoriSecici
                      tur="Gider"
                      value={k.kategori ?? ""}
                      onChange={(v) => kalemGuncelle(k.id, { kategori: v })}
                      className={inputClass}
                    />
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => kalemSil(k.id)} className={secondaryButtonClass}>
                    <Trash2 size={13} />
                    Sil
                  </button>
                  <button type="button" onClick={() => kalemOnayla(k.id)} className={primaryButtonClass}>
                    <Check size={13} />
                    Onayla
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="h-1" />
        </Card>
      ) : null}
    </div>
  );
}
