"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Loader2, Plus, RefreshCw, Trash2, UploadCloud } from "lucide-react";
import { tcmbKurlariniGetir } from "@/app/actions/doviz-kuru";
import { tcmbKurlariniBirlestir } from "@/lib/doviz-kuru-yardimci";
import { Card } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { useMukellefStore, type DovizKuru } from "@/lib/mukellef-store";
import { KDV_OPTIONS } from "@/lib/document-modules";
import { logoKucult } from "@/lib/logo";
import { IcerikSifirlaBolumu } from "./IcerikSifirla";
import { WhatsAppAyarlariBolumu } from "./WhatsAppAyarlari";

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        {description ? <p className="text-xs text-muted-text">{description}</p> : null}
      </div>
      <div className="flex flex-col gap-3">{children}</div>
    </Card>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-border bg-background px-3.5 py-2.5">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {hint ? <span className="text-xs text-muted-text">{hint}</span> : null}
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

const DEFAULT_KURLAR: DovizKuru[] = [
  { id: "k1", birim: "USD", kur: "34,18", tarih: "22.09.2026" },
  { id: "k2", birim: "EUR", kur: "37,42", tarih: "22.09.2026" },
  { id: "k3", birim: "GBP", kur: "43,60", tarih: "22.09.2026" },
];

const WIDGET_COLORS = ["#1E40AF", "#059669", "#B45309", "#DC2626", "#7C3AED"];

