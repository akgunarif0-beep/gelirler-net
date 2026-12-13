"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, Pencil, Receipt } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { KategoriSecici } from "@/components/panel/KategoriSecici";
import { useMukellefStore } from "@/lib/mukellef-store";
import { KATEGORILER, seedRowsFor } from "../tanimlar/Filtreler";
import { PROJE_TANIMLARI_SEED, PROJE_TANIMLARI_STORE_KEY } from "../tanimlar/ProjeTanimlari";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";

export const GIDER_LISTESI_STORE_KEY = "giderler/gider-listesi";

export const SEED_GIDERLER = [
  { __rowId: "gider-seed-1", Tarih: "11.09.2026", "Fiş No": "—", Cari: "Yurtiçi Kargo Servisi Anonim Şirketi", Açıklama: "YKA2026005067388 numaralı e-fatura gider hareketi", Ödeme: "Ödenecek", Tutar: "380,23 ₺", Bakiye: "380,23 ₺", "Ödeme Tarihi": "14.09.2026", Kategori: "—" },
  { __rowId: "gider-seed-2", Tarih: "10.09.2026", "Fiş No": "—", Cari: "Yurtiçi Kargo Servisi Anonim Şirketi", Açıklama: "YKA2026005036603 numaralı e-fatura gider hareketi", Ödeme: "Ödenecek", Tutar: "390,44 ₺", Bakiye: "390,44 ₺", "Ödeme Tarihi": "14.09.2026", Kategori: "—" },
  { __rowId: "gider-seed-3", Tarih: "08.09.2026", "Fiş No": "—", Cari: "Yurtiçi Kargo Servisi Anonim Şirketi", Açıklama: "YKA2026004975726 numaralı e-fatura gider hareketi", Ödeme: "Ödendi", Tutar: "391,66 ₺", Bakiye: "0,00 ₺", "Ödeme Tarihi": "11.09.2026", Kategori: "—" },
  { __rowId: "gider-seed-4", Tarih: "03.09.2026", "Fiş No": "—", Cari: "Yurtiçi Kargo Servisi Anonim Şirketi", Açıklama: "YKA2026004886010 numaralı e-fatura gider hareketi", Ödeme: "Ödenecek", Tutar: "207,76 ₺", Bakiye: "207,76 ₺", "Ödeme Tarihi": "07.09.2026", Kategori: "—" },
  { __rowId: "gider-seed-5", Tarih: "26.08.2026", "Fiş No": "0451", Cari: "Elektrik Dağıtım A.Ş.", Açıklama: "Ofis elektrik faturası — Ağustos dönemi", Ödeme: "Ödendi", Tutar: "4.280,00 ₺", Bakiye: "0,00 ₺", "Ödeme Tarihi": "28.08.2026", Kategori: "Genel Etiketler" },
  { __rowId: "gider-seed-6", Tarih: "19.08.2026", "Fiş No": "1187", Cari: "Ofis Kırtasiye Ltd. Şti.", Açıklama: "Kırtasiye ve sarf malzeme alımı", Ödeme: "Ödendi", Tutar: "1.640,50 ₺", Bakiye: "0,00 ₺", "Ödeme Tarihi": "20.08.2026", Kategori: "—" },
];

const KDV_ORANLARI = [
  { label: "%0", oran: 0 },
  { label: "%1", oran: 0.01 },
  { label: "%10", oran: 0.1 },
  { label: "%20", oran: 0.2 },
];

const ODEME_DURUMU_OPTIONS = ["Ödenecek", "Ödendi"];

function nowLocalInput() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toTrDate(value: string) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("tr-TR");
}

export function giderDuzenleLinki(rowId: string) {
  return `/mukellef/gider/gider-ekle?duzenle=${encodeURIComponent(rowId)}`;
}

