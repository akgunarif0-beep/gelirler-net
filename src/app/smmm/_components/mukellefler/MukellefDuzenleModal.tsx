"use client";

import { useState } from "react";
import { CircleAlert, CircleCheck, Loader2, Save, Search, TriangleAlert } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { useSmmmStore, type Mukellef } from "@/lib/smmm-store";
import {
  gibListeTarihiMetni,
  gibMukellefSorgula,
  gibSonucOzeti,
  numaraTipiVeGecerliligi,
  ORNEK_TCKN,
  ORNEK_VKN,
  type GibKimlikSonucu,
} from "@/lib/gib-kimlik-servisi";

const TUR_OPTIONS = ["Kurumlar Vergisi", "Gelir Vergisi"];
const DURUM_OPTIONS = ["Aktif", "Onay Bekliyor", "Pasif"];

const inputClass =
  "rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-[#0D9488]";

/**
 * Mükelleflerim > Düzenle modalı.
 *
 * "VKN/TCKN ile GİB'den Sorgula", sunucudaki GİB e-Fatura kayıtlı kullanıcı
 * listesinde arar (bkz. src/lib/gib-kimlik-servisi.ts). Kayıtlıysa ünvan ve
 * e-Fatura durumu gelir; vergi dairesi, adres ve MERSİS elle girilir.
 */
export function MukellefDuzenleModal({ mukellef, onClose }: { mukellef: Mukellef; onClose: () => void }) {
  const store = useSmmmStore();

  const [name, setName] = useState(mukellef.name);
  const [vkn, setVkn] = useState(mukellef.vkn);
  const [type, setType] = useState(mukellef.type);
  const [status, setStatus] = useState(mukellef.status);
  const [vergiDairesi, setVergiDairesi] = useState(mukellef.vergiDairesi);
  const [il, setIl] = useState(mukellef.il);
  const [ilce, setIlce] = useState(mukellef.ilce);
  const [adres, setAdres] = useState(mukellef.adres);
  const [ePosta, setEPosta] = useState(mukellef.ePosta);
  const [telefon, setTelefon] = useState(mukellef.telefon);
  const [mersisNo, setMersisNo] = useState(mukellef.mersisNo);
  const [ticaretSicilNo, setTicaretSicilNo] = useState(mukellef.ticaretSicilNo);

  const [sorgulaniyor, setSorgulaniyor] = useState(false);
  const [sorguHata, setSorguHata] = useState("");
  const [sorguSonucu, setSorguSonucu] = useState<GibKimlikSonucu | null>(null);

  const sorgula = async () => {
    const { tip, temiz } = numaraTipiVeGecerliligi(vkn);
    if (!temiz) {
      store?.pushToast("Lütfen bir VKN/TCKN giriniz.", "destructive");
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
    const sonuc = await gibMukellefSorgula(vkn);
    setSorgulaniyor(false);

    if (!sonuc.ok) {
      setSorguHata(sonuc.hata);
      store?.pushToast(sonuc.hata, "destructive");
      return;
    }

    const data = sonuc.data;
    setSorguSonucu(data);
    setType(data.tip === "tuzel" ? "Kurumlar Vergisi" : "Gelir Vergisi");
    if (data.kayitli && data.adSoyadVeyaUnvan) setName(data.adSoyadVeyaUnvan);
    store?.pushToast(
      data.kayitli ? `"${data.adSoyadVeyaUnvan}" — ${gibSonucOzeti(data)}` : gibSonucOzeti(data),
      data.kayitli ? "success" : "info",
    );
  };

  const kaydet = () => {
    if (!name.trim()) {
      store?.pushToast("Lütfen mükellef adı/unvanını giriniz.", "destructive");
      return;
    }
    store?.updateMukellef(mukellef.id, {
      name: name.trim(),
      vkn: vkn.trim(),
      type,
      status,
      vergiDairesi: vergiDairesi.trim(),
      il,
      ilce: ilce.trim(),
      adres: adres.trim(),
      ePosta: ePosta.trim(),
      telefon: telefon.trim(),
      mersisNo: mersisNo.trim(),
      ticaretSicilNo: ticaretSicilNo.trim(),
    });
    store?.pushToast("Mükellef bilgileri güncellendi.", "success");
    onClose();
  };

  return (
    <Modal title={`Mükellefi Düzenle — ${mukellef.name}`} onClose={onClose} maxWidth="max-w-2xl">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-2 rounded-lg bg-muted-bg px-3 py-2 text-[11px] text-muted-text">
          <CircleCheck size={13} className="mt-0.5 shrink-0 text-success" />
          <span>
            GİB&apos;den Sorgula, GİB&apos;in e-Fatura kayıtlı kullanıcı listesinden ünvanı ve e-Fatura durumunu
            getirir. Vergi dairesi, adres ve MERSİS bilgisi bu listede yoktur; elle girilir.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-foreground">VKN / TCKN</span>
            <div className="flex gap-2">
              <input
                value={vkn}
                onChange={(e) => setVkn(e.target.value)}
                placeholder={`Örn. ${ORNEK_VKN} veya ${ORNEK_TCKN}`}
                inputMode="numeric"
                className={`${inputClass} flex-1`}
              />
              <button
                type="button"
                onClick={sorgula}
                disabled={sorgulaniyor}
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0D9488] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B7A70] disabled:opacity-60"
              >
                {sorgulaniyor ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />}
                {sorgulaniyor ? "Sorgulanıyor..." : "GİB'den Sorgula"}
              </button>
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
            ) : null}
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Durum</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputClass}>
              {DURUM_OPTIONS.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-foreground">Ad Soyad / Unvan</span>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Mükellefiyet Türü</span>
            <select value={type} onChange={(e) => setType(e.target.value)} className={inputClass}>
              {TUR_OPTIONS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Vergi Dairesi</span>
            <input value={vergiDairesi} onChange={(e) => setVergiDairesi(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">MERSİS No</span>
            <input
              value={mersisNo}
              onChange={(e) => setMersisNo(e.target.value)}
              placeholder="Yalnızca kurumsal mükellefler için"
              className={inputClass}
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Ticaret Sicil No</span>
            <input value={ticaretSicilNo} onChange={(e) => setTicaretSicilNo(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">İl</span>
            <input value={il} onChange={(e) => setIl(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">İlçe</span>
            <input value={ilce} onChange={(e) => setIlce(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
            <span className="font-medium text-foreground">Adres</span>
            <textarea value={adres} onChange={(e) => setAdres(e.target.value)} rows={2} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">E-Posta</span>
            <input type="email" value={ePosta} onChange={(e) => setEPosta(e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Telefon</span>
            <input value={telefon} onChange={(e) => setTelefon(e.target.value)} className={inputClass} />
          </label>
        </div>

        <div className="mt-1 flex justify-end gap-2 border-t border-border pt-3.5">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:bg-muted-bg"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={kaydet}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#0D9488] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0B7A70]"
          >
            <Save size={13} />
            Kaydet
          </button>
        </div>
      </div>
    </Modal>
  );
}
