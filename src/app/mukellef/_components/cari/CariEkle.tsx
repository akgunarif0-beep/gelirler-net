"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Pencil, Save, Search, CircleCheck, CircleAlert, Loader2, StickyNote, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { mukellefler } from "@/lib/mock-data";
import { CURRENCY_OPTIONS } from "@/lib/document-modules";
import { ILLER, ULKELER, ilceler } from "@/lib/il-ilce";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import {
  gibListeTarihiMetni,
  gibMukellefSorgula,
  gibSonucOzeti,
  numaraTipiVeGecerliligi,
  ORNEK_TCKN,
  ORNEK_VKN,
  type GibKimlikSonucu,
} from "@/lib/gib-kimlik-servisi";

/** Cari notu için karakter sınırı (panel verisi tek JSON'da tutulduğu için makul tutulur). */
export const NOT_SINIRI = 2000;

export const CARI_LISTESI_STORE_KEY = "musteri-tedarikci/cari-listesi";

const KART_TIPI_OPTIONS = ["Müşteri", "Tedarikçi", "Müşteri ve Tedarikçi"];
const BAKIYE_DURUM_OPTIONS = ["Borcu Var", "Alacağı Var"];

const PARA_BIRIMI_LABELS: Record<string, string> = {
  TRY: "Türk Lirası (₺)",
  USD: "Amerikan Doları ($)",
  EUR: "Euro (€)",
  GBP: "İngiliz Sterlini (£)",
};

/** Deterministic seed rows built from the shared `mukellefler` mock list so
 * Cari Listesi starts populated, matching how Gider/Sipariş seed their
 * lists. Tagged "Müşteri ve Tedarikçi" so they show up on both the
 * Müşteriler and Tedarikçiler tabs. */
export function buildSeedCariRows(): Record<string, string>[] {
  return mukellefler.map((m, i) => {
    const isSahis = m.name.includes("(Şahıs)");
    return {
      __rowId: `cari-seed-${i}`,
      "Cari Kodu": `2025${String(1 + i).padStart(8, "0")}`,
      "Cari Ünvan": m.name,
      Yetkili: isSahis ? m.name.replace(" (Şahıs)", "") : "—",
      Tip: isSahis ? "Bireysel" : "Kurumsal",
      "Kart Tipi": "Müşteri ve Tedarikçi",
      Bakiye: "0,00 ₺",
      "Bakiye Durum": "—",
      "Bakiye Sayi": "0",
      "İskonto Oranı": "—",
    };
  });
}

function nowLocalInput() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "—" ile saklanan boş alanları forma boş metin olarak döndürür. */
function deger(row: Record<string, string> | undefined, alan: string): string {
  const v = row?.[alan] ?? "";
  return v === "—" ? "" : v;
}

/** Var olan bir cari kartını düzenleme sayfasının adresi. */
export function cariDuzenleLinki(rowId: string) {
  return `/mukellef/musteri-tedarikci/cari-ekle?duzenle=${encodeURIComponent(rowId)}`;
}

export function CariEkle() {
  const duzenleId = useSearchParams().get("duzenle");
  return <CariFormu key={duzenleId ?? "yeni"} duzenleId={duzenleId} />;
}

