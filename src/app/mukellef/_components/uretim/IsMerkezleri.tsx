"use client";

import { useState } from "react";
import { Calculator, Factory, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";
import { IS_MERKEZLERI_KEY, merkezOku, merkezYaz, sayiBicim, tl, yeniId, type IsMerkezi } from "@/lib/uretim";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import { Alan, BOS_SATIR, BosDurum, SayiGirdi, useUretimVerisi } from "./ortak";

const bosMerkez = (): IsMerkezi => ({
  ad: "",
  tur: "Karma",
  iscilikSaat: 0,
  makineSaat: 0,
  aylikKapasite: 0,
  aciklama: "",
  aktif: true,
});

export function IsMerkezleri() {
  const { store, merkezSatirlari, receteSatirlari } = useUretimVerisi();
  const [duzenlenen, setDuzenlenen] = useState<IsMerkezi | null>(null);
  const [silinecek, setSilinecek] = useState<IsMerkezi | null>(null);
  const merkezler = merkezSatirlari.map(merkezOku);

  const kullanimSayisi = (id?: string) =>
    receteSatirlari.filter((r) => (r.__veri ?? "").includes(`"isMerkeziId":"${id}"`)).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex max-w-2xl flex-col gap-1">
          <span className="text-sm font-semibold text-foreground">İş merkezleri neden önemli?</span>
          <span className="text-xs leading-relaxed text-muted-text">
            Reçetedeki her operasyon (kesim, montaj, boya, paketleme…) bir iş merkezinde yapılır. Buradaki saatlik işçilik ve makine
            maliyetleri, operasyon süreleriyle çarpılarak ürünün <b>direkt işçilik (720)</b> ve <b>makine</b> maliyetini oluşturur.
            Saat ücretlerini bilmiyorsanız hesaplayıcıyı kullanın.
          </span>
        </div>
        <button type="button" className={primaryButtonClass} onClick={() => setDuzenlenen(bosMerkez())}>
          <Plus size={14} /> Yeni İş Merkezi
        </button>
      </div>

      {merkezler.length === 0 ? (
        <BosDurum
          baslik="Henüz iş merkezi yok"
          aciklama="Örn. “CNC Kesim” (makine 450 ₺/saat), “Montaj Hattı” (işçilik 210 ₺/kişi-saat), “Paketleme”. İşçilik maliyeti hesaplanmayacaksa reçetede operasyon eklemeden de maliyet çıkarabilirsiniz."
        >
          <button type="button" className={primaryButtonClass} onClick={() => setDuzenlenen(bosMerkez())}>
            <Plus size={14} /> İlk iş merkezini ekle
          </button>
        </BosDurum>
      ) : (
        <YatayKaydirma className="rounded-xl border border-border bg-card">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="whitespace-nowrap px-4 py-2.5">İş Merkezi</th>
                <th className="whitespace-nowrap px-4 py-2.5">Tür</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">İşçilik ₺/kişi-saat</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Makine ₺/saat</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Aylık Kapasite</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Reçete</th>
                <th className="whitespace-nowrap px-4 py-2.5">Durum</th>
                <th className="sabit-sag whitespace-nowrap bg-muted-bg px-4 py-2.5 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {merkezler.map((m) => (
                <tr key={m.rowId} className="group border-t border-border hover:bg-muted-bg/60">
                  <td className="whitespace-nowrap px-4 py-2.5 font-medium text-foreground">
                    <div className="flex items-center gap-2">
                      <Factory size={14} className="text-muted-text" />
                      <span className="max-w-[240px] truncate" title={m.ad}>{m.ad}</span>
                    </div>
                    {m.aciklama ? <div className="max-w-[260px] truncate pl-6 text-[11px] text-muted-text">{m.aciklama}</div> : null}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-foreground/80">{m.tur}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{m.iscilikSaat ? tl(m.iscilikSaat) : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{m.makineSaat ? tl(m.makineSaat) : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{m.aylikKapasite ? `${sayiBicim(m.aylikKapasite, 1)} saat` : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{kullanimSayisi(m.rowId)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <Badge tone={m.aktif ? "success" : "muted"}>{m.aktif ? "Aktif" : "Pasif"}</Badge>
                  </td>
                  <td className="sabit-sag whitespace-nowrap bg-card px-4 py-2.5 text-right group-hover:bg-[#f7f9fe]">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        aria-label="Düzenle"
                        onClick={() => setDuzenlenen(m)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg hover:text-primary"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label="Sil"
                        onClick={() => setSilinecek(m)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </YatayKaydirma>
      )}

      {duzenlenen ? (
        <MerkezModal
          baslangic={duzenlenen}
          onClose={() => setDuzenlenen(null)}
          onKaydet={(m) => {
            if (!m.ad.trim()) {
              store?.pushToast("İş merkezi adı zorunlu.", "destructive");
              return;
            }
            const ayni = merkezler.find((x) => x.rowId !== m.rowId && x.ad.trim().toLocaleLowerCase("tr-TR") === m.ad.trim().toLocaleLowerCase("tr-TR"));
            if (ayni) {
              store?.pushToast("Bu isimde bir iş merkezi zaten var.", "destructive");
              return;
            }
            if (m.rowId) {
              store?.updateExtraRow(IS_MERKEZLERI_KEY, m.rowId, merkezYaz(m), BOS_SATIR);
              store?.pushToast("İş merkezi güncellendi. Bağlı reçetelerin maliyeti yeniden hesaplandı.", "success");
            } else {
              store?.addExtraRow(IS_MERKEZLERI_KEY, { __rowId: yeniId("ism"), ...merkezYaz(m) }, BOS_SATIR);
              store?.pushToast("İş merkezi eklendi.", "success");
            }
            setDuzenlenen(null);
          }}
        />
      ) : null}

      {silinecek ? (
        <Modal title="İş merkezini sil" onClose={() => setSilinecek(null)}>
          <p className="text-sm text-foreground/80">
            <b>{silinecek.ad}</b> silinsin mi?
            {kullanimSayisi(silinecek.rowId) > 0
              ? ` ${kullanimSayisi(silinecek.rowId)} reçetede kullanılıyor; bu reçetelerdeki operasyonların işçilik/makine maliyeti sıfırlanır. Silmek yerine “Pasif” yapmanızı öneririz.`
              : ""}
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryButtonClass} onClick={() => setSilinecek(null)}>Vazgeç</button>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg bg-destructive px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
              onClick={() => {
                store?.deleteExtraRow(IS_MERKEZLERI_KEY, silinecek.rowId!, BOS_SATIR);
                setSilinecek(null);
              }}
            >
              <Trash2 size={13} /> Sil
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function MerkezModal({
  baslangic,
  onClose,
  onKaydet,
}: {
  baslangic: IsMerkezi;
  onClose: () => void;
  onKaydet: (m: IsMerkezi) => void;
}) {
  const [m, setM] = useState<IsMerkezi>(baslangic);
  const [hesap, setHesap] = useState<"" | "iscilik" | "makine">("");
  const g = (p: Partial<IsMerkezi>) => setM((o) => ({ ...o, ...p }));

  // İşçilik hesaplayıcı
  const [aylikMaliyet, setAylikMaliyet] = useState(0);
  const [aylikSaat, setAylikSaat] = useState(225);
  const [verim, setVerim] = useState(85);
  const iscilikOneri = aylikSaat > 0 && verim > 0 ? aylikMaliyet / (aylikSaat * (verim / 100)) : 0;

  // Makine hesaplayıcı
  const [bedel, setBedel] = useState(0);
  const [hurda, setHurda] = useState(0);
  const [omur, setOmur] = useState(10);
  const [yillikSaat, setYillikSaat] = useState(2400);
  const [kw, setKw] = useState(0);
  const [kwhFiyat, setKwhFiyat] = useState(0);
  const [bakim, setBakim] = useState(0);
  const amortismanSaat = omur > 0 && yillikSaat > 0 ? Math.max(0, bedel - hurda) / omur / yillikSaat : 0;
  const enerjiSaat = kw * kwhFiyat;
  const bakimSaat = yillikSaat > 0 ? bakim / yillikSaat : 0;
  const makineOneri = amortismanSaat + enerjiSaat + bakimSaat;

  return (
    <Modal title={m.rowId ? "İş Merkezini Düzenle" : "Yeni İş Merkezi"} onClose={onClose} maxWidth="max-w-2xl">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Alan etiket="İş merkezi adı *">
          <input className={inputClass} value={m.ad} onChange={(e) => g({ ad: e.target.value })} placeholder="Örn. CNC Kesim" autoFocus />
        </Alan>
        <Alan etiket="Tür">
          <select className={inputClass} value={m.tur} onChange={(e) => g({ tur: e.target.value as IsMerkezi["tur"] })}>
            <option value="İşçilik">İşçilik (el işçiliği)</option>
            <option value="Makine">Makine</option>
            <option value="Karma">Karma (operatörlü makine)</option>
          </select>
        </Alan>
        <Alan etiket="İşçilik maliyeti (₺ / kişi-saat)" ipucu="Brüt ücret + SGK işveren payı + yemek/yol vb. dahil.">
          <div className="flex gap-1.5">
            <SayiGirdi className="flex-1" value={m.iscilikSaat} onChange={(v) => g({ iscilikSaat: v })} sonEk="₺" />
            <button type="button" title="Hesapla" onClick={() => setHesap(hesap === "iscilik" ? "" : "iscilik")} className={secondaryButtonClass}>
              <Calculator size={13} />
            </button>
          </div>
        </Alan>
        <Alan etiket="Makine maliyeti (₺ / saat)" ipucu="Amortisman + enerji + bakım. İşçilik ayrı yazılır.">
          <div className="flex gap-1.5">
            <SayiGirdi className="flex-1" value={m.makineSaat} onChange={(v) => g({ makineSaat: v })} sonEk="₺" />
            <button type="button" title="Hesapla" onClick={() => setHesap(hesap === "makine" ? "" : "makine")} className={secondaryButtonClass}>
              <Calculator size={13} />
            </button>
          </div>
        </Alan>

        {hesap === "iscilik" ? (
          <div className="col-span-full grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted-bg/50 p-3 sm:grid-cols-3">
            <Alan etiket="Bu merkezdeki 1 personelin aylık toplam maliyeti" ipucu="Bordro: brüt + işveren SGK/işsizlik + yan haklar">
              <SayiGirdi value={aylikMaliyet} onChange={setAylikMaliyet} sonEk="₺" />
            </Alan>
            <Alan etiket="Aylık çalışma saati" ipucu="45 saat × 5 hafta ≈ 225">
              <SayiGirdi value={aylikSaat} onChange={setAylikSaat} sonEk="saat" />
            </Alan>
            <Alan etiket="Verimlilik" ipucu="Mola, bekleme, ayar kayıpları düşülür">
              <SayiGirdi value={verim} onChange={setVerim} sonEk="%" />
            </Alan>
            <div className="col-span-full flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-muted-text">
                Önerilen: <b className="text-foreground">{tl(iscilikOneri)}</b> / kişi-saat
              </span>
              <button type="button" className={primaryButtonClass} disabled={!(iscilikOneri > 0)} onClick={() => { g({ iscilikSaat: Math.round(iscilikOneri * 100) / 100 }); setHesap(""); }}>
                Uygula
              </button>
            </div>
          </div>
        ) : null}

        {hesap === "makine" ? (
          <div className="col-span-full grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted-bg/50 p-3 sm:grid-cols-4">
            <Alan etiket="Makine bedeli"><SayiGirdi value={bedel} onChange={setBedel} sonEk="₺" /></Alan>
            <Alan etiket="Hurda değeri"><SayiGirdi value={hurda} onChange={setHurda} sonEk="₺" /></Alan>
            <Alan etiket="Faydalı ömür"><SayiGirdi value={omur} onChange={setOmur} sonEk="yıl" /></Alan>
            <Alan etiket="Yıllık çalışma"><SayiGirdi value={yillikSaat} onChange={setYillikSaat} sonEk="saat" /></Alan>
            <Alan etiket="Güç"><SayiGirdi value={kw} onChange={setKw} sonEk="kW" /></Alan>
            <Alan etiket="Elektrik birim fiyatı"><SayiGirdi value={kwhFiyat} onChange={setKwhFiyat} sonEk="₺/kWh" /></Alan>
            <Alan etiket="Yıllık bakım/onarım" className="col-span-2"><SayiGirdi value={bakim} onChange={setBakim} sonEk="₺" /></Alan>
            <div className="col-span-full flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-muted-text">
                Amortisman {tl(amortismanSaat)} + enerji {tl(enerjiSaat)} + bakım {tl(bakimSaat)} = <b className="text-foreground">{tl(makineOneri)}</b> / saat
              </span>
              <button type="button" className={primaryButtonClass} disabled={!(makineOneri > 0)} onClick={() => { g({ makineSaat: Math.round(makineOneri * 100) / 100 }); setHesap(""); }}>
                Uygula
              </button>
            </div>
          </div>
        ) : null}

        <Alan etiket="Aylık kapasite (saat)" ipucu="Doluluk takibi için. Örn. 2 vardiya × 22 gün × 8 saat = 352">
          <SayiGirdi value={m.aylikKapasite} onChange={(v) => g({ aylikKapasite: v })} sonEk="saat" />
        </Alan>
        <Alan etiket="Durum">
          <select className={inputClass} value={m.aktif ? "Aktif" : "Pasif"} onChange={(e) => g({ aktif: e.target.value === "Aktif" })}>
            <option>Aktif</option>
            <option>Pasif</option>
          </select>
        </Alan>
        <Alan etiket="Açıklama" className="col-span-full">
          <input className={inputClass} value={m.aciklama} onChange={(e) => g({ aciklama: e.target.value })} placeholder="Opsiyonel" />
        </Alan>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" className={secondaryButtonClass} onClick={onClose}>Vazgeç</button>
        <button type="button" className={primaryButtonClass} onClick={() => onKaydet(m)}>Kaydet</button>
      </div>
    </Modal>
  );
}
