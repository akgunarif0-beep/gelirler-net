"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowDownToLine,
  Copy,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { YatayKaydirma } from "@/components/ui/YatayKaydirma";
import { cn } from "@/lib/utils";
import { STOK_LISTESI_STORE_KEY } from "../stok/StokKartiEkle";
import { BIRIMLER_STORE_KEY, buildSeedBirimRows } from "../stok/Birimler";
import { GELIR_GIDER_KATEGORI_KEY, buildSeedGelirGiderKategorileri, kokKategori } from "@/lib/gelir-gider-kategori";
import {
  RECETELER_KEY,
  aktifRecete,
  bosRecete,
  kartBul,
  maliyetHesapla,
  receteOku,
  receteYaz,
  sayiBicim,
  tl,
  yeniId,
  type FiyatBaglami,
  type GugYontemi,
  type MaliyetSonucu,
  type Recete,
} from "@/lib/uretim";
import { sayiCoz } from "@/lib/urun-karti";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import {
  Alan,
  BOS_SATIR,
  BosDurum,
  DagilimCubugu,
  MALIYET_RENKLERI,
  SayiGirdi,
  hizliKartOlustur,
  useUretimVerisi,
  yuzde,
} from "./ortak";

const KAYNAK_ETIKETI: Record<string, { etiket: string; ton: "info" | "success" | "muted" | "warning" | "destructive" }> = {
  elle: { etiket: "Elle", ton: "muted" },
  recete: { etiket: "Alt reçete", ton: "info" },
  sonAlis: { etiket: "Son alış", ton: "success" },
  kart: { etiket: "Stok kartı", ton: "muted" },
  yok: { etiket: "Fiyat yok", ton: "destructive" },
};

const GUG_YONTEMLERI: { deger: GugYontemi; etiket: string; birim: string; ipucu: string }[] = [
  { deger: "yuzde", etiket: "Direkt maliyetin yüzdesi", birim: "%", ipucu: "Malzeme + işçilik + makine toplamına oran uygulanır." },
  { deger: "iscilikSaat", etiket: "İşçilik saati başına", birim: "₺/saat", ipucu: "Emek yoğun üretimde (konfeksiyon, montaj) uygundur." },
  { deger: "makineSaat", etiket: "Makine saati başına", birim: "₺/saat", ipucu: "Makine yoğun üretimde (CNC, enjeksiyon, dokuma) uygundur." },
  { deger: "birim", etiket: "Birim başına sabit", birim: "₺/birim", ipucu: "Tek tip ürün üreten işletmeler için en basit yöntem." },
  { deger: "yok", etiket: "Dağıtma", birim: "", ipucu: "Genel üretim gideri bu ürüne yüklenmez." },
];