function CariFormu({ duzenleId }: { duzenleId: string | null }) {
  const store = useMukellefStore();
  const router = useRouter();
  const seed = useMemo(() => buildSeedCariRows(), []);
  const existingRows = store?.getExtraRows(CARI_LISTESI_STORE_KEY, seed) ?? seed;

  // Düzenlenen kart (varsa) — form yalnızca açılışta bundan doldurulur.
  const [d] = useState(() => (duzenleId ? existingRows.find((r) => r.__rowId === duzenleId) : undefined));
  const yetkiliParcalari = deger(d, "Yetkili").split(" ");
  const ilkBakiye = Number(d?.["Bakiye Sayi"] ?? 0) || 0;

  const [tcKimlikNo, setTcKimlikNo] = useState(deger(d, "Vergi/TC Kimlik No"));
  const [bireyselKurumsal, setBireyselKurumsal] = useState(d?.Tip || "Bireysel");
  const [kartTipi, setKartTipi] = useState(d?.["Kart Tipi"] || KART_TIPI_OPTIONS[0]);
  const [cariUnvan, setCariUnvan] = useState(deger(d, "Cari Ünvan"));
  const [yetkiliIsim, setYetkiliIsim] = useState(
    yetkiliParcalari.length > 1 ? yetkiliParcalari.slice(0, -1).join(" ") : (yetkiliParcalari[0] ?? ""),
  );
  const [yetkiliSoyisim, setYetkiliSoyisim] = useState(
    yetkiliParcalari.length > 1 ? yetkiliParcalari[yetkiliParcalari.length - 1] : "",
  );
  const [vergiDairesi, setVergiDairesi] = useState(deger(d, "Vergi Dairesi"));
  const [ePosta, setEPosta] = useState(deger(d, "E-posta"));
  const [mersisNo, setMersisNo] = useState(deger(d, "MERSİS No"));
  const [ticaretSicilNo, setTicaretSicilNo] = useState(deger(d, "Ticaret Sicil No"));

  const [sorgulaniyor, setSorgulaniyor] = useState(false);
  const [sorguHata, setSorguHata] = useState("");
  const [sorguSonucu, setSorguSonucu] = useState<GibKimlikSonucu | null>(null);

  const [ulke, setUlke] = useState(d?.["Ülke"] || "Türkiye");
  const yurtDisi = ulke !== "Türkiye";
  const [il, setIl] = useState(deger(d, "İl"));
  const [ilce, setIlce] = useState(deger(d, "İlçe"));
  const [adres, setAdres] = useState(deger(d, "Adres"));
  const [postaKodu, setPostaKodu] = useState(deger(d, "Posta Kodu"));
  const [telefon, setTelefon] = useState(deger(d, "Telefon"));
  const [fax, setFax] = useState(deger(d, "Fax"));
  const [gsm, setGsm] = useState(deger(d, "GSM"));

  const [bakiyeTarihi, setBakiyeTarihi] = useState(() => d?.["Bakiye Tarihi"] || nowLocalInput());
  const [acilisBakiyesi, setAcilisBakiyesi] = useState(ilkBakiye ? String(ilkBakiye) : "");
  const [paraBirimi, setParaBirimi] = useState(d?.["Para Birimi"] || CURRENCY_OPTIONS[0]);
  const [bakiyeDurum, setBakiyeDurum] = useState(
    BAKIYE_DURUM_OPTIONS.includes(d?.["Bakiye Durum"] ?? "") ? d!["Bakiye Durum"] : BAKIYE_DURUM_OPTIONS[0],
  );
  const [iskontoOrani, setIskontoOrani] = useState(deger(d, "İskonto Oranı").replace("%", ""));
  const [notlar, setNotlar] = useState(d?.Notlar ?? "");

  const yeniKod = useMemo(() => {
    // Silinen kartlardan sonra çakışmasın diye en büyük koddan devam edilir.
    const enBuyuk = existingRows.reduce((m, r) => Math.max(m, Number(r["Cari Kodu"]) || 0), 0);
    return String(Math.max(enBuyuk + 1, Number(`2025${String(existingRows.length + 1).padStart(8, "0")}`)));
  }, [existingRows]);
  const cariKodu = d?.["Cari Kodu"] || yeniKod;

  const sorgula = async () => {
    const { tip, temiz } = numaraTipiVeGecerliligi(tcKimlikNo);
    if (!temiz) {
      store?.pushToast(
        `Lütfen ${bireyselKurumsal === "Kurumsal" ? "Vergi Kimlik No (VKN)" : "T.C. Kimlik No"} giriniz.`,
        "destructive",
      );
      return;
    }
    if (!tip) {
      setSorguHata("Numara 11 haneli T.C. Kimlik No veya 10 haneli Vergi Kimlik No olmalıdır.");
      setSorguSonucu(null);
      return;
    }

    setSorgulaniyor(true);
    setSorguHata("");
    setSorguSonucu(null);
    const sonuc = await gibMukellefSorgula(tcKimlikNo);
    setSorgulaniyor(false);

    if (!sonuc.ok) {
      setSorguHata(sonuc.hata);
      store?.pushToast(sonuc.hata, "destructive");
      return;
    }

    const data = sonuc.data;
    setSorguSonucu(data);
    setBireyselKurumsal(data.tip === "gercek" ? "Bireysel" : "Kurumsal");
    if (data.kayitli && data.adSoyadVeyaUnvan) {
      setCariUnvan(data.adSoyadVeyaUnvan);
      if (data.tip === "gercek") {
        const parcalar = data.adSoyadVeyaUnvan.split(" ").filter(Boolean);
        setYetkiliIsim(parcalar.length > 1 ? parcalar.slice(0, -1).join(" ") : (parcalar[0] ?? ""));
        setYetkiliSoyisim(parcalar.length > 1 ? parcalar[parcalar.length - 1] : "");
      }
    }
    store?.pushToast(
      data.kayitli ? `"${data.adSoyadVeyaUnvan}" — ${gibSonucOzeti(data)}` : gibSonucOzeti(data),
      data.kayitli ? "success" : "info",
    );
  };

  const resetForm = () => {
    setTcKimlikNo("");
    setBireyselKurumsal("Bireysel");
    setKartTipi(KART_TIPI_OPTIONS[0]);
    setCariUnvan("");
    setYetkiliIsim("");
    setYetkiliSoyisim("");
    setVergiDairesi("");
    setEPosta("");
    setMersisNo("");
    setTicaretSicilNo("");
    setSorgulaniyor(false);
    setSorguHata("");
    setSorguSonucu(null);
    setUlke("Türkiye");
    setIl("");
    setIlce("");
    setAdres("");
    setPostaKodu("");
    setTelefon("");
    setFax("");
    setGsm("");
    setBakiyeTarihi(nowLocalInput());
    setAcilisBakiyesi("");
    setParaBirimi(CURRENCY_OPTIONS[0]);
    setBakiyeDurum(BAKIYE_DURUM_OPTIONS[0]);
    setIskontoOrani("");
    setNotlar("");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cariUnvan.trim()) {
      store?.pushToast("Lütfen Cari Ünvan giriniz.", "destructive");
      return;
    }
    const tutar = Number(acilisBakiyesi) || 0;
    const yetkiliAdSoyad = [yetkiliIsim.trim(), yetkiliSoyisim.trim()].filter(Boolean).join(" ") || "—";
    const bakiyeGorunen =
      tutar === 0
        ? "0,00 ₺"
        : bakiyeDurum === "Borcu Var"
          ? `(B) ${tutar.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${PARA_BIRIMI_LABELS[paraBirimi]?.match(/\(([^)]+)\)/)?.[1] ?? "₺"}`
          : `(A) -${tutar.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${PARA_BIRIMI_LABELS[paraBirimi]?.match(/\(([^)]+)\)/)?.[1] ?? "₺"}`;

    const kayit: Record<string, string> = {
      "Cari Kodu": cariKodu,
      "Cari Ünvan": cariUnvan.trim(),
      Yetkili: yetkiliAdSoyad,
      Tip: bireyselKurumsal,
      "Kart Tipi": kartTipi,
      Bakiye: bakiyeGorunen,
      "Bakiye Durum": tutar === 0 ? "—" : bakiyeDurum,
      "Bakiye Sayi": String(tutar),
      "Vergi/TC Kimlik No": tcKimlikNo.trim() || "—",
      "MERSİS No": mersisNo.trim() || "—",
      "Vergi Dairesi": vergiDairesi.trim() || "—",
      "E-Fatura Mükellefi": sorguSonucu ? (sorguSonucu.eFaturaMukellefi ? "Evet" : "Hayır") : "—",
      "E-Fatura Etiketi": sorguSonucu?.pkEtiketleri[0] ?? "—",
      "İskonto Oranı": iskontoOrani.trim() ? `%${iskontoOrani.trim()}` : "—",
      Adres: adres.trim() || "—",
      Ülke: ulke,
      İl: il.trim() || "—",
      İlçe: ilce.trim() || "—",
      Telefon: telefon.trim() || "—",
      GSM: gsm.trim() || "—",
      "E-posta": ePosta.trim() || "—",
      "Posta Kodu": postaKodu.trim() || "—",
      Fax: fax.trim() || "—",
      "Ticaret Sicil No": ticaretSicilNo.trim() || "—",
      "Para Birimi": paraBirimi,
      "Bakiye Tarihi": bakiyeTarihi,
      Notlar: notlar.trim(),
    };
    if (d) {
      // GİB sorgusu yapılmadıysa önceki e-Fatura bilgisi korunur.
      if (!sorguSonucu) {
        kayit["E-Fatura Mükellefi"] = d["E-Fatura Mükellefi"] ?? "—";
        kayit["E-Fatura Etiketi"] = d["E-Fatura Etiketi"] ?? "—";
      }
      store?.updateExtraRow(CARI_LISTESI_STORE_KEY, d.__rowId, kayit, seed);
      store?.pushToast("Cari kartı güncellendi.", "success");
      router.push(
        kartTipi === "Tedarikçi"
          ? "/mukellef/musteri-tedarikci/tedarikciler"
          : "/mukellef/musteri-tedarikci/musteriler",
      );
      return;
    }
    store?.addExtraRow(CARI_LISTESI_STORE_KEY, { __rowId: `cari-${Date.now()}`, ...kayit }, seed);
    store?.pushToast("Cari kartı oluşturuldu.", "success");
    resetForm();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-4">
      {duzenleId ? (
        d ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5 text-sm">
            <span className="flex items-center gap-2 font-semibold text-foreground">
              <Pencil size={14} className="text-primary" />
              Düzenleniyor: {d["Cari Ünvan"]} <span className="font-normal text-muted-text">({d["Cari Kodu"]})</span>
            </span>
            <Link
              href="/mukellef/musteri-tedarikci/cari-ekle"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Yeni cari ekle
            </Link>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">
            Düzenlenecek cari kartı bulunamadı; yeni kart olarak kaydedilecek.
            <Link
              href="/mukellef/musteri-tedarikci/musteriler"
              className="flex items-center gap-1 text-xs font-semibold"
            >
              <ArrowLeft size={13} /> Listeye dön
            </Link>
          </div>
        )
      ) : null}
      <Card className="flex flex-col gap-3.5">
        <div>
          <h2 className="text-sm font-bold text-foreground">Genel Bilgiler</h2>
          <p className="text-xs text-muted-text">
            {d
              ? "Cari kartındaki bilgileri düzenleyip kaydedebilirsiniz."
              : "Bu alandan yeni bir cari kartı açabilirsiniz."}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-1">
            <span className="font-medium text-foreground">
              {yurtDisi
                ? "Vergi / Kimlik No (yurt dışı)"
                : bireyselKurumsal === "Kurumsal"
                  ? "Vergi Kimlik No (VKN)"
                  : "T.C. Kimlik No"}
            </span>
            <div className="flex gap-2">
              <input
                value={tcKimlikNo}
                onChange={(e) => setTcKimlikNo(e.target.value)}
                placeholder={
                  yurtDisi
                    ? "Ülkesindeki vergi numarası (isteğe bağlı)"
                    : bireyselKurumsal === "Kurumsal"
                      ? `Örn. ${ORNEK_VKN}`
                      : `Örn. ${ORNEK_TCKN}`
                }
                inputMode={yurtDisi ? "text" : "numeric"}
                className={`${inputClass} flex-1`}
              />
              {yurtDisi ? null : (
                <button
                  type="button"
                  onClick={sorgula}
                  disabled={sorgulaniyor}
                  className={`${primaryButtonClass} disabled:opacity-60`}
                >
                  {sorgulaniyor ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
                  {sorgulaniyor ? "Sorgulanıyor..." : "GİB'den Sorgula"}
                </button>
              )}
            </div>
            {sorguHata ? (
              <span className="flex items-center gap-1.5 text-xs font-medium text-destructive-text">
                <CircleAlert size={13} />
                {sorguHata}
              </span>
            ) : sorguSonucu ? (
              <span
                className={`flex items-start gap-1.5 text-xs font-medium ${sorguSonucu.kayitli ? "text-success" : "text-amber-700"}`}
              >
                {sorguSonucu.kayitli ? (
                  <CircleCheck size={13} className="mt-px shrink-0" />
                ) : (
                  <TriangleAlert size={13} className="mt-px shrink-0" />
                )}
                <span>
                  {gibSonucOzeti(sorguSonucu)}
                  {gibListeTarihiMetni(sorguSonucu) ? (
                    <span className="font-normal text-muted-text"> ({gibListeTarihiMetni(sorguSonucu)})</span>
                  ) : null}
                </span>
              </span>
            ) : (
              <span className="text-xs text-muted-text">
                GİB e-Fatura kayıtlı kullanıcı listesinden ünvan ve e-Fatura durumu gelir. Vergi dairesi ve adres
                bu listede yoktur, elle girilir.
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Bireysel / Kurumsal</span>
            <select
              value={bireyselKurumsal}
              onChange={(e) => setBireyselKurumsal(e.target.value)}
              className={inputClass}
            >
              <option>Bireysel</option>
              <option>Kurumsal</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Cari Kart Tipi</span>
            <select value={kartTipi} onChange={(e) => setKartTipi(e.target.value)} className={inputClass}>
              {KART_TIPI_OPTIONS.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Cari Ünvan</span>
            <input
              value={cariUnvan}
              onChange={(e) => setCariUnvan(e.target.value)}
              placeholder="Cari Ünvan"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Cari Kodu</span>
            <input
              value={cariKodu}
              disabled
              className={`${inputClass} disabled:bg-muted-bg disabled:text-muted-text`}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Yetkili İsim</span>
            <input value={yetkiliIsim} onChange={(e) => setYetkiliIsim(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Yetkili Soyisim</span>
            <input value={yetkiliSoyisim} onChange={(e) => setYetkiliSoyisim(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Vergi Dairesi</span>
            <input value={vergiDairesi} onChange={(e) => setVergiDairesi(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">E-Posta Adresi</span>
            <input type="email" value={ePosta} onChange={(e) => setEPosta(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">MERSİS No</span>
            <input
              value={mersisNo}
              onChange={(e) => setMersisNo(e.target.value)}
              disabled={bireyselKurumsal !== "Kurumsal"}
              placeholder={bireyselKurumsal === "Kurumsal" ? "16 haneli MERSİS No" : "Yalnızca kurumsal cariler için"}
              className={`${inputClass} disabled:bg-muted-bg disabled:text-muted-text`}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Ticaret Sicil No</span>
            <input
              value={ticaretSicilNo}
              onChange={(e) => setTicaretSicilNo(e.target.value)}
              disabled={bireyselKurumsal !== "Kurumsal"}
              placeholder={bireyselKurumsal === "Kurumsal" ? "" : "Yalnızca kurumsal cariler için"}
              className={`${inputClass} disabled:bg-muted-bg disabled:text-muted-text`}
            />
          </label>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div>
          <h2 className="text-sm font-bold text-foreground">İletişim Bilgileri</h2>
          <p className="text-xs text-muted-text">Cari kartına ait iletişim bilgileri.</p>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Ülke</span>
            <select
              value={ulke}
              onChange={(e) => {
                setUlke(e.target.value);
                setIl("");
                setIlce("");
              }}
              className={inputClass}
            >
              <option value="Türkiye">Türkiye</option>
              <optgroup label="Yurt Dışı">
                {ULKELER.map((u) => (
                  <option key={u.kod} value={u.ad}>
                    {u.ad}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>
          {yurtDisi ? (
            <>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Şehir / Eyalet</span>
                <input
                  value={il}
                  onChange={(e) => setIl(e.target.value)}
                  placeholder="Örn. Berlin"
                  className={inputClass}
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Bölge / İlçe</span>
                <input
                  value={ilce}
                  onChange={(e) => setIlce(e.target.value)}
                  placeholder="İsteğe bağlı"
                  className={inputClass}
                />
              </label>
            </>
          ) : (
            <>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">İl</span>
                <select
                  value={il}
                  onChange={(e) => {
                    setIl(e.target.value);
                    setIlce("");
                  }}
                  className={inputClass}
                >
                  <option value="">İl Seçin</option>
                  {ILLER.map((c) => (
                    <option key={c.kod} value={c.ad}>
                      {c.ad}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">İlçe</span>
                <select
                  value={ilce}
                  onChange={(e) => setIlce(e.target.value)}
                  disabled={!il}
                  className={`${inputClass} disabled:bg-muted-bg disabled:text-muted-text`}
                >
                  <option value="">{il ? "İlçe Seçin" : "Önce İl Seçiniz"}</option>
                  {il && ilce && !ilceler(il).includes(ilce) ? <option value={ilce}>{ilce}</option> : null}
                  {ilceler(il).map((x) => (
                    <option key={x} value={x}>
                      {x}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Cari Adres</span>
            <textarea value={adres} onChange={(e) => setAdres(e.target.value)} rows={2} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Posta Kodu</span>
            <input value={postaKodu} onChange={(e) => setPostaKodu(e.target.value)} className={inputClass} />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Telefon No</span>
            <input value={telefon} onChange={(e) => setTelefon(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Fax No</span>
            <input value={fax} onChange={(e) => setFax(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Gsm No</span>
            <input value={gsm} onChange={(e) => setGsm(e.target.value)} className={inputClass} />
          </label>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div>
          <h2 className="text-sm font-bold text-foreground">Cari Bakiye</h2>
          <p className="text-xs text-muted-text">
            Açılacak cari karta, bir bakiye ekleyerek alacak veya borç kaydı yapabilirsiniz.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Bakiye Tarihi</span>
            <input
              type="datetime-local"
              value={bakiyeTarihi}
              onChange={(e) => setBakiyeTarihi(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Açılış Bakiyesi</span>
            <input
              type="number"
              min={0}
              value={acilisBakiyesi}
              onChange={(e) => setAcilisBakiyesi(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Cari Para Birimi</span>
            <select value={paraBirimi} onChange={(e) => setParaBirimi(e.target.value)} className={inputClass}>
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c} value={c}>
                  {PARA_BIRIMI_LABELS[c] ?? c}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Bakiye Durum</span>
            <select value={bakiyeDurum} onChange={(e) => setBakiyeDurum(e.target.value)} className={inputClass}>
              {BAKIYE_DURUM_OPTIONS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div>
          <h2 className="text-sm font-bold text-foreground">Fiyatlandırma</h2>
          <p className="text-xs text-muted-text">
            Bu cariye özel bir varsayılan iskonto oranı tanımlayabilirsiniz — yeni fatura/teklif oluştururken bu cari
            seçildiğinde oran otomatik önerilir.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Varsayılan İskonto Oranı (%)</span>
            <input
              type="number"
              min={0}
              max={100}
              step={0.01}
              value={iskontoOrani}
              onChange={(e) => setIskontoOrani(e.target.value)}
              placeholder="Örn. 5"
              className={inputClass}
            />
          </label>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div>
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-foreground">
            <StickyNote size={14} className="text-primary" />
            Notlar
          </h2>
          <p className="text-xs text-muted-text">
            Cari hakkında kendinize not alın: çalışma koşulları, ödeme alışkanlığı, görüşme notları, teslimat tercihleri…
            Notlar yalnızca sizin panelinizde görünür; fatura veya tekliflere yazılmaz.
          </p>
        </div>
        <label className="flex flex-col gap-1.5 text-sm">
          <textarea
            value={notlar}
            onChange={(e) => setNotlar(e.target.value.slice(0, NOT_SINIRI))}
            rows={5}
            placeholder="Örn. Ödemeleri genelde ay sonunda yapıyor. Sevkiyat öncesi Ahmet Bey aranmalı."
            className={inputClass}
          />
          <span className="self-end text-[11px] text-muted-text">
            {notlar.length} / {NOT_SINIRI}
          </span>
        </label>
      </Card>

      <div className="flex justify-end gap-2">
        {d ? (
          <button type="button" onClick={() => router.back()} className={secondaryButtonClass}>
            Vazgeç
          </button>
        ) : (
          <button type="button" onClick={resetForm} className={secondaryButtonClass}>
            Temizle
          </button>
        )}
        <button type="submit" className={primaryButtonClass}>
          <Save size={13} />
          {d ? "Değişiklikleri Kaydet" : "Kaydet"}
        </button>
      </div>
    </form>
  );
}
