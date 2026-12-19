"use client";

import { useMemo, useState } from "react";
import { Info, Scale3D } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";

export const TEDARIK_GIDERI_LISTESI_STORE_KEY = "giderler/tedarik-gideri-listesi";

const TUR_OPTIONS = ["Nakliye", "Gümrük", "Sigorta", "Diğer"];
const DAGITIM_OPTIONS = ["Tutara göre", "Miktara göre"];

function parseTl(value: string | undefined) {
  if (!value) return 0;
  const cleaned = value.replace(/[₺\s]/g, "").replace(/\./g, "").replace(",", ".");
  const n = Number(cleaned);
  return Number.isNaN(n) ? 0 : n;
}

function formatTl(n: number) {
  return `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;
}

export function TedarikGideriEkle() {
  const store = useMukellefStore();
  const faturalar = useMemo(() => {
    const allRows = store?.getDocumentRows("giderler/alis-faturalari") ?? [];
    return allRows.filter((r) => r.durum !== "İptal Edildi");
  }, [store]);

  const [alisFaturasi, setAlisFaturasi] = useState("");
  const [tanim, setTanim] = useState("");
  const [tur, setTur] = useState(TUR_OPTIONS[0]);
  const [tutar, setTutar] = useState("");
  const [dagitimAnahtari, setDagitimAnahtari] = useState(DAGITIM_OPTIONS[0]);
  const [tarih, setTarih] = useState("2026-09-23");
  const [aciklama, setAciklama] = useState("");

  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [distribution, setDistribution] = useState<Record<string, string>>({});

  const toggleChecked = (faturaNo: string) => {
    setChecked((prev) => ({ ...prev, [faturaNo]: !prev[faturaNo] }));
  };

  const dagitilanToplam = useMemo(
    () => Object.values(distribution).reduce((sum, v) => sum + (Number(v) || 0), 0),
    [distribution],
  );

  const orantiliDagit = () => {
    const tutarSayi = Number(tutar);
    if (!tutarSayi || tutarSayi <= 0) {
      store?.pushToast("Önce dağıtılacak tutarı girin.", "destructive");
      return;
    }
    const checkedRows = faturalar.filter((f) => checked[f.faturaNo]);
    if (checkedRows.length === 0) {
      store?.pushToast("Dağıtım için en az bir fatura işaretleyin.", "destructive");
      return;
    }
    const agirlikToplam = checkedRows.reduce((sum, f) => sum + parseTl(f.tutar), 0);
    const next: Record<string, string> = { ...distribution };
    let dagitilan = 0;
    checkedRows.forEach((f, i) => {
      const isLast = i === checkedRows.length - 1;
      const pay = isLast
        ? tutarSayi - dagitilan
        : agirlikToplam > 0
          ? Math.round((tutarSayi * (parseTl(f.tutar) / agirlikToplam)) * 100) / 100
          : Math.round((tutarSayi / checkedRows.length) * 100) / 100;
      dagitilan += pay;
      next[f.faturaNo] = pay.toFixed(2);
    });
    setDistribution(next);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const tutarSayi = Number(tutar);
    if (!alisFaturasi) {
      store?.pushToast("Lütfen bir alış faturası seçin.", "destructive");
      return;
    }
    if (!tanim.trim() || !tutarSayi || tutarSayi <= 0) {
      store?.pushToast("Lütfen tanım ve geçerli bir tutar girin.", "destructive");
      return;
    }
    const checkedRows = faturalar.filter((f) => checked[f.faturaNo] && Number(distribution[f.faturaNo]) > 0);
    const secilenFatura = faturalar.find((f) => f.faturaNo === alisFaturasi);
    const dagitimOzeti =
      checkedRows.length > 0
        ? checkedRows.map((f) => `${f.faturaNo}: ${formatTl(Number(distribution[f.faturaNo]))}`).join(", ")
        : `${alisFaturasi}: ${formatTl(tutarSayi)}`;

    store?.addExtraRow(
      TEDARIK_GIDERI_LISTESI_STORE_KEY,
      {
        __rowId: `tedarik-gideri-${Date.now()}`,
        Tarih: new Date(tarih).toLocaleDateString("tr-TR"),
        Tanım: tanim.trim(),
        Tür: tur,
        "Alış Faturası": secilenFatura ? `${secilenFatura.faturaNo} — ${secilenFatura.musteri}` : alisFaturasi,
        Tutar: formatTl(tutarSayi),
        Dağıtım: dagitimOzeti,
      },
      [],
    );
    store?.pushToast("Tedarik gideri kaydedildi.", "success");
    setAlisFaturasi("");
    setTanim("");
    setTutar("");
    setAciklama("");
    setChecked({});
    setDistribution({});
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-bold text-foreground">Gider Bilgileri</h3>
          <p className="text-xs text-muted-text">
            Mal depoya getirme giderleri (nakliye, gümrük, sigorta) stok maliyetine eklenir — VUK 262 maliyet bedeli.{" "}
            <b className="text-foreground">Satış/sevkiyat gideri buraya girilmez</b>, o maliyete değil dönem giderine yazılır (TMS 2 md.16).
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">
              Alış Faturası <span className="text-destructive-text">*</span>
            </span>
            <select value={alisFaturasi} onChange={(e) => setAlisFaturasi(e.target.value)} required className={inputClass}>
              <option value="">Fatura seçiniz...</option>
              {faturalar.map((f) => (
                <option key={f.faturaNo} value={f.faturaNo}>
                  {f.tarih} — {f.musteri} ({f.faturaNo})
                </option>
              ))}
            </select>
            <span className="text-[11px] text-muted-text">Yalnızca iptal edilmemiş alış faturaları listelenir.</span>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">
              Tanım <span className="text-destructive-text">*</span>
            </span>
            <input value={tanim} onChange={(e) => setTanim(e.target.value)} required className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Tür</span>
            <select value={tur} onChange={(e) => setTur(e.target.value)} className={inputClass}>
              {TUR_OPTIONS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">
              Tutar (₺) <span className="text-destructive-text">*</span>
            </span>
            <input type="number" min={0} step={0.01} value={tutar} onChange={(e) => setTutar(e.target.value)} required className={inputClass} />
            <span className="text-[11px] text-muted-text">KDV hariç, yerel para birimiyle</span>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Dağıtım Anahtarı</span>
            <select value={dagitimAnahtari} onChange={(e) => setDagitimAnahtari(e.target.value)} className={inputClass}>
              {DAGITIM_OPTIONS.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <span className="text-[11px] text-muted-text">Fatura içinde satırlara nasıl bölünsün</span>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Tarih</span>
            <input type="date" value={tarih} onChange={(e) => setTarih(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-foreground">Açıklama</span>
            <input value={aciklama} onChange={(e) => setAciklama(e.target.value)} className={inputClass} />
          </label>
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-0">
        <div className="flex flex-wrap items-start justify-between gap-2 px-5 pt-4">
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-bold text-foreground">Hedef Faturalar</h3>
            <p className="max-w-2xl text-xs text-muted-text">
              Tek bir nakliye faturası birden çok mal faturasını kapsayabilir (tek konteyner, üç fatura). İşaretlediğiniz faturalara
              tutarı bölebilirsiniz; tutarların toplamı gider tutarına eşit olmalı. Hiçbirini işaretlemezsen gider tamamen yukarıda
              seçtiğin faturaya yazılır.
            </p>
          </div>
          <button type="button" onClick={orantiliDagit} className={secondaryButtonClass}>
            <Scale3D size={13} />
            İşaretlilere orantılı dağıt
          </button>
        </div>
        <div className="flex items-center justify-end gap-1.5 px-5 text-xs font-semibold text-muted-text">
          <Info size={12} />
          Dağıtılan: {formatTl(dagitilanToplam)} / {formatTl(Number(tutar) || 0)}
        </div>
        <YatayKaydirma>
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="w-8 px-5 py-2.5" />
                <th className="px-2 py-2.5">Fatura</th>
                <th className="px-2 py-2.5">Cari</th>
                <th className="px-2 py-2.5 text-right">Fatura Tutarı</th>
                <th className="px-2 py-2.5 text-right">Bu Faturaya</th>
              </tr>
            </thead>
            <tbody>
              {faturalar.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-muted-text">
                    Hedef gösterilecek alış faturası bulunamadı.
                  </td>
                </tr>
              ) : (
                faturalar.map((f) => (
                  <tr key={f.faturaNo} className="border-t border-border">
                    <td className="px-5 py-2.5">
                      <input
                        type="checkbox"
                        checked={!!checked[f.faturaNo]}
                        onChange={() => toggleChecked(f.faturaNo)}
                        className="h-4 w-4 rounded border-border accent-[#22368F]"
                      />
                    </td>
                    <td className="px-2 py-2.5">
                      <div className="flex flex-col">
                        <span className="text-xs text-muted-text">{f.tarih}</span>
                        <span className="font-medium text-foreground">{f.faturaNo}</span>
                      </div>
                    </td>
                    <td className="max-w-[240px] truncate px-2 py-2.5 text-foreground">{f.musteri}</td>
                    <td className="px-2 py-2.5 text-right text-foreground">{f.tutar}</td>
                    <td className="px-2 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        step={0.01}
                        value={distribution[f.faturaNo] ?? ""}
                        onChange={(e) => setDistribution((prev) => ({ ...prev, [f.faturaNo]: e.target.value }))}
                        className="w-28 rounded-lg border border-border bg-background px-2 py-1.5 text-right text-sm outline-none focus:border-primary"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </YatayKaydirma>
        <div className="h-1" />
      </Card>

      <div className="flex justify-end gap-2">
        <button type="button" className={secondaryButtonClass}>
          Vazgeç
        </button>
        <button type="submit" className={primaryButtonClass}>
          Kaydet
        </button>
      </div>
    </form>
  );
}