export function Receteler() {
  const v = useUretimVerisi();
  const { store, receteSatirlari, baglam, stok, stokSeed } = v;
  const [duzenlenen, setDuzenlenen] = useState<Recete | null>(null);
  const [silinecek, setSilinecek] = useState<Recete | null>(null);
  const [aktarilacak, setAktarilacak] = useState<{ rc: Recete; s: MaliyetSonucu } | null>(null);
  const [ara, setAra] = useState("");
  const [durumFiltre, setDurumFiltre] = useState("Tümü");

  const satirlar = useMemo(
    () =>
      receteSatirlari.map((r) => {
        const rc = receteOku(r);
        const s = maliyetHesapla(rc, baglam);
        const kayitli = Number(r.__birimMaliyet) || 0;
        const degisim = kayitli > 0 ? ((s.birim - kayitli) / kayitli) * 100 : null;
        return { r, rc, s, kayitli, degisim };
      }),
    [receteSatirlari, baglam],
  );
  const filtreli = satirlar.filter(
    (x) =>
      (durumFiltre === "Tümü" || x.rc.durum === durumFiltre) &&
      (!ara.trim() || x.rc.mamulAd.toLocaleLowerCase("tr-TR").includes(ara.trim().toLocaleLowerCase("tr-TR"))),
  );

  const kaydet = (rc: Recete) => {
    if (!store) return;
    if (!rc.mamulAd.trim()) {
      store.pushToast("Mamul (üretilen ürün) seçin.", "destructive");
      return;
    }
    if (rc.malzemeler.filter((m) => m.ad.trim()).length === 0 && rc.operasyonlar.length === 0 && rc.ekGiderler.length === 0) {
      store.pushToast("En az bir malzeme, operasyon veya gider ekleyin.", "destructive");
      return;
    }
    let mamulRowId = rc.mamulRowId;
    if (!mamulRowId || !kartBul(baglam, mamulRowId)) {
      mamulRowId = kartBul(baglam, undefined, rc.mamulAd)?.r.__rowId ?? hizliKartOlustur(store, stok, stokSeed, rc.mamulAd, rc.birim);
    }
    const temiz: Recete = { ...rc, mamulRowId, malzemeler: rc.malzemeler.filter((m) => m.ad.trim()) };
    if (temiz.durum === "Aktif") {
      const cakisan = aktifRecete(baglam, mamulRowId, temiz.mamulAd, temiz.rowId);
      if (cakisan?.rowId) {
        store.updateExtraRow(RECETELER_KEY, cakisan.rowId, { Durum: "Pasif", __veri: JSON.stringify({ ...cakisan, rowId: undefined, durum: "Pasif" }) }, BOS_SATIR);
        store.pushToast(`${cakisan.versiyon} sürümü pasife alındı (bir mamulün tek aktif reçetesi olur).`, "info");
      }
    }
    const s = maliyetHesapla(temiz, baglam);
    if (temiz.rowId) {
      store.updateExtraRow(RECETELER_KEY, temiz.rowId, receteYaz(temiz, s), BOS_SATIR);
      store.pushToast("Reçete güncellendi.", "success");
    } else {
      store.addExtraRow(RECETELER_KEY, { __rowId: yeniId("rct"), ...receteYaz(temiz, s) }, BOS_SATIR);
      store.pushToast("Reçete kaydedildi.", "success");
    }
    setDuzenlenen(null);
  };

  const kopyala = (rc: Recete) => {
    const no = Number(/(\d+)\s*$/.exec(rc.versiyon)?.[1] ?? "1");
    const ayniMamul = satirlar.filter((x) => x.rc.mamulRowId === rc.mamulRowId).map((x) => x.rc.versiyon);
    let yeni = no + 1;
    while (ayniMamul.includes(`V${yeni}`)) yeni++;
    setDuzenlenen({
      ...rc,
      rowId: undefined,
      versiyon: `V${yeni}`,
      durum: "Taslak",
      malzemeler: rc.malzemeler.map((m) => ({ ...m, id: yeniId("m") })),
      operasyonlar: rc.operasyonlar.map((o) => ({ ...o, id: yeniId("o") })),
      ekGiderler: rc.ekGiderler.map((e) => ({ ...e, id: yeniId("e") })),
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-text" />
            <input value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Mamul ara…" className={cn(inputClass, "w-56 pl-8")} />
          </div>
          <select value={durumFiltre} onChange={(e) => setDurumFiltre(e.target.value)} className={inputClass}>
            {["Tümü", "Aktif", "Taslak", "Pasif"].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
        <button type="button" className={primaryButtonClass} onClick={() => setDuzenlenen(bosRecete())}>
          <Plus size={14} /> Yeni Reçete
        </button>
      </div>

      {satirlar.length === 0 ? (
        <BosDurum
          baslik="İlk ürün reçetenizi oluşturun"
          aciklama="Reçete (ürün ağacı / BOM), bir ürünü üretmek için gereken hammadde ve yarı mamulleri, fire oranlarını, operasyon sürelerini ve ek giderleri tanımlar. Maliyet, stok kartlarındaki güncel alış fiyatlarıyla otomatik ve canlı hesaplanır."
        >
          <button type="button" className={primaryButtonClass} onClick={() => setDuzenlenen(bosRecete())}>
            <Plus size={14} /> Reçete oluştur
          </button>
        </BosDurum>
      ) : (
        <YatayKaydirma className="rounded-xl border border-border bg-card">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="whitespace-nowrap px-4 py-2.5">Mamul</th>
                <th className="whitespace-nowrap px-4 py-2.5">Sürüm</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Parti</th>
                <th className="whitespace-nowrap px-4 py-2.5">Maliyet Dağılımı</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Birim Maliyet</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Son Kayda Göre</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Satış Fiyatı</th>
                <th className="whitespace-nowrap px-4 py-2.5 text-right">Marj</th>
                <th className="whitespace-nowrap px-4 py-2.5">Durum</th>
                <th className="sabit-sag whitespace-nowrap bg-muted-bg px-4 py-2.5 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {filtreli.map(({ r, rc, s, degisim }) => (
                <tr key={r.__rowId} className="group border-t border-border hover:bg-muted-bg/60">
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <button type="button" onClick={() => setDuzenlenen(rc)} className="flex max-w-[260px] flex-col items-start text-left">
                      <span className="w-full truncate font-medium text-foreground hover:text-primary" title={rc.mamulAd}>{rc.mamulAd}</span>
                      <span className="text-[11px] text-muted-text">
                        {rc.malzemeler.length} malzeme · {rc.operasyonlar.length} operasyon
                        {s.eksikFiyat.length ? <span className="text-destructive-text"> · {s.eksikFiyat.length} fiyatsız</span> : null}
                      </span>
                    </button>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-foreground/80">{rc.versiyon}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{sayiBicim(rc.partiMiktari)} {rc.birim}</td>
                  <td className="min-w-[140px] px-4 py-2.5">
                    <DagilimCubugu
                      parcalar={[
                        { ad: "Malzeme", deger: s.malzemeNet, renk: MALIYET_RENKLERI.malzeme },
                        { ad: "Fire", deger: s.fire, renk: MALIYET_RENKLERI.fire },
                        { ad: "İşçilik", deger: s.iscilik, renk: MALIYET_RENKLERI.iscilik },
                        { ad: "Makine", deger: s.makine, renk: MALIYET_RENKLERI.makine },
                        { ad: "Ek gider", deger: s.ek, renk: MALIYET_RENKLERI.ek },
                        { ad: "GÜG", deger: s.gug, renk: MALIYET_RENKLERI.gug },
                      ]}
                    />
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums">{tl(s.birim)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">
                    {degisim == null || Math.abs(degisim) < 0.05 ? (
                      <span className="text-muted-text">—</span>
                    ) : (
                      <span
                        title="Reçete son kaydedildiğinden bu yana hammadde/işçilik fiyat değişimlerinin birim maliyete etkisi"
                        className={cn("inline-flex items-center gap-1 text-xs font-semibold", degisim > 0 ? "text-destructive-text" : "text-success-text")}
                      >
                        {degisim > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {yuzde(degisim)}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums">{s.mevcutSatis ? tl(s.mevcutSatis) : "—"}</td>
                  <td className="whitespace-nowrap px-4 py-2.5 text-right">
                    {s.mevcutMarj == null ? (
                      <span className="text-muted-text">—</span>
                    ) : (
                      <Badge tone={s.mevcutMarj < 0 ? "destructive" : s.mevcutMarj < rc.hedefMarj ? "warning" : "success"}>{yuzde(s.mevcutMarj)}</Badge>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <Badge tone={rc.durum === "Aktif" ? "success" : rc.durum === "Taslak" ? "info" : "muted"}>{rc.durum}</Badge>
                  </td>
                  <td className="sabit-sag whitespace-nowrap bg-card px-4 py-2.5 text-right group-hover:bg-[#f7f9fe]">
                    <div className="flex justify-end gap-1">
                      <IkonButon etiket="Düzenle" onClick={() => setDuzenlenen(rc)}><Pencil size={14} /></IkonButon>
                      <IkonButon etiket="Yeni sürüm olarak kopyala" onClick={() => kopyala(rc)}><Copy size={14} /></IkonButon>
                      <IkonButon etiket="Maliyeti stok kartına aktar" onClick={() => setAktarilacak({ rc, s })}><ArrowDownToLine size={14} /></IkonButon>
                      <IkonButon etiket="Sil" tehlikeli onClick={() => setSilinecek(rc)}><Trash2 size={14} /></IkonButon>
                    </div>
                  </td>
                </tr>
              ))}
              {filtreli.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-8 text-center text-sm text-muted-text">Sonuç bulunamadı.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </YatayKaydirma>
      )}

      {duzenlenen ? <ReceteEditoru baslangic={duzenlenen} baglam={baglam} onClose={() => setDuzenlenen(null)} onKaydet={kaydet} /> : null}

      {silinecek ? (
        <Modal title="Reçeteyi sil" onClose={() => setSilinecek(null)}>
          <p className="text-sm text-foreground/80">
            <b>{silinecek.mamulAd}</b> ({silinecek.versiyon}) reçetesi silinsin mi? Daha önce bu reçeteden açılan iş emirleri kendi
            planlarını korur; stok kartı silinmez.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryButtonClass} onClick={() => setSilinecek(null)}>Vazgeç</button>
            <button
              type="button"
              className="flex items-center gap-1.5 rounded-lg bg-destructive px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
              onClick={() => {
                store?.deleteExtraRow(RECETELER_KEY, silinecek.rowId!, BOS_SATIR);
                setSilinecek(null);
              }}
            >
              <Trash2 size={13} /> Sil
            </button>
          </div>
        </Modal>
      ) : null}

      {aktarilacak ? (
        <Modal title="Maliyeti stok kartına aktar" onClose={() => setAktarilacak(null)}>
          <p className="text-sm leading-relaxed text-foreground/80">
            <b>{aktarilacak.rc.mamulAd}</b> stok kartının <b>alış/maliyet fiyatı</b> {tl(aktarilacak.s.birim)} olarak güncellenecek ve
            karttaki ek maliyet kalemleri temizlenecek (üretim maliyeti hepsini kapsıyor). Böylece faturalar, kâr raporları ve stok
            değeri güncel üretim maliyetiyle çalışır. Kartı daha sonra yine düzenleyebilirsiniz.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryButtonClass} onClick={() => setAktarilacak(null)}>Vazgeç</button>
            <button
              type="button"
              className={primaryButtonClass}
              onClick={() => {
                const kart = kartBul(baglam, aktarilacak.rc.mamulRowId, aktarilacak.rc.mamulAd);
                if (!kart || !store) {
                  store?.pushToast("Mamulün stok kartı bulunamadı.", "destructive");
                  return;
                }
                const b = Math.round(aktarilacak.s.birim * 100) / 100;
                store.updateExtraRow(
                  STOK_LISTESI_STORE_KEY,
                  kart.r.__rowId!,
                  { "Alış Fiyatı": tl(b), "Alış Fiyatı Sayı": String(b), "Maliyet Kalemleri": "[]" },
                  stokSeed,
                );
                if (aktarilacak.rc.rowId) store.updateExtraRow(RECETELER_KEY, aktarilacak.rc.rowId, receteYaz(aktarilacak.rc, aktarilacak.s), BOS_SATIR);
                store.pushToast(`${kart.k.ad} maliyeti ${tl(b)} olarak güncellendi.`, "success");
                setAktarilacak(null);
              }}
            >
              <ArrowDownToLine size={13} /> Aktar
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

function ucAyOncesi() {
  const d = new Date();
  d.setMonth(d.getMonth() - 3);
  return d.toISOString().slice(0, 10);
}

function IkonButon({ etiket, onClick, tehlikeli, children }: { etiket: string; onClick: () => void; tehlikeli?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={etiket}
      title={etiket}
      onClick={onClick}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-muted-bg",
        tehlikeli ? "hover:bg-destructive-bg hover:text-destructive-text" : "hover:text-primary",
      )}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Reçete editörü                                                      */
/* ------------------------------------------------------------------ */

function ReceteEditoru({
  baslangic,
  baglam,
  onClose,
  onKaydet,
}: {
  baslangic: Recete;
  baglam: FiyatBaglami;
  onClose: () => void;
  onKaydet: (rc: Recete) => void;
}) {
  const { store, stok, stokSeed, giderler } = useUretimVerisi();
  const [rc, setRc] = useState<Recete>(baslangic);
  const g = (p: Partial<Recete>) => setRc((o) => ({ ...o, ...p }));
  const s = useMemo(() => maliyetHesapla(rc, baglam), [rc, baglam]);
  const birimSeed = useMemo(() => buildSeedBirimRows(), []);
  const birimler = (store?.getExtraRows(BIRIMLER_STORE_KEY, birimSeed) ?? birimSeed).map((b) => b["Birim Adı"]).filter(Boolean);
  const urunler = baglam.kartlar.filter((x) => x.k.tur === "Ürün" && x.k.aktif);
  const merkezler = baglam.merkezler.filter((m) => m.aktif || rc.operasyonlar.some((o) => o.isMerkeziId === m.rowId));

  const mamulSec = (ad: string) => {
    const kart = urunler.find((x) => x.k.ad.toLocaleLowerCase("tr-TR") === ad.trim().toLocaleLowerCase("tr-TR"));
    g({ mamulAd: ad, mamulRowId: kart?.r.__rowId, birim: kart ? kart.k.birim : rc.birim });
  };

  const malzemeGuncelle = (id: string, p: Partial<Recete["malzemeler"][number]>) =>
    setRc((o) => ({ ...o, malzemeler: o.malzemeler.map((m) => (m.id === id ? { ...m, ...p } : m)) }));
  const malzemeAdi = (id: string, ad: string) => {
    const kart = urunler.find((x) => x.k.ad.toLocaleLowerCase("tr-TR") === ad.trim().toLocaleLowerCase("tr-TR"));
    malzemeGuncelle(id, kart ? { ad, stokRowId: kart.r.__rowId, birim: kart.k.birim } : { ad, stokRowId: undefined });
  };
  const malzemeEkle = () =>
    g({ malzemeler: [...rc.malzemeler, { id: yeniId("m"), ad: "", birim: "Adet", miktar: 1, fire: 0, elleFiyat: null }] });

  const operasyonGuncelle = (id: string, p: Partial<Recete["operasyonlar"][number]>) =>
    setRc((o) => ({ ...o, operasyonlar: o.operasyonlar.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const operasyonEkle = () =>
    g({ operasyonlar: [...rc.operasyonlar, { id: yeniId("o"), ad: "", isMerkeziId: merkezler[0]?.rowId ?? "", hazirlikDk: 0, birimDk: 0, kisi: 1 }] });

  const ekGuncelle = (id: string, p: Partial<Recete["ekGiderler"][number]>) =>
    setRc((o) => ({ ...o, ekGiderler: o.ekGiderler.map((x) => (x.id === id ? { ...x, ...p } : x)) }));
  const ekEkle = (ad = "", tip: "birim" | "parti" = "birim") => g({ ekGiderler: [...rc.ekGiderler, { id: yeniId("e"), ad, tip, tutar: 0 }] });

  const kartOlustur = (id: string, ad: string, birim: string) => {
    if (!store) return;
    const rowId = hizliKartOlustur(store, stok, stokSeed, ad, birim);
    malzemeGuncelle(id, { stokRowId: rowId });
    store.pushToast(`“${ad}” için stok kartı açıldı. Alış fiyatını kartta veya buradan elle girebilirsiniz.`, "success");
  };

  // GÜG öneri: son 3 ayın seçili kategorilerdeki giderleri
  const [gugAcik, setGugAcik] = useState(false);
  const katSeed = useMemo(() => buildSeedGelirGiderKategorileri(), []);
  const kategoriler = store?.getExtraRows(GELIR_GIDER_KATEGORI_KEY, katSeed) ?? katSeed;
  const giderKokleri = Array.from(new Set(kategoriler.filter((k) => k.Tür === "Gider").map((k) => kokKategori(kategoriler, k["Kategori Adı"], "Gider"))));
  const [gugKategorileri, setGugKategorileri] = useState<string[]>(() =>
    giderKokleri.filter((k) => /üretim|imalat|fabrika|atölye/i.test(k)),
  );
  const [bolen, setBolen] = useState(0);
  const [ucAyOnce] = useState(ucAyOncesi);
  const gugAylik =
    giderler
      .filter((gd) => (gd.__tarih ?? "") >= ucAyOnce && gd.Kategori && gd.Kategori !== "—")
      .filter((gd) => gugKategorileri.includes(kokKategori(kategoriler, gd.Kategori, "Gider")) || gugKategorileri.includes(gd.Kategori))
      .reduce((t, gd) => t + sayiCoz(gd.Tutar) - sayiCoz(gd["KDV Tutarı"]), 0) / 3;
  const toplamKapasite = baglam.merkezler.filter((m) => m.aktif).reduce((t, m) => t + m.aylikKapasite, 0);
  const etkinBolen = bolen || (rc.gugYontemi === "birim" ? 0 : toplamKapasite);
  const gugOneri = rc.gugYontemi === "yuzde" ? 0 : etkinBolen > 0 ? gugAylik / etkinBolen : 0;

  const yontem = GUG_YONTEMLERI.find((y) => y.deger === rc.gugYontemi) ?? GUG_YONTEMLERI[0];

  return (
    <Modal title={rc.rowId ? `Reçete: ${rc.mamulAd} (${rc.versiyon})` : "Yeni Reçete"} onClose={onClose} maxWidth="max-w-6xl">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="flex min-w-0 flex-col gap-5">
          {/* Mamul */}
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-6">
            <Alan etiket="Üretilen ürün (mamul / yarı mamul) *" className="col-span-2 sm:col-span-3">
              <input
                list="uretim-urunler"
                className={inputClass}
                value={rc.mamulAd}
                onChange={(e) => mamulSec(e.target.value)}
                placeholder="Stok kartından seçin veya yeni ad yazın"
              />
            </Alan>
            <Alan etiket="Parti miktarı" ipucu="Miktarlar bu kadar mamul içindir">
              <SayiGirdi value={rc.partiMiktari} onChange={(v) => g({ partiMiktari: v })} />
            </Alan>
            <Alan etiket="Birim">
              <input list="uretim-birimler" className={inputClass} value={rc.birim} onChange={(e) => g({ birim: e.target.value })} />
            </Alan>
            <Alan etiket="Sürüm">
              <input className={inputClass} value={rc.versiyon} onChange={(e) => g({ versiyon: e.target.value })} />
            </Alan>
            {rc.mamulAd.trim() && !rc.mamulRowId ? (
              <p className="col-span-full -mt-1 text-[11px] text-warning-text">
                Bu adla bir stok kartı yok; kaydettiğinizde stok takibi açık yeni bir ürün kartı oluşturulur.
              </p>
            ) : null}
          </section>

          {/* Malzemeler */}
          <section className="flex flex-col gap-2">
            <BolumBasligi baslik="Hammadde ve yarı mamuller" kod="710" aciklama="Fire, kesim/döküm/buharlaşma kaybıdır; brüt ihtiyaç ve maliyete eklenir.">
              <select
                value={rc.fiyatKaynagi}
                onChange={(e) => g({ fiyatKaynagi: e.target.value as Recete["fiyatKaynagi"] })}
                className="rounded-lg border border-border bg-background px-2 py-1 text-xs outline-none focus:border-primary"
                title="Hammadde fiyatları nereden alınsın?"
              >
                <option value="kart">Fiyat: stok kartı alış fiyatı</option>
                <option value="sonAlis">Fiyat: son alış faturası</option>
              </select>
            </BolumBasligi>
            <YatayKaydirma className="rounded-xl border border-border">
              <table className="w-full min-w-[720px] border-collapse text-sm">
                <thead>
                  <tr className="bg-muted-bg text-left text-[11px] font-semibold text-muted-text">
                    <th className="min-w-[200px] px-3 py-2">Malzeme</th>
                    <th className="w-24 px-2 py-2 text-right">Miktar</th>
                    <th className="w-20 px-2 py-2">Birim</th>
                    <th className="w-20 px-2 py-2 text-right">Fire %</th>
                    <th className="w-36 px-2 py-2 text-right">Birim fiyat</th>
                    <th className="w-28 px-2 py-2 text-right">Tutar</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody>
                  {rc.malzemeler.map((m) => {
                    const sonuc = s.malzemeler.find((x) => x.satir.id === m.id);
                    const kaynak = KAYNAK_ETIKETI[sonuc?.fiyatKaynak ?? "yok"];
                    return (
                      <tr key={m.id} className="border-t border-border align-top">
                        <td className="px-3 py-1.5">
                          <input
                            list="uretim-urunler"
                            value={m.ad}
                            onChange={(e) => malzemeAdi(m.id, e.target.value)}
                            placeholder="Hammadde / yarı mamul"
                            className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                          />
                          {m.ad.trim() && !m.stokRowId && !kartBul(baglam, undefined, m.ad) ? (
                            <button type="button" onClick={() => kartOlustur(m.id, m.ad, m.birim)} className="mt-0.5 text-[11px] font-semibold text-primary hover:underline">
                              + “{m.ad.trim()}” için stok kartı aç
                            </button>
                          ) : null}
                        </td>
                        <td className="px-2 py-1.5"><SayiGirdi value={m.miktar} onChange={(v) => malzemeGuncelle(m.id, { miktar: v })} ariaLabel="Miktar" /></td>
                        <td className="px-2 py-1.5">
                          <input list="uretim-birimler" value={m.birim} onChange={(e) => malzemeGuncelle(m.id, { birim: e.target.value })} className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary" />
                        </td>
                        <td className="px-2 py-1.5"><SayiGirdi value={m.fire} onChange={(v) => malzemeGuncelle(m.id, { fire: v })} ariaLabel="Fire yüzdesi" /></td>
                        <td className="px-2 py-1.5">
                          <SayiGirdi
                            value={m.elleFiyat ?? 0}
                            onChange={(v) => malzemeGuncelle(m.id, { elleFiyat: v > 0 ? v : null })}
                            placeholder={sonuc && sonuc.fiyatKaynak !== "elle" && sonuc.birimFiyat > 0 ? sayiBicim(sonuc.birimFiyat, 2) : "Fiyat"}
                            ariaLabel="Birim fiyat"
                          />
                          <div className="mt-0.5 text-right">
                            <Badge tone={kaynak.ton} className="px-1.5 py-0 text-[10px]">{kaynak.etiket}</Badge>
                          </div>
                        </td>
                        <td className="px-2 py-2 text-right tabular-nums">
                          {tl((sonuc?.netTutar ?? 0) + (sonuc?.fireTutar ?? 0))}
                          {sonuc && sonuc.fireTutar > 0 ? <div className="text-[10px] text-muted-text">fire {tl(sonuc.fireTutar)}</div> : null}
                        </td>
                        <td className="py-1.5 pr-2">
                          <SatirSil onClick={() => g({ malzemeler: rc.malzemeler.filter((x) => x.id !== m.id) })} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </YatayKaydirma>
            <EkleButonu onClick={malzemeEkle}>Malzeme ekle</EkleButonu>
          </section>

          {/* Operasyonlar */}
          <section className="flex flex-col gap-2">
            <BolumBasligi baslik="Operasyonlar (rota)" kod="720" aciklama="Süre = hazırlık (parti başına) + işlem süresi × parti miktarı. İşçilik = süre × kişi × saat ücreti." />
            {merkezler.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border px-3 py-2.5 text-xs text-muted-text">
                İşçilik ve makine maliyeti için önce <b>Üretim › İş Merkezleri</b> ekranından iş merkezi tanımlayın. Tanımlamadan da reçete kaydedebilirsiniz.
              </p>
            ) : (
              <>
                {rc.operasyonlar.length ? (
                  <YatayKaydirma className="rounded-xl border border-border">
                    <table className="w-full min-w-[720px] border-collapse text-sm">
                      <thead>
                        <tr className="bg-muted-bg text-left text-[11px] font-semibold text-muted-text">
                          <th className="min-w-[160px] px-3 py-2">Operasyon</th>
                          <th className="w-44 px-2 py-2">İş merkezi</th>
                          <th className="w-24 px-2 py-2 text-right">Hazırlık dk</th>
                          <th className="w-24 px-2 py-2 text-right">dk / birim</th>
                          <th className="w-16 px-2 py-2 text-right">Kişi</th>
                          <th className="w-28 px-2 py-2 text-right">Maliyet</th>
                          <th className="w-8" />
                        </tr>
                      </thead>
                      <tbody>
                        {rc.operasyonlar.map((o) => {
                          const sonuc = s.operasyonlar.find((x) => x.satir.id === o.id);
                          return (
                            <tr key={o.id} className="border-t border-border">
                              <td className="px-3 py-1.5">
                                <input value={o.ad} onChange={(e) => operasyonGuncelle(o.id, { ad: e.target.value })} placeholder="Örn. Kesim" className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary" />
                              </td>
                              <td className="px-2 py-1.5">
                                <select value={o.isMerkeziId} onChange={(e) => operasyonGuncelle(o.id, { isMerkeziId: e.target.value })} className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-sm outline-none focus:border-primary">
                                  {merkezler.map((m) => (
                                    <option key={m.rowId} value={m.rowId}>{m.ad}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-2 py-1.5"><SayiGirdi value={o.hazirlikDk} onChange={(v) => operasyonGuncelle(o.id, { hazirlikDk: v })} ariaLabel="Hazırlık süresi" /></td>
                              <td className="px-2 py-1.5"><SayiGirdi value={o.birimDk} onChange={(v) => operasyonGuncelle(o.id, { birimDk: v })} ariaLabel="Birim süre" /></td>
                              <td className="px-2 py-1.5"><SayiGirdi value={o.kisi} onChange={(v) => operasyonGuncelle(o.id, { kisi: v })} ariaLabel="Kişi" /></td>
                              <td className="px-2 py-2 text-right tabular-nums">
                                {tl((sonuc?.iscilik ?? 0) + (sonuc?.makine ?? 0))}
                                <div className="text-[10px] text-muted-text">{sayiBicim(sonuc?.sureSaat ?? 0, 2)} saat</div>
                              </td>
                              <td className="py-1.5 pr-2"><SatirSil onClick={() => g({ operasyonlar: rc.operasyonlar.filter((x) => x.id !== o.id) })} /></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </YatayKaydirma>
                ) : null}
                <EkleButonu onClick={operasyonEkle}>Operasyon ekle</EkleButonu>
              </>
            )}
          </section>

          {/* Ek giderler */}
          <section className="flex flex-col gap-2">
            <BolumBasligi baslik="Ek giderler" aciklama="Ambalaj, etiket, fason işçilik, kalıp payı, nakliye… Birim başına veya parti başına." />
            {rc.ekGiderler.map((e) => (
              <div key={e.id} className="grid grid-cols-[minmax(0,1fr)_130px_130px_28px] items-center gap-2">
                <input value={e.ad} onChange={(x) => ekGuncelle(e.id, { ad: x.target.value })} placeholder="Gider adı" className={cn(inputClass, "py-1.5")} />
                <select value={e.tip} onChange={(x) => ekGuncelle(e.id, { tip: x.target.value as "birim" | "parti" })} className={cn(inputClass, "py-1.5")}>
                  <option value="birim">Birim başına</option>
                  <option value="parti">Parti başına</option>
                </select>
                <SayiGirdi value={e.tutar} onChange={(v) => ekGuncelle(e.id, { tutar: v })} sonEk="₺" />
                <SatirSil onClick={() => g({ ekGiderler: rc.ekGiderler.filter((x) => x.id !== e.id) })} />
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-1.5">
              <EkleButonu onClick={() => ekEkle()}>Gider ekle</EkleButonu>
              {["Ambalaj", "Etiket", "Fason işçilik", "Nakliye"].filter((a) => !rc.ekGiderler.some((e) => e.ad === a)).map((a) => (
                <button key={a} type="button" onClick={() => ekEkle(a, a === "Nakliye" ? "parti" : "birim")} className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-text hover:border-primary hover:text-primary">
                  + {a}
                </button>
              ))}
            </div>
          </section>

          {/* GÜG + hedef */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="col-span-full">
              <BolumBasligi baslik="Genel üretim giderleri ve fiyatlama" kod="730" aciklama="Fabrika kirası, enerji, bakım, ustabaşı ücreti gibi doğrudan ürüne bağlanamayan giderlerin dağıtımı." />
            </div>
            <Alan etiket="Dağıtım anahtarı" ipucu={yontem.ipucu}>
              <select className={inputClass} value={rc.gugYontemi} onChange={(e) => g({ gugYontemi: e.target.value as GugYontemi })}>
                {GUG_YONTEMLERI.map((y) => (
                  <option key={y.deger} value={y.deger}>{y.etiket}</option>
                ))}
              </select>
            </Alan>
            <Alan etiket="Yükleme oranı">
              <div className="flex gap-1.5">
                <SayiGirdi className="flex-1" value={rc.gugOran} onChange={(v) => g({ gugOran: v })} sonEk={yontem.birim} />
                {rc.gugYontemi !== "yok" && rc.gugYontemi !== "yuzde" ? (
                  <button type="button" onClick={() => setGugAcik((x) => !x)} className={secondaryButtonClass} title="Giderlerimden hesapla">
                    Hesapla
                  </button>
                ) : null}
              </div>
            </Alan>
            <Alan etiket="Hedef kâr marjı (satış üzerinden)">
              <SayiGirdi value={rc.hedefMarj} onChange={(v) => g({ hedefMarj: v })} sonEk="%" />
            </Alan>
            {gugAcik && rc.gugYontemi !== "yok" && rc.gugYontemi !== "yuzde" ? (
              <div className="col-span-full flex flex-col gap-2 rounded-xl border border-border bg-muted-bg/50 p-3 text-xs">
                <span className="font-semibold text-foreground">Son 3 ayın gider kayıtlarından öneri</span>
                <div className="flex flex-wrap gap-1.5">
                  {giderKokleri.map((k) => {
                    const secili = gugKategorileri.includes(k);
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setGugKategorileri((o) => (secili ? o.filter((x) => x !== k) : [...o, k]))}
                        className={cn("rounded-full border px-2.5 py-1", secili ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-text hover:text-foreground")}
                      >
                        {k}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-end gap-3">
                  <span className="text-muted-text">
                    Aylık ortalama: <b className="text-foreground">{tl(gugAylik)}</b>
                  </span>
                  <Alan etiket={rc.gugYontemi === "birim" ? "Aylık üretim miktarı" : "Aylık toplam saat"} className="w-40">
                    <SayiGirdi value={etkinBolen} onChange={setBolen} sonEk={rc.gugYontemi === "birim" ? rc.birim : "saat"} />
                  </Alan>
                  <span className="text-muted-text">
                    Öneri: <b className="text-foreground">{tl(gugOneri)}</b> / {rc.gugYontemi === "birim" ? rc.birim : "saat"}
                  </span>
                  <button type="button" className={primaryButtonClass} disabled={!(gugOneri > 0)} onClick={() => { g({ gugOran: Math.round(gugOneri * 100) / 100 }); setGugAcik(false); }}>
                    Uygula
                  </button>
                </div>
                <span className="text-[11px] text-muted-text">
                  Üretimle ilgili giderleri ayrı izlemek için Gider Kategorileri’ne “Genel Üretim Giderleri” (730) kök kategorisi ekleyip kira, enerji, bakım gibi alt kategorileri altına alın.
                </span>
              </div>
            ) : null}
            <Alan etiket="Durum">
              <select className={inputClass} value={rc.durum} onChange={(e) => g({ durum: e.target.value as Recete["durum"] })}>
                <option>Aktif</option>
                <option>Taslak</option>
                <option>Pasif</option>
              </select>
            </Alan>
            <Alan etiket="Not" className="sm:col-span-2">
              <input className={inputClass} value={rc.aciklama} onChange={(e) => g({ aciklama: e.target.value })} placeholder="Opsiyonel (ör. kalıp no, teknik resim, müşteri özel)" />
            </Alan>
          </section>
        </div>

        <MaliyetKarti s={s} rc={rc} />
      </div>

      <datalist id="uretim-urunler">
        {urunler.map((x) => (
          <option key={x.r.__rowId} value={x.k.ad}>{x.k.kod}</option>
        ))}
      </datalist>
      <datalist id="uretim-birimler">
        {birimler.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>

      <div className="flex justify-end gap-2 border-t border-border pt-4">
        <button type="button" className={secondaryButtonClass} onClick={onClose}>Vazgeç</button>
        <button type="button" className={primaryButtonClass} onClick={() => onKaydet(rc)}>
          <Layers size={13} /> Reçeteyi Kaydet
        </button>
      </div>
    </Modal>
  );
}

function MaliyetKarti({ s, rc }: { s: MaliyetSonucu; rc: Recete }) {
  const satirlar: { ad: string; kod?: string; deger: number; renk: string }[] = [
    { ad: "Direkt malzeme", kod: "710", deger: s.malzemeNet, renk: MALIYET_RENKLERI.malzeme },
    { ad: "Fire", deger: s.fire, renk: MALIYET_RENKLERI.fire },
    { ad: "Direkt işçilik", kod: "720", deger: s.iscilik, renk: MALIYET_RENKLERI.iscilik },
    { ad: "Makine", deger: s.makine, renk: MALIYET_RENKLERI.makine },
    { ad: "Ek giderler", deger: s.ek, renk: MALIYET_RENKLERI.ek },
    { ad: "Genel üretim gid.", kod: "730", deger: s.gug, renk: MALIYET_RENKLERI.gug },
  ];
  return (
    <aside className="flex h-fit flex-col gap-3 rounded-2xl border border-border bg-muted-bg/40 p-4 lg:sticky lg:top-0">
      <div className="flex flex-col">
        <span className="text-xs font-semibold text-muted-text">Birim maliyet</span>
        <span className="text-2xl font-bold tabular-nums text-foreground">{tl(s.birim)}</span>
        <span className="text-[11px] text-muted-text">
          Parti ({sayiBicim(s.parti)} {rc.birim}) toplamı {tl(s.toplam)}
        </span>
      </div>
      <DagilimCubugu parcalar={satirlar.map((x) => ({ ad: x.ad, deger: x.deger, renk: x.renk }))} />
      <ul className="flex flex-col gap-1.5 text-xs">
        {satirlar.map((x) => (
          <li key={x.ad} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-foreground/80">
              <span className="h-2 w-2 rounded-full" style={{ background: x.renk }} />
              {x.ad}
              {x.kod ? <span className="text-[10px] text-muted-text">{x.kod}</span> : null}
            </span>
            <span className="tabular-nums text-foreground">
              {tl(x.deger / s.parti)}
              <span className="ml-1 text-[10px] text-muted-text">{s.toplam > 0 ? yuzde((x.deger / s.toplam) * 100, 0) : ""}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-1.5 border-t border-border pt-3 text-xs">
        <div className="flex justify-between">
          <span className="text-muted-text">İşçilik süresi / birim</span>
          <span className="tabular-nums">{sayiBicim((s.iscilikSaat / s.parti) * 60, 1)} dk</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-text">Hedef satış (%{sayiBicim(rc.hedefMarj, 1)} marj)</span>
          <span className="font-semibold tabular-nums text-primary">{tl(s.hedefSatis)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-text">Karttaki satış fiyatı</span>
          <span className="tabular-nums">{s.mevcutSatis ? tl(s.mevcutSatis) : "—"}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-text">Mevcut marj</span>
          <span className={cn("font-semibold tabular-nums", s.mevcutMarj != null && s.mevcutMarj < 0 ? "text-destructive-text" : s.mevcutMarj != null && s.mevcutMarj < rc.hedefMarj ? "text-warning-text" : "text-success-text")}>
            {yuzde(s.mevcutMarj)}
          </span>
        </div>
      </div>
      {s.eksikFiyat.length ? (
        <div className="flex gap-2 rounded-xl bg-warning-bg p-2.5 text-[11px] leading-snug text-warning-text">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>Fiyatı olmayan malzeme: {s.eksikFiyat.join(", ")}. Stok kartına alış fiyatı girin veya satırda elle yazın.</span>
        </div>
      ) : null}
      <p className="text-[10px] leading-snug text-muted-text">Tutarlar KDV hariçtir. Hammadde fiyatı değiştikçe maliyet kendiliğinden güncellenir.</p>
    </aside>
  );
}

function BolumBasligi({ baslik, kod, aciklama, children }: { baslik: string; kod?: string; aciklama?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div className="flex flex-col">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
          {baslik}
          {kod ? <span className="rounded bg-muted-bg px-1.5 py-0.5 text-[10px] font-medium text-muted-text">{kod}</span> : null}
        </span>
        {aciklama ? <span className="text-[11px] text-muted-text">{aciklama}</span> : null}
      </div>
      {children}
    </div>
  );
}

function EkleButonu({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex w-fit items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10">
      <Plus size={13} /> {children}
    </button>
  );
}

function SatirSil({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" aria-label="Satırı sil" onClick={onClick} className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text">
      <X size={14} />
    </button>
  );
}