export function GenelAyarlar() {
  const store = useMukellefStore();
  const kayitli = store?.genelAyarlar;

  // Not: demo varsayılanı kasıtlı olarak kurgusal bir e-posta — önceki
  // sürümde burada geliştiricinin gerçek kişisel e-postası sabitlenmişti.
  const [contactName, setContactName] = useState(kayitli?.contactName ?? "Arif Akgün");
  const [contactEmail, setContactEmail] = useState(kayitli?.contactEmail ?? "arif@ornekisletme.com");
  const [contactPhone, setContactPhone] = useState(kayitli?.contactPhone ?? "0532 000 00 00");
  const [dil, setDil] = useState(kayitli?.dil ?? "Türkçe");
  const [saatDilimi, setSaatDilimi] = useState(kayitli?.saatDilimi ?? "(GMT+03:00) İstanbul");
  const [paraBirimi, setParaBirimi] = useState(kayitli?.paraBirimi ?? "TRY (₺)");

  const [stokTakibi, setStokTakibi] = useState(kayitli?.stokTakibi ?? true);
  const [negatifStok, setNegatifStok] = useState(kayitli?.negatifStok ?? false);
  const [kritikUyari, setKritikUyari] = useState(kayitli?.kritikUyari ?? true);
  const [kritikEsik, setKritikEsik] = useState(kayitli?.kritikEsik ?? "10");
  const [barkodGoster, setBarkodGoster] = useState(kayitli?.barkodGoster ?? true);

  const [uretimAktif, setUretimAktif] = useState(kayitli?.uretimAktif ?? false);
  const [receteKullan, setReceteKullan] = useState(kayitli?.receteKullan ?? false);
  const [uretimOtoNo, setUretimOtoNo] = useState(kayitli?.uretimOtoNo ?? true);

  const [rezervAktif, setRezervAktif] = useState(kayitli?.rezervAktif ?? true);
  const [rezervSuresi, setRezervSuresi] = useState(kayitli?.rezervSuresi ?? "3");
  const [rezervOtoIptal, setRezervOtoIptal] = useState(kayitli?.rezervOtoIptal ?? true);

  const [maliyetYontemi, setMaliyetYontemi] = useState(kayitli?.maliyetYontemi ?? "Ağırlıklı Ortalama");
  const [lotTakibi, setLotTakibi] = useState(kayitli?.lotTakibi ?? false);
  const [sktTakibi, setSktTakibi] = useState(kayitli?.sktTakibi ?? false);

  const [kurlar, setKurlar] = useState<DovizKuru[]>(kayitli?.kurlar ?? DEFAULT_KURLAR);
  const [yeniBirim, setYeniBirim] = useState("USD");
  const [yeniKur, setYeniKur] = useState("");
  const [otoKurGuncelle, setOtoKurGuncelle] = useState(kayitli?.otoKurGuncelle ?? true);
  const [kurDurum, setKurDurum] = useState<{ yukleniyor: boolean; mesaj: string; hata: boolean; kodlar: string[] }>({
    yukleniyor: false,
    mesaj: "",
    hata: false,
    kodlar: [],
  });

  /** TCMB'den kurları çekip listeyi günceller ve hemen kaydeder (form "kaydet" beklemez). */
  const tcmbGuncelle = useCallback(
    async (sessiz = false) => {
      setKurDurum((d) => ({ ...d, yukleniyor: true, mesaj: "", hata: false }));
      const sonuc = await tcmbKurlariniGetir();
      if (!sonuc.ok) {
        setKurDurum((d) => ({ ...d, yukleniyor: false, mesaj: sonuc.hata, hata: true }));
        if (!sessiz) store?.pushToast(sonuc.hata, "destructive");
        return;
      }
      const { bulten } = sonuc;
      const yeni = tcmbKurlariniBirlestir(kurlar, bulten);
      setKurlar(yeni);
      store?.setGenelAyarlar({ kurlar: yeni });
      setKurDurum({
        yukleniyor: false,
        hata: false,
        mesaj: `TCMB ${bulten.tarih} tarihli bülten (No ${bulten.bultenNo}) — faturalarda döviz alış kuru kullanılır.`,
        kodlar: bulten.kurlar.map((k) => k.kod),
      });
      if (!sessiz) store?.pushToast("Kurlar TCMB'den güncellendi.", "success");
    },
    [store, kurlar],
  );
  const otoCalisti = useRef(false);
  useEffect(() => {
    if (!otoKurGuncelle || otoCalisti.current) return;
    otoCalisti.current = true;
    // Sayfa açılınca bir kez TCMB'den güncelle (sunucu sonucu 30 dk önbellekte tutar).
    const t = setTimeout(() => void tcmbGuncelle(true), 0);
    return () => clearTimeout(t);
  }, [otoKurGuncelle, tcmbGuncelle]);

  const [destekAktif, setDestekAktif] = useState(kayitli?.destekAktif ?? true);
  const [widgetRenk, setWidgetRenk] = useState(kayitli?.widgetRenk ?? WIDGET_COLORS[0]);
  const [mesaiDisiMesaj, setMesaiDisiMesaj] = useState(kayitli?.mesaiDisiMesaj ?? true);

  const [erisimIzinleri, setErisimIzinleri] = useState<Record<string, boolean>>(
    kayitli?.erisimIzinleri ?? {
      "Yönetici:Finansal Veriler": true,
      "Yönetici:Stok Verileri": true,
      "Yönetici:Müşteri Verileri": true,
      "Yönetici:Raporlar": true,
      "Muhasebeci:Finansal Veriler": true,
      "Muhasebeci:Stok Verileri": true,
      "Muhasebeci:Müşteri Verileri": true,
      "Muhasebeci:Raporlar": true,
      "Personel:Finansal Veriler": false,
      "Personel:Stok Verileri": true,
      "Personel:Müşteri Verileri": false,
      "Personel:Raporlar": false,
    },
  );

  const [varsayilanKdv, setVarsayilanKdv] = useState(kayitli?.varsayilanKdv ?? "%20");
  const [giderKategoriZorunlu, setGiderKategoriZorunlu] = useState(kayitli?.giderKategoriZorunlu ?? false);
  const [otoMuhasebeFisi, setOtoMuhasebeFisi] = useState(kayitli?.otoMuhasebeFisi ?? true);

  const [logoName, setLogoName] = useState<string | null>(kayitli?.logoName ?? null);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(kayitli?.logoDataUrl ?? null);

  const logoYukle = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      store?.pushToast("Lütfen bir resim dosyası seçin (PNG, JPG, SVG).", "destructive");
      return;
    }
    try {
      const url = await logoKucult(file);
      setLogoDataUrl(url);
      setLogoName(file.name);
      setDirty(true);
    } catch {
      store?.pushToast("Logo okunamadı. Lütfen başka bir dosya deneyin.", "destructive");
    }
  };
  const [bakimModu, setBakimModu] = useState(kayitli?.bakimModu ?? false);
  const [tarihFormati, setTarihFormati] = useState(kayitli?.tarihFormati ?? "gg.aa.yyyy");

  const [maliMusavirGonderim, setMaliMusavirGonderim] = useState(kayitli?.maliMusavirGonderim ?? false);
  const [gonderimSikligi, setGonderimSikligi] = useState(kayitli?.gonderimSikligi ?? "Aylık");
  const [maliMusavirEposta, setMaliMusavirEposta] = useState(kayitli?.maliMusavirEposta ?? "");

  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const touch = <T,>(setter: (v: T) => void) => (v: T) => {
    setter(v);
    setDirty(true);
  };

  const addKur = () => {
    if (!yeniKur.trim()) return;
    setKurlar((prev) => [
      {
        id: `k-${Date.now()}`,
        birim: yeniBirim,
        kur: yeniKur.trim(),
        tarih: new Date().toLocaleDateString("tr-TR"),
        kaynak: "Manuel",
      },
      ...prev.filter((k) => k.birim !== yeniBirim),
    ]);
    setYeniKur("");
    setDirty(true);
  };

  const removeKur = (id: string) => {
    setKurlar((prev) => prev.filter((k) => k.id !== id));
    setDirty(true);
  };

  const toggleIzin = (key: string) => {
    setErisimIzinleri((prev) => ({ ...prev, [key]: !prev[key] }));
    setDirty(true);
  };

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setTimeout(() => {
      store?.setGenelAyarlar({
        contactName,
        contactEmail,
        contactPhone,
        dil,
        saatDilimi,
        paraBirimi,
        stokTakibi,
        negatifStok,
        kritikUyari,
        kritikEsik,
        barkodGoster,
        uretimAktif,
        receteKullan,
        uretimOtoNo,
        rezervAktif,
        rezervSuresi,
        rezervOtoIptal,
        maliyetYontemi,
        lotTakibi,
        sktTakibi,
        kurlar,
        otoKurGuncelle,
        destekAktif,
        widgetRenk,
        mesaiDisiMesaj,
        erisimIzinleri,
        varsayilanKdv,
        giderKategoriZorunlu,
        otoMuhasebeFisi,
        logoName,
        logoDataUrl,
        bakimModu,
        tarihFormati,
        maliMusavirGonderim,
        gonderimSikligi,
        maliMusavirEposta,
      });
      setSaving(false);
      setDirty(false);
      store?.pushToast("Genel ayarlar kaydedildi.", "success");
    }, 450);
  };

  return (
    <>
    <form onSubmit={save} className="flex flex-col gap-4 pb-4">
      <Section title="Genel Ayarlar" description="Yetkili iletişim bilgileri, dil ve para birimi tercihleri.">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <TextField label="Yetkili Ad Soyad" value={contactName} onChange={touch(setContactName)} />
          <TextField label="İletişim E-postası" value={contactEmail} onChange={touch(setContactEmail)} />
          <TextField label="Telefon" value={contactPhone} onChange={touch(setContactPhone)} />
          <SelectField label="Dil" value={dil} onChange={touch(setDil)} options={["Türkçe", "English"]} />
          <SelectField
            label="Saat Dilimi"
            value={saatDilimi}
            onChange={touch(setSaatDilimi)}
            options={["(GMT+03:00) İstanbul", "(GMT+00:00) Londra", "(GMT+01:00) Berlin"]}
          />
          <SelectField
            label="Para Birimi"
            value={paraBirimi}
            onChange={touch(setParaBirimi)}
            options={["TRY (₺)", "USD ($)", "EUR (€)"]}
          />
        </div>
      </Section>

      <Section title="Stok Görünüm Ayarları" description="Stok modülünün liste ve uyarı davranışları.">
        <ToggleRow label="Stok Takibini Aktif Et" checked={stokTakibi} onChange={() => touch(setStokTakibi)(!stokTakibi)} />
        <ToggleRow label="Negatif Stoka İzin Ver" checked={negatifStok} onChange={() => touch(setNegatifStok)(!negatifStok)} />
        <ToggleRow label="Kritik Stok Uyarısı Göster" checked={kritikUyari} onChange={() => touch(setKritikUyari)(!kritikUyari)} />
        {kritikUyari ? (
          <div className="max-w-[220px]">
            <TextField label="Kritik Stok Eşiği (adet)" value={kritikEsik} onChange={touch(setKritikEsik)} type="number" />
          </div>
        ) : null}
        <ToggleRow label="Barkod Sütununu Göster" checked={barkodGoster} onChange={() => touch(setBarkodGoster)(!barkodGoster)} />
      </Section>

      <Section title="Üretim Ayarları" description="Üretim emri ve reçete (BOM) kullanımı.">
        <ToggleRow label="Üretim Modülünü Aktif Et" checked={uretimAktif} onChange={() => touch(setUretimAktif)(!uretimAktif)} />
        <ToggleRow label="Reçete (BOM) Kullan" checked={receteKullan} onChange={() => touch(setReceteKullan)(!receteKullan)} />
        <ToggleRow
          label="Üretim Emri Otomatik Numaralandırma"
          checked={uretimOtoNo}
          onChange={() => touch(setUretimOtoNo)(!uretimOtoNo)}
        />
      </Section>

      <Section title="Stok Rezerv Ayarları" description="Sipariş onayında stok rezervasyonu kuralları.">
        <ToggleRow
          label="Sipariş Onayında Stok Rezerve Et"
          checked={rezervAktif}
          onChange={() => touch(setRezervAktif)(!rezervAktif)}
        />
        {rezervAktif ? (
          <div className="max-w-[220px]">
            <TextField label="Rezervasyon Süresi (gün)" value={rezervSuresi} onChange={touch(setRezervSuresi)} type="number" />
          </div>
        ) : null}
        <ToggleRow
          label="Rezerv Süresi Dolunca Otomatik İptal Et"
          checked={rezervOtoIptal}
          onChange={() => touch(setRezervOtoIptal)(!rezervOtoIptal)}
        />
      </Section>

      <Section title="Maliyet ve Lot Ayarları" description="Stok maliyetlendirme yöntemi ve lot/SKT takibi.">
        <div className="max-w-[280px]">
          <SelectField
            label="Maliyet Yöntemi"
            value={maliyetYontemi}
            onChange={touch(setMaliyetYontemi)}
            options={["FIFO", "LIFO", "Ağırlıklı Ortalama"]}
          />
        </div>
        <ToggleRow label="Lot/Seri Takibi Yap" checked={lotTakibi} onChange={() => touch(setLotTakibi)(!lotTakibi)} />
        <ToggleRow label="Son Kullanma Tarihi Takibi" checked={sktTakibi} onChange={() => touch(setSktTakibi)(!sktTakibi)} />
      </Section>

      <Section
        title="Döviz Kuru Ayarları"
        description="Kurlar TCMB'nin günlük gösterge kurlarından otomatik alınır; isterseniz manuel kur da girebilirsiniz."
      >
        <ToggleRow
          label="Kurları TCMB'den Otomatik Güncelle"
          checked={otoKurGuncelle}
          onChange={() => {
            const yeni = !otoKurGuncelle;
            touch(setOtoKurGuncelle)(yeni);
            store?.setGenelAyarlar({ otoKurGuncelle: yeni });
            if (yeni) void tcmbGuncelle();
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void tcmbGuncelle()}
            disabled={kurDurum.yukleniyor}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {kurDurum.yukleniyor ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
            TCMB&apos;den Şimdi Güncelle
          </button>
          {kurDurum.mesaj ? (
            <span className={`text-xs ${kurDurum.hata ? "text-destructive-text" : "text-muted-text"}`}>{kurDurum.mesaj}</span>
          ) : null}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-28">
            <SelectField
              label="Para Birimi"
              value={yeniBirim}
              onChange={setYeniBirim}
              options={kurDurum.kodlar.length ? kurDurum.kodlar : ["USD", "EUR", "GBP", "CHF", "JPY", "SAR", "RUB", "CNY"]}
            />
          </div>
          <div className="w-32">
            <TextField label="Kur" value={yeniKur} onChange={setYeniKur} />
          </div>
          <button
            type="button"
            onClick={addKur}
            className="flex h-[38px] items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696]"
          >
            <Plus size={13} />
            Ekle
          </button>
        </div>
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="px-3 py-2">Birim</th>
                <th className="px-3 py-2">Döviz Alış</th>
                <th className="px-3 py-2">Döviz Satış</th>
                <th className="px-3 py-2">Kaynak</th>
                <th className="px-3 py-2">Güncelleme Tarihi</th>
                <th className="px-3 py-2 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody>
              {kurlar.map((k) => (
                <tr key={k.id} className="border-t border-border">
                  <td className="px-3 py-2 font-medium text-foreground">{k.birim}</td>
                  <td className="px-3 py-2">{k.kur}</td>
                  <td className="px-3 py-2">{k.satis ?? "—"}</td>
                  <td className="px-3 py-2 text-xs text-muted-text">{k.kaynak ?? "Manuel"}</td>
                  <td className="px-3 py-2 text-muted-text">{k.tarih}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeKur(k.id)}
                      aria-label={`${k.birim} kurunu sil`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-muted-text hover:bg-destructive-bg hover:text-destructive-text"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Canlı Destek Ayarları" description="Panel içi canlı destek widget'ı.">
        <ToggleRow
          label="Canlı Destek Widget'ını Aktif Et"
          checked={destekAktif}
          onChange={() => touch(setDestekAktif)(!destekAktif)}
        />
        {destekAktif ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-foreground">Widget Rengi</span>
            <div className="flex gap-2">
              {WIDGET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Renk ${c}`}
                  onClick={() => touch(setWidgetRenk)(c)}
                  className="h-7 w-7 rounded-full ring-offset-2 transition-shadow"
                  style={{ background: c, boxShadow: widgetRenk === c ? `0 0 0 2px ${c}` : "none" }}
                />
              ))}
            </div>
          </div>
        ) : null}
        <ToggleRow
          label="Mesai Dışında Mesaj Bırakmaya İzin Ver"
          checked={mesaiDisiMesaj}
          onChange={() => touch(setMesaiDisiMesaj)(!mesaiDisiMesaj)}
        />
      </Section>

      <Section title="Veri Erişim İzni" description="Rol bazında hangi veri kategorilerine erişilebileceğini belirleyin.">
        <div className="overflow-hidden rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted-bg text-left text-xs font-semibold text-muted-text">
                <th className="px-3 py-2">Rol</th>
                {["Finansal Veriler", "Stok Verileri", "Müşteri Verileri", "Raporlar"].map((c) => (
                  <th key={c} className="px-3 py-2 text-center">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {["Yönetici", "Muhasebeci", "Personel"].map((rol) => (
                <tr key={rol} className="border-t border-border">
                  <td className="px-3 py-2 font-medium text-foreground">{rol}</td>
                  {["Finansal Veriler", "Stok Verileri", "Müşteri Verileri", "Raporlar"].map((c) => {
                    const key = `${rol}:${c}`;
                    return (
                      <td key={c} className="px-3 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={!!erisimIzinleri[key]}
                          onChange={() => toggleIzin(key)}
                          className="h-4 w-4 accent-primary"
                          aria-label={key}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Finansal Veriler" description="KDV ve muhasebe fişi varsayılanları.">
        <div className="max-w-[220px]">
          <SelectField
            label="Varsayılan KDV Oranı"
            value={varsayilanKdv}
            onChange={touch(setVarsayilanKdv)}
            options={KDV_OPTIONS.map((k) => k.label)}
          />
        </div>
        <ToggleRow
          label="Gider Kategorisi Seçimini Zorunlu Kıl"
          checked={giderKategoriZorunlu}
          onChange={() => touch(setGiderKategoriZorunlu)(!giderKategoriZorunlu)}
        />
        <ToggleRow
          label="Faturadan Otomatik Muhasebe Fişi Oluştur"
          checked={otoMuhasebeFisi}
          onChange={() => touch(setOtoMuhasebeFisi)(!otoMuhasebeFisi)}
        />
      </Section>

      <Section title="Diğer Ayarlar" description="Logo, bakım modu ve tarih biçimi.">
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-foreground">Firma Logosu</span>
          <label className="flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-dashed border-border bg-background px-3.5 py-2.5 text-xs font-semibold text-muted-text hover:border-primary hover:text-primary">
            <UploadCloud size={14} />
            {logoName ?? "Logo yükle (.png, .jpg, .svg)"}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => {
                void logoYukle(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
          {logoDataUrl ? (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logoDataUrl} alt="Firma logosu" className="h-12 max-w-[180px] rounded border border-border bg-white object-contain p-1" />
              <button
                type="button"
                onClick={() => {
                  setLogoDataUrl(null);
                  setLogoName(null);
                  setDirty(true);
                }}
                className="text-xs font-semibold text-destructive-text hover:underline"
              >
                Logoyu kaldır
              </button>
            </div>
          ) : null}
          <span className="text-[11px] text-muted-text">Logo, teklif ve belge çıktılarının sol üst köşesinde kullanılır.</span>
        </div>
        <ToggleRow
          label="Bakım Modunu Aktif Et"
          hint="Aktif olduğunda kullanıcılar giriş yapamaz, yalnızca yöneticiler erişebilir."
          checked={bakimModu}
          onChange={() => touch(setBakimModu)(!bakimModu)}
        />
        <div className="max-w-[220px]">
          <SelectField
            label="Tarih Formatı"
            value={tarihFormati}
            onChange={touch(setTarihFormati)}
            options={["gg.aa.yyyy", "yyyy-aa-gg", "aa/gg/yyyy"]}
          />
        </div>
      </Section>

      <Section title="Otomatik Mali Müşavir Gönderimi" description="Belgelerin mali müşavire periyodik gönderimi.">
        <ToggleRow
          label="Otomatik Gönderimi Aktif Et"
          checked={maliMusavirGonderim}
          onChange={() => touch(setMaliMusavirGonderim)(!maliMusavirGonderim)}
        />
        {maliMusavirGonderim ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <SelectField
              label="Gönderim Sıklığı"
              value={gonderimSikligi}
              onChange={touch(setGonderimSikligi)}
              options={["Haftalık", "Aylık"]}
            />
            <TextField label="Mali Müşavir E-postası" value={maliMusavirEposta} onChange={touch(setMaliMusavirEposta)} />
          </div>
        ) : null}
      </Section>

      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <button
          type="submit"
          disabled={saving || !dirty}
          className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            "Kaydediliyor..."
          ) : (
            <>
              <Check size={14} />
              Tüm Ayarları Kaydet
            </>
          )}
        </button>
        {!dirty && !saving ? <span className="text-xs text-muted-text">Tüm değişiklikler kaydedildi.</span> : null}
      </div>
    </form>
    <WhatsAppAyarlariBolumu />
    <IcerikSifirlaBolumu />
    </>
  );
}
