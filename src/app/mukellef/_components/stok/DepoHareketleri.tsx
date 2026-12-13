"use client";

/**
 * Robom.com ve LucaNetOne incelemelerinde her ikisinde de görülen, ama
 * gelirler-net'te eksik olan "manuel stok hareketi (depo girişi/çıkışı)"
 * özelliği. Eskiden yalnızca Raporlar > Stok Hareket Raporu'nda rastgele
 * üretilmiş (gerçek bir kayıt oluşturmayan) örnek satırlar vardı — bu sayfa
 * gerçekten Stok Kartı Listesi'ndeki miktarları güncelleyen, kalıcı bir
 * hareket kaydı tutar.
 *
 * Hareket Türü:
 *  - Giriş: seçilen üründeki Stok Miktarı artırılır (satın alma, iade vb.).
 *  - Çıkış: Stok Miktarı azaltılır; mevcut miktarın altına düşülemez.
 *  - Transfer: ürünün Depo alanı hedef depoya güncellenir (miktar değişmez).
 *    Not: bu demo veri modelinde her stok kartının tek bir Depo alanı
 *    vardır (depo bazlı ayrı stok satırları tutulmaz), bu yüzden transfer
 *    basitçe o alanı günceller.
 *  - Sayım Düzeltmesi: Stok Miktarı, girilen değere doğrudan eşitlenir
 *    (fiziksel sayım sonrası fark düzeltmesi).
 */