/** "1.234,56 ₺" → 1234.56 */
const tlCoz = (s?: string) => {
  const t = (s ?? "").replace(/[^\d.,]/g, "");
  if (!t) return 0;
  const n = t.includes(",") ? Number(t.replace(/\./g, "").replace(",", ".")) : Number(t);
  return Number.isFinite(n) ? n : 0;
};
/** "14.12.2026" → "2026-12-14T12:00" */
const trdenInput = (s?: string) => {
  const m = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(s ?? "");
  return m ? `${m[3]}-${m[2]}-${m[1]}T12:00` : "";
};
const bosDegil = (v?: string) => (v && v !== "—" ? v : "");

export function GiderEkle() {
  const duzenleId = useSearchParams().get("duzenle");
  return <GiderFormu key={duzenleId ?? "yeni"} duzenleId={duzenleId} />;
}

function GiderFormu({ duzenleId }: { duzenleId: string | null }) {
  const store = useMukellefStore();
  const router = useRouter();
  const [d] = useState(() =>
    duzenleId ? (store?.getExtraRows(GIDER_LISTESI_STORE_KEY, SEED_GIDERLER) ?? []).find((r) => r.__rowId === duzenleId) : undefined,
  );

  const etiketSeed = useMemo(() => seedRowsFor(KATEGORILER.find((k) => k.slug === "genel")!), []);
  const etiketRows = store?.getExtraRows("tanimlar/filtreler/genel", etiketSeed) ?? etiketSeed;
  const projeRows = store?.getExtraRows(PROJE_TANIMLARI_STORE_KEY, PROJE_TANIMLARI_SEED) ?? PROJE_TANIMLARI_SEED;

  const [tutar, setTutar] = useState(d ? String(tlCoz(d.Tutar) || "") : "");
  const [aciklama, setAciklama] = useState(bosDegil(d?.Açıklama));
  const [gideTarihi, setGiderTarihi] = useState(
    d ? d.__tarihSaat || (d.__tarih ? `${d.__tarih.slice(0, 10)}T12:00` : trdenInput(d.Tarih)) || nowLocalInput() : nowLocalInput(),
  );
  const [kdvOran, setKdvOran] = useState(d?.__kdvOran ?? String(KDV_ORANLARI[2].oran));
  const [kdvTutari, setKdvTutari] = useState(d && bosDegil(d["KDV Tutarı"]) ? String(tlCoz(d["KDV Tutarı"])) : "");
  const [odemeDurumu, setOdemeDurumu] = useState(d && ODEME_DURUMU_OPTIONS.includes(d.Ödeme) ? d.Ödeme : ODEME_DURUMU_OPTIONS[0]);
  const [raporlaraYansit, setRaporlaraYansit] = useState(d?.__raporlaraYansit === "Evet");
  const [odenecekTarih, setOdenecekTarih] = useState(trdenInput(d?.["Ödeme Tarihi"]) || nowLocalInput());

  const [kategori, setKategori] = useState(bosDegil(d?.Kategori));
  const [etiket, setEtiket] = useState(bosDegil(d?.Etiket));
  const [proje, setProje] = useState(d?.__proje ?? "");

  const [digerAcik, setDigerAcik] = useState(!!(d && (bosDegil(d["Fiş No"]) || bosDegil(d.Cari) || d.__isEmriNo)));
  const [fisNo, setFisNo] = useState(bosDegil(d?.["Fiş No"]));
  const [cari, setCari] = useState(bosDegil(d?.Cari));
  const [isEmriNo, setIsEmriNo] = useState(d?.__isEmriNo ?? "");

  const onKdvOranChange = (value: string) => {
    setKdvOran(value);
    const tutarSayi = Number(tutar);
    const oran = Number(value);
    if (!Number.isNaN(tutarSayi) && tutarSayi > 0) {
      // Tutar KDV dahil kabul edilir; KDV tutarı tersinden hesaplanır.
      const hesaplanan = (tutarSayi * oran) / (1 + oran);
      setKdvTutari(hesaplanan.toFixed(2));
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const tutarSayi = Number(tutar);
    if (!tutarSayi || tutarSayi <= 0) {
      store?.pushToast("Lütfen geçerli bir tutar girin.", "destructive");
      return;
    }
    if (store?.genelAyarlar?.giderKategoriZorunlu && !kategori) {
      store.pushToast("Gider kategorisi seçimi zorunlu (Ayarlar > Genel).", "destructive");
      return;
    }
    const odemeBadge = odemeDurumu;
    const bakiye = odemeDurumu === "Ödendi" ? "0,00 ₺" : `${tutarSayi.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺`;
    const kayit: Record<string, string> = {
        Tarih: toTrDate(gideTarihi),
        "Fiş No": fisNo.trim() || "—",
        Cari: cari || "—",
        Açıklama: aciklama.trim() || "—",
        Ödeme: odemeBadge,
        Tutar: `${tutarSayi.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺`,
        Bakiye: bakiye,
        "Ödeme Tarihi": odemeDurumu === "Ödenecek" ? toTrDate(odenecekTarih) : "—",
        Kategori: kategori || "—",
        Etiket: etiket || "—",
        __proje: proje,
        "KDV Tutarı": Number(kdvTutari) > 0 ? `${Number(kdvTutari).toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ₺` : "—",
        __tarih: String(gideTarihi).slice(0, 10),
        __tarihSaat: gideTarihi,
        __kdvOran: kdvOran,
        __isEmriNo: isEmriNo.trim(),
        __raporlaraYansit: raporlaraYansit ? "Evet" : "Hayır",
    };
    if (d) {
      store?.updateExtraRow(GIDER_LISTESI_STORE_KEY, d.__rowId!, kayit, SEED_GIDERLER);
      store?.pushToast("Gider kaydı güncellendi.", "success");
      router.push("/mukellef/gider/gider-listesi");
      return;
    }
    store?.addExtraRow(GIDER_LISTESI_STORE_KEY, { __rowId: `gider-${Date.now()}`, ...kayit }, SEED_GIDERLER);
    store?.pushToast("Gider kaydı oluşturuldu.", "success");
    setTutar("");
    setAciklama("");
    setKdvTutari("");
    setFisNo("");
    setCari("");
    setIsEmriNo("");
    setKategori("");
    setEtiket("");
    setProje("");
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-4">
      {duzenleId ? (
        <div
          className={
            d
              ? "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm"
              : "rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900"
          }
        >
          {d ? (
            <>
              <span className="flex items-center gap-2 font-semibold text-foreground">
                <Pencil size={14} className="text-primary" />
                Gider düzenleniyor: {bosDegil(d.Cari) || bosDegil(d.Açıklama) || d.Tarih}
              </span>
              <Link href="/mukellef/gider/gider-ekle" className="text-xs font-semibold text-primary hover:underline">
                Yeni gider ekle
              </Link>
            </>
          ) : (
            "Düzenlenecek gider bulunamadı; kaydederseniz yeni gider olarak eklenir."
          )}
        </div>
      ) : null}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-bold text-foreground">Ödeme ve Tutar Bilgileri</h3>
          <p className="text-xs text-muted-text">Giderinize ait tutar ve ödeme tarihi gibi bilgileri girebilirsiniz</p>
        </div>
        <Card className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Tutar (KDV Dahil)</span>
            <div className="flex">
              <input
                type="number"
                min={0}
                step={0.01}
                value={tutar}
                onChange={(e) => setTutar(e.target.value)}
                className="flex-1 rounded-l-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <span className="flex items-center justify-center rounded-r-lg bg-primary px-3 text-sm font-semibold text-white">₺</span>
            </div>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Gider Açıklaması</span>
            <input value={aciklama} onChange={(e) => setAciklama(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Fiş / Gider Tarihi</span>
            <input type="datetime-local" value={gideTarihi} onChange={(e) => setGiderTarihi(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">KDV Tutarı</span>
            <div className="flex gap-2">
              <select value={kdvOran} onChange={(e) => onKdvOranChange(e.target.value)} className={`${inputClass} w-28 shrink-0`}>
                {KDV_ORANLARI.map((o) => (
                  <option key={o.label} value={o.oran}>
                    {o.label}
                  </option>
                ))}
              </select>
              <div className="flex flex-1">
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={kdvTutari}
                  onChange={(e) => setKdvTutari(e.target.value)}
                  className="flex-1 rounded-l-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <span className="flex items-center justify-center rounded-r-lg bg-muted-bg px-3 text-xs font-semibold text-muted-text">₺</span>
              </div>
            </div>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Ödeme Durumu</span>
            <select value={odemeDurumu} onChange={(e) => setOdemeDurumu(e.target.value)} className={inputClass}>
              {ODEME_DURUMU_OPTIONS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <div className="flex items-center justify-between gap-3 rounded-lg bg-muted-bg px-3 py-2.5">
            <span className={`text-xs font-medium ${odemeDurumu === "Ödendi" ? "text-foreground" : "text-muted-text"}`}>
              Raporlara Yansıtma
            </span>
            <Toggle
              checked={odemeDurumu === "Ödendi" ? raporlaraYansit : false}
              onChange={() => odemeDurumu === "Ödendi" && setRaporlaraYansit((v) => !v)}
              label="Raporlara yansıt"
            />
          </div>
          {odemeDurumu === "Ödenecek" ? (
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Ödeneceği Tarih</span>
              <input type="datetime-local" value={odenecekTarih} onChange={(e) => setOdenecekTarih(e.target.value)} className={inputClass} />
            </label>
          ) : null}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-bold text-foreground">Kategori, Etiket ve Proje</h3>
          <p className="text-xs text-muted-text">
            Gider kaydınıza proje, kategori ve etiketler ekleyerek giderlerinizi guruplayabilir, detaylı raporlar alabilirsiniz.
          </p>
        </div>
        <Card className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <span />
            <button
              type="button"
              onClick={() => setDigerAcik((v) => !v)}
              className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Diğer Bilgiler
              <ChevronRight size={13} className={digerAcik ? "rotate-90 transition-transform" : "transition-transform"} />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Kategori</span>
              <KategoriSecici
                tur="Gider"
                value={kategori}
                onChange={setKategori}
                className={inputClass}
                bosEtiket={store?.genelAyarlar?.giderKategoriZorunlu ? "Kategori seçin *" : "Kayıt Seçilmedi"}
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Etiket</span>
              <select value={etiket} onChange={(e) => setEtiket(e.target.value)} className={inputClass}>
                <option value="">Kayıt Seçilmedi</option>
                {etiketRows.map((r) => (
                  <option key={r.__rowId} value={r.Başlık}>
                    {r.Başlık}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Proje Seçimi</span>
              <select value={proje} onChange={(e) => setProje(e.target.value)} className={inputClass}>
                <option value="">Kayıt Seçilmedi</option>
                {projeRows.map((r) => (
                  <option key={r.__rowId} value={r.Başlık}>
                    {r.Başlık}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {digerAcik ? (
            <div className="grid grid-cols-1 gap-3 border-t border-border pt-3.5 sm:grid-cols-3">
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Fiş No</span>
                <input value={fisNo} onChange={(e) => setFisNo(e.target.value)} className={inputClass} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Cari</span>
                <select value={cari} onChange={(e) => setCari(e.target.value)} className={inputClass}>
                  <option value="">Kayıt Seçilmedi</option>
                  {(store?.cariler ?? []).map((m) => (
                    <option key={m.name} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">İş Emri / Proje No</span>
                <input value={isEmriNo} onChange={(e) => setIsEmriNo(e.target.value)} className={inputClass} />
              </label>
            </div>
          ) : null}
        </Card>
      </div>

      <div className="flex justify-end gap-2">
        {d ? (
          <button type="button" onClick={() => router.back()} className={secondaryButtonClass}>
            Vazgeç
          </button>
        ) : null}
        <button type="submit" className={primaryButtonClass}>
          <Receipt size={13} />
          {d ? "Değişiklikleri Kaydet" : "Kaydet"}
        </button>
      </div>
    </form>
  );
}
