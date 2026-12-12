"use client";

import { useMemo, useState } from "react";
import { Save, Search, CircleCheck, CircleAlert, Loader2, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { mukellefler } from "@/lib/mock-data";
import { CURRENCY_OPTIONS } from "@/lib/document-modules";
import { ILLER, ULKELER, ilceler } from "@/lib/il-ilce";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "../tanimlar/shared";
import {
  gibKimlikMersisSorgula,
  numaraTipiVeGecerliligi,
  ORNEK_TCKN,
  ORNEK_VKN,
  type GibKimlikSonucu,
} from "@/lib/gib-kimlik-servisi";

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

export function CariEkle() {
  const store = useMukellefStore();
  const seed = useMemo(() => buildSeedCariRows(), []);
  const existingRows = store?.getExtraRows(CARI_LISTESI_STORE_KEY, seed) ?? seed;

  const [tcKimlikNo, setTcKimlikNo] = useState("");
  const [bireyselKurumsal, setBireyselKurumsal] = useState("Bireysel");
  const [kartTipi, setKartTipi] = useState(KART_TIPI_OPTIONS[0]);
  const [cariUnvan, setCariUnvan] = useState("");
  const [yetkiliIsim, setYetkiliIsim] = useState("");
  const [yetkiliSoyisim, setYetkiliSoyisim] = useState("");
  const [vergiDairesi, setVergiDairesi] = useState("");
  const [ePosta, setEPosta] = useState("");
  const [mersisNo, setMersisNo] = useState("");
  const [ticaretSicilNo, setTicaretSicilNo] = useState("");

  const [sorgulaniyor, setSorgulaniyor] = useState(false);
  const [sorguHata, setSorguHata] = useState("");
  const [sorguSonucu, setSorguSonucu] = useState<GibKimlikSonucu | null>(null);

  const [ulke, setUlke] = useState("Türkiye");
  const yurtDisi = ulke !== "Türkiye";
  const [il, setIl] = useState("");
  const [ilce, setIlce] = useState("");
  const [adres, setAdres] = useState("");
  const [postaKodu, setPostaKodu] = useState("");
  const [telefon, setTelefon] = useState("");
  const [fax, setFax] = useState("");
  const [gsm, setGsm] = useState("");

  const [bakiyeTarihi, setBakiyeTarihi] = useState(nowLocalInput());
  const [acilisBakiyesi, setAcilisBakiyesi] = useState("");
  const [paraBirimi, setParaBirimi] = useState(CURRENCY_OPTIONS[0]);
  const [bakiyeDurum, setBakiyeDurum] = useState(BAKIYE_DURUM_OPTIONS[0]);
  const [iskontoOrani, setIskontoOrani] = useState("");

  const cariKodu = useMemo(() => `2025${String(existingRows.length + 1).padStart(8, "0")}`, [existingRows.length]);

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
    const sonuc = await gibKimlikMersisSorgula(tcKimlikNo);
    setSorgulaniyor(false);

    if (!sonuc.ok) {
      setSorguHata(sonuc.hata);
      store?.pushToast(sonuc.hata, "destructive");
      return;
    }

    const data = sonuc.data;
    setSorguSonucu(data);
    setBireyselKurumsal(data.tip === "gercek" ? "Bireysel" : "Kurumsal");
    setCariUnvan(data.adSoyadVeyaUnvan);
    if (data.tip === "gercek") {
      const [isim, ...rest] = data.adSoyadVeyaUnvan.split(" ");
      setYetkiliIsim(isim ?? "");
      setYetkiliSoyisim(rest.join(" "));
    } else {
      setYetkiliIsim("");
      setYetkiliSoyisim("");
    }
    setVergiDairesi(data.vergiDairesi);
    // GİB'den gelen il/ilçe büyük harfli olabilir — listedeki yazımla eşleştir.
    const esit = (a: string, b: string) => a.toLocaleUpperCase("tr-TR") === b.toLocaleUpperCase("tr-TR");
    const bulunanIl = ILLER.find((x) => esit(x.ad, data.il))?.ad ?? data.il;
    setUlke("Türkiye");
    setIl(bulunanIl);
    setIlce(ilceler(bulunanIl).find((x) => esit(x, data.ilce)) ?? data.ilce);
    setAdres(data.adres);
    setMersisNo(data.mersisNo ?? "");
    setTicaretSicilNo(data.ticaretSicilNo ?? "");
    if (data.kayitliEPosta) setEPosta((prev) => prev || data.kayitliEPosta!);

    store?.pushToast(
      `Demo sorgusu tamamlandı: "${data.adSoyadVeyaUnvan}" (örnek/simüle veri, gerçek GİB kaydı değildir) — ${
        data.eFaturaMukellefi
          ? "e-Fatura kapsamında gösteriliyor, faturanızı e-Fatura olarak düzenleyin."
          : "e-Fatura mükellefi değil olarak gösteriliyor, e-Arşiv Fatura düzenlemeniz gerekir."
      } Kaydetmeden önce bilgileri gerçek kayıtla karşılaştırıp gerekirse düzeltin.`,
      "success",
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

    store?.addExtraRow(
      CARI_LISTESI_STORE_KEY,
      {
        __rowId: `cari-${Date.now()}`,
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
        "İskonto Oranı": iskontoOrani.trim() ? `%${iskontoOrani.trim()}` : "—",
        Adres: adres.trim() || "—",
        "Ülke": ulke,
        "İl": il.trim() || "—",
        "İlçe": ilce.trim() || "—",
        Telefon: telefon.trim() || "—",
        GSM: gsm.trim() || "—",
        "E-posta": ePosta.trim() || "—",
      },
      seed,
    );
    store?.pushToast("Cari kartı oluşturuldu.", "success");
    resetForm();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-3.5">
        <div>
          <h2 className="text-sm font-bold text-foreground">Genel Bilgiler</h2>
          <p className="text-xs text-muted-text">Bu alandan yeni bir cari kartı açabilirsiniz.</p>
        </div>
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>Demo/Simülasyon verisi:</strong> &quot;GİB&apos;den Sorgula&quot; girdiğiniz TCKN/VKN&apos;nin
            biçimini (kontrol basamağını) gerçek MERNİS/GİB algoritmasıyla doğrular; ancak dönen isim/unvan, adres,
            vergi dairesi ve MERSİS bilgileri <strong>gerçek bir GİB kaydı değildir</strong> — bu ortamda gerçek
            entegratör yetkilendirmesi (mali mühür/e-imza + API anahtarı) bulunmadığından gerçek kimlik verisine
            erişilemez. Faturaya işlemeden önce bilgileri mutlaka kontrol edip elle düzeltin.
          </span>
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
                <button type="button" onClick={sorgula} disabled={sorgulaniyor} className={`${primaryButtonClass} disabled:opacity-60`}>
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
              <span className="flex items-center gap-1.5 text-xs font-medium text-success">
                <CircleCheck size={13} />
                {sorguSonucu.tip === "tuzel" ? "Tüzel kişi" : "Gerçek kişi"} bulundu (demo verisi) —{" "}
                {sorguSonucu.eFaturaMukellefi ? "e-Fatura mükellefi" : "e-Arşiv Fatura kesilmeli"}
              </span>
            ) : (
              <span className="text-xs text-muted-text">
                GİB e-Beyan Entegratör servisinden (demo/mock) unvan, vergi dairesi ve MERSİS bilgisi çeker.
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Bireysel / Kurumsal</span>
            <select value={bireyselKurumsal} onChange={(e) => setBireyselKurumsal(e.target.value)} className={inputClass}>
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
            <input value={cariUnvan} onChange={(e) => setCariUnvan(e.target.value)} placeholder="Cari Ünvan" className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Cari Kodu</span>
            <input value={cariKodu} disabled className={`${inputClass} disabled:bg-muted-bg disabled:text-muted-text`} />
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
                <input value={il} onChange={(e) => setIl(e.target.value)} placeholder="Örn. Berlin" className={inputClass} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Bölge / İlçe</span>
                <input value={ilce} onChange={(e) => setIlce(e.target.value)} placeholder="İsteğe bağlı" className={inputClass} />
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
          <p className="text-xs text-muted-text">Açılacak cari karta, bir bakiye ekleyerek alacak veya borç kaydı yapabilirsiniz.</p>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Bakiye Tarihi</span>
            <input type="datetime-local" value={bakiyeTarihi} onChange={(e) => setBakiyeTarihi(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Açılış Bakiyesi</span>
            <input type="number" min={0} value={acilisBakiyesi} onChange={(e) => setAcilisBakiyesi(e.target.value)} className={inputClass} />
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
            Bu cariye özel bir varsayılan iskonto oranı tanımlayabilirsiniz — yeni fatura/teklif oluştururken bu
            cari seçildiğinde oran otomatik önerilir (LucaNetOne incelemesinde görülen müşteri bazlı iskonto
            alanının karşılığı).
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

      <div className="flex justify-end gap-2">
        <button type="button" onClick={resetForm} className={secondaryButtonClass}>
          Temizle
        </button>
        <button type="submit" className={primaryButtonClass}>
          <Save size={13} />
          Kaydet
        </button>
      </div>
    </form>
  );
}