import { useMemo, useState } from "react";
import { ArrowDownCircle, ArrowUpCircle, ClipboardList, RefreshCcw, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { inputClass, primaryButtonClass } from "../tanimlar/shared";
import { STOK_LISTESI_STORE_KEY, buildSeedStokRows } from "./StokKartiEkle";
import { DEPOLAR_STOK_STORE_KEY, buildSeedDepolarRows } from "./Depolar";

export const STOK_HAREKETLERI_STORE_KEY = "stok/stok-hareketleri";

const HAREKET_TURLERI = ["Giriş", "Çıkış", "Transfer", "Sayım Düzeltmesi"] as const;
type HareketTuru = (typeof HAREKET_TURLERI)[number];

const HAREKET_TONE: Record<HareketTuru, string> = {
  Giriş: "text-success",
  Çıkış: "text-destructive-text",
  Transfer: "text-primary",
  "Sayım Düzeltmesi": "text-warning-text",
};

const HAREKET_ICON: Record<HareketTuru, typeof ArrowUpCircle> = {
  Giriş: ArrowUpCircle,
  Çıkış: ArrowDownCircle,
  Transfer: RefreshCcw,
  "Sayım Düzeltmesi": ClipboardList,
};

function bugunTr() {
  return new Date().toLocaleDateString("tr-TR");
}

export function DepoHareketleri() {
  const store = useMukellefStore();

  const stokSeed = useMemo(() => buildSeedStokRows(), []);
  const depoSeed = useMemo(() => buildSeedDepolarRows(), []);
  const stokRows = store?.getExtraRows(STOK_LISTESI_STORE_KEY, stokSeed) ?? stokSeed;
  const depoRows = store?.getExtraRows(DEPOLAR_STOK_STORE_KEY, depoSeed) ?? depoSeed;
  const hareketRows = store?.getExtraRows(STOK_HAREKETLERI_STORE_KEY, []) ?? [];

  const [hareketTuru, setHareketTuru] = useState<HareketTuru>("Giriş");
  const [stokKodu, setStokKodu] = useState("");
  const [hedefDepo, setHedefDepo] = useState("");
  const [miktar, setMiktar] = useState("");
  const [belgeNo, setBelgeNo] = useState("");
  const [aciklama, setAciklama] = useState("");

  const seciliStok = stokRows.find((s) => s["Stok Kodu"] === stokKodu);

  const resetForm = () => {
    setStokKodu("");
    setHedefDepo("");
    setMiktar("");
    setBelgeNo("");
    setAciklama("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!seciliStok) {
      store?.pushToast("Lütfen bir stok kartı seçin.", "destructive");
      return;
    }
    const miktarSayi = Number(miktar);
    if (!miktarSayi || miktarSayi <= 0) {
      store?.pushToast("Lütfen geçerli bir miktar girin.", "destructive");
      return;
    }
    if (hareketTuru === "Transfer" && !hedefDepo) {
      store?.pushToast("Lütfen transfer için hedef depo seçin.", "destructive");
      return;
    }

    const mevcutMiktar = Number(seciliStok["Stok Miktarı"]) || 0;

    if (hareketTuru === "Giriş") {
      store?.updateExtraRow(
        STOK_LISTESI_STORE_KEY,
        seciliStok.__rowId!,
        { "Stok Miktarı": String(mevcutMiktar + miktarSayi) },
        stokSeed,
      );
    } else if (hareketTuru === "Çıkış") {
      if (miktarSayi > mevcutMiktar) {
        store?.pushToast(
          `Yetersiz stok: "${seciliStok["Stok Adı"]}" için elde ${mevcutMiktar} adet var.`,
          "destructive",
        );
        return;
      }
      store?.updateExtraRow(
        STOK_LISTESI_STORE_KEY,
        seciliStok.__rowId!,
        { "Stok Miktarı": String(mevcutMiktar - miktarSayi) },
        stokSeed,
      );
    } else if (hareketTuru === "Transfer") {
      store?.updateExtraRow(STOK_LISTESI_STORE_KEY, seciliStok.__rowId!, { Depo: hedefDepo }, stokSeed);
    } else if (hareketTuru === "Sayım Düzeltmesi") {
      store?.updateExtraRow(
        STOK_LISTESI_STORE_KEY,
        seciliStok.__rowId!,
        { "Stok Miktarı": String(miktarSayi) },
        stokSeed,
      );
    }

    store?.addExtraRow(
      STOK_HAREKETLERI_STORE_KEY,
      {
        __rowId: `stok-hareket-${Date.now()}`,
        Tarih: bugunTr(),
        "Hareket Türü": hareketTuru,
        Depo: hareketTuru === "Transfer" ? `${seciliStok.Depo} → ${hedefDepo}` : seciliStok.Depo ?? "—",
        "Ürün Adı": seciliStok["Stok Adı"] ?? "—",
        Miktar:
          hareketTuru === "Transfer"
            ? "—"
            : hareketTuru === "Sayım Düzeltmesi"
              ? `${mevcutMiktar} → ${miktarSayi}`
              : String(miktarSayi),
        "Belge No": belgeNo.trim() || "—",
        Açıklama: aciklama.trim() || "—",
      },
      [],
    );

    store?.pushToast(
      hareketTuru === "Transfer"
        ? `"${seciliStok["Stok Adı"]}" ${seciliStok.Depo} deposundan ${hedefDepo} deposuna transfer edildi.`
        : `"${seciliStok["Stok Adı"]}" için ${hareketTuru.toLowerCase()} hareketi kaydedildi.`,
      "success",
    );
    resetForm();
  };

  return (
    <div className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-3.5">
        <div>
          <h3 className="text-sm font-bold text-foreground">Yeni Depo Hareketi</h3>
          <p className="text-xs text-muted-text">
            Stok girişi, çıkışı, depolar arası transfer veya fiziksel sayım düzeltmesi kaydedin — Stok Kartı
            Listesi&apos;ndeki miktar anında güncellenir.
          </p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-3.5">
          <div className="flex flex-wrap gap-1.5">
            {HAREKET_TURLERI.map((h) => {
              const Icon = HAREKET_ICON[h];
              return (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHareketTuru(h)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    hareketTuru === h ? "bg-primary text-white" : "bg-muted-bg text-muted-text hover:text-foreground"
                  }`}
                >
                  <Icon size={13} />
                  {h}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
              <span className="font-medium text-foreground">Ürün / Stok Kartı</span>
              <select value={stokKodu} onChange={(e) => setStokKodu(e.target.value)} className={inputClass}>
                <option value="">Stok kartı seçin</option>
                {stokRows.filter((s) => s["Stok Takibi"] !== "Hayır").map((s) => (
                  <option key={s.__rowId} value={s["Stok Kodu"]}>
                    {s["Stok Adı"]} — {s["Stok Kodu"]} (Elde: {s["Stok Miktarı"]} {s.Birim}, {s.Depo})
                  </option>
                ))}
              </select>
            </label>

            {hareketTuru === "Transfer" ? (
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Hedef Depo</span>
                <select value={hedefDepo} onChange={(e) => setHedefDepo(e.target.value)} className={inputClass}>
                  <option value="">Depo seçin</option>
                  {depoRows
                    .filter((d) => d["Depo Adı"] !== seciliStok?.Depo)
                    .map((d) => (
                      <option key={d.__rowId} value={d["Depo Adı"]}>
                        {d["Depo Adı"]}
                      </option>
                    ))}
                </select>
              </label>
            ) : (
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">
                  {hareketTuru === "Sayım Düzeltmesi" ? "Yeni Miktar (Sayım Sonucu)" : "Miktar"}
                </span>
                <input
                  type="number"
                  min={0}
                  value={miktar}
                  onChange={(e) => setMiktar(e.target.value)}
                  className={inputClass}
                />
              </label>
            )}

            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Belge No</span>
              <input value={belgeNo} onChange={(e) => setBelgeNo(e.target.value)} className={inputClass} />
            </label>
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Açıklama</span>
              <input value={aciklama} onChange={(e) => setAciklama(e.target.value)} className={inputClass} />
            </label>
          </div>

          <div className="flex justify-end">
            <button type="submit" className={primaryButtonClass}>
              Hareketi Kaydet
            </button>
          </div>
        </form>
      </Card>

      <Card className="flex flex-col gap-3 p-0">
        <div className="px-5 pt-4">
          <h3 className="text-sm font-bold uppercase tracking-wide text-muted-text">Hareket Geçmişi</h3>
        </div>
        <div className="flex flex-col divide-y divide-border">
          {hareketRows.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted-text">Henüz kaydedilmiş bir depo hareketi yok.</p>
          ) : (
            [...hareketRows].reverse().map((r) => {
              const Icon = HAREKET_ICON[(r["Hareket Türü"] as HareketTuru) ?? "Giriş"] ?? ArrowUpCircle;
              const tone = HAREKET_TONE[(r["Hareket Türü"] as HareketTuru) ?? "Giriş"] ?? "text-foreground";
              return (
                <div key={r.__rowId} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <Icon size={15} className={tone} />
                    <div className="flex flex-col">
                      <span className="text-sm font-medium text-foreground">{r["Ürün Adı"]}</span>
                      <span className="text-[11px] text-muted-text">
                        {r.Tarih} · {r.Depo} · Belge No: {r["Belge No"]}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-sm font-semibold ${tone}`}>
                      {r["Hareket Türü"]} {r.Miktar !== "—" ? `(${r.Miktar})` : ""}
                    </span>
                    <button
                      type="button"
                      onClick={() => store?.deleteExtraRow(STOK_HAREKETLERI_STORE_KEY, r.__rowId!, [])}
                      aria-label="Sil"
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
        <div className="h-1" />
      </Card>
    </div>
  );
}
