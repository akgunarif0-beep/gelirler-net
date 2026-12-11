"use client";

import { useState } from "react";
import { Check, FileSignature, ShieldCheck, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { VERGI_DAIRELERI } from "@/lib/vergi-daireleri";
import { cn } from "@/lib/utils";

/**
 * Ayarlar > E-Fatura Başvurusu — GİB e-Fatura mükellefiyeti açılışı için
 * özel entegratörlerin (İsNet e-dönüşüm portalı model alınmıştır, bkz.
 * edonusum.isnet.net.tr/isnet_portal/main.aspx) kullandığı başvuru formunun
 * alan yapısını (ürün seçimi, firma tipi, yetkili/kimlik bilgileri, KEP,
 * imza sertifikası türü) tekrarlar. Buradaki "E-imzam / Mali Mührüm var mı?"
 * alanı ayrıca eklendi — "Yok" işaretlenirse uygun fiyatlarla mali mühür/e-imza
 * edinme teklifi gösterilir.
 *
 * Demo/Simülasyon: form gönderildiğinde GİB'e veya İsNet'e gerçek bir başvuru
 * iletilmez; yalnızca bu mükellef oturumu için "başvuru gönderildi" olarak
 * işaretlenir (bkz. store.eFaturaBasvuru) ve dashboard'daki bildirim kartı
 * bu işaretten sonra kaybolur.
 */

const URUN_SECENEKLERI = [
  { key: "e-fatura-e-arsiv", label: "e-Fatura / e-Arşiv", zorunlu: true },
  { key: "e-irsaliye", label: "e-İrsaliye", zorunlu: false },
  { key: "e-mustahsil", label: "e-Müstahsil", zorunlu: false },
  { key: "e-smm", label: "e-SMM", zorunlu: false },
];

const IMZA_SERTIFIKASI_SECENEKLERI = [
  { value: "e-imza", label: "E-İmza ile imzalamak istiyorum", not: "Tüzel firmalar Mali Mühür seçeneğini kullanmalıdır." },
  { value: "mali-muhur", label: "Mali Mühür ile imzalamak istiyorum" },
  { value: "islak-imza", label: "Islak imzalı olarak kargo ile gönder" },
] as const;

const EDINME_SECENEKLERI = [
  { key: "mali-muhur-1yil", ad: "Mali Mühür (1 Yıl)", fiyat: "₺450" },
  { key: "e-imza-3yil", ad: "E-İmza (3 Yıl)", fiyat: "₺620" },
];

export function EFaturaBasvurusuTab() {
  const store = useMukellefStore();
  const kayitli = store?.eFaturaBasvuru;

  const [urunler, setUrunler] = useState<Set<string>>(new Set(["e-fatura-e-arsiv"]));
  const [firmaTipi, setFirmaTipi] = useState<"Tüzel" | "Şahıs">(kayitli?.firmaTipi ?? "Tüzel");
  const [firmaUnvani, setFirmaUnvani] = useState("");
  const [vergiDairesi, setVergiDairesi] = useState("");
  const [yetkiliAd, setYetkiliAd] = useState("");
  const [yetkiliSoyad, setYetkiliSoyad] = useState("");
  const [dogumTarihi, setDogumTarihi] = useState("");
  const [maviKimlik, setMaviKimlik] = useState(false);
  const [tcKimlikNo, setTcKimlikNo] = useState("");
  const [kepAdresi, setKepAdresi] = useState("");
  const [imzaSertifikasiTuru, setImzaSertifikasiTuru] = useState<(typeof IMZA_SERTIFIKASI_SECENEKLERI)[number]["value"]>("mali-muhur");
  const [imzaDurumu, setImzaDurumu] = useState<"var" | "yok" | null>(kayitli?.imzaDurumu ?? null);

  const toggleUrun = (key: string) => {
    if (key === "e-fatura-e-arsiv") return; // zorunlu, kapatılamaz
    setUrunler((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const eksikAlanVar =
    !firmaUnvani.trim() || !vergiDairesi.trim() || !yetkiliAd.trim() || !yetkiliSoyad.trim() ||
    !tcKimlikNo.trim() || !kepAdresi.trim() || !imzaDurumu;

  const talepOlustur = (ad: string) => {
    store?.pushToast(`"${ad}" talebiniz alındı — ekibimiz sizinle iletişime geçecek (demo).`, "success");
  };

  const gonder = (e: React.FormEvent) => {
    e.preventDefault();
    if (eksikAlanVar) {
      store?.pushToast("Lütfen tüm zorunlu alanları doldurun.", "destructive");
      return;
    }
    store?.setEFaturaBasvuru({ gonderildi: true, firmaTipi, imzaDurumu });
    store?.pushToast(
      "E-Fatura başvurunuz (demo) alındı — GİB'e gerçek bir başvuru iletilmedi. Gerçek bir özel entegratör hesabınız olduğunda bu form gerçek başvuru servisiyle değiştirilebilir.",
      "success",
    );
  };

  return (
    <form onSubmit={gonder} className="flex flex-col gap-4 pb-4">
      <Card className="flex items-start gap-2.5 border-amber-300 bg-amber-50 text-amber-900">
        <TriangleAlert size={16} className="mt-0.5 shrink-0" />
        <div className="text-xs leading-relaxed">
          <strong>Demo/Simülasyon:</strong> Bu form, İsNet e-dönüşüm başvuru portalının (
          edonusum.isnet.net.tr/isnet_portal) alan yapısını model alır, ancak{" "}
          <strong>GİB&apos;e veya İsNet&apos;e gerçek bir e-Fatura mükellefiyeti başvurusu iletmez.</strong>{" "}
          Gönder&apos;e bastığınızda yalnızca bu mükellef oturumu için &quot;başvuru gönderildi&quot; olarak
          işaretlenir.
        </div>
      </Card>

      {kayitli?.gonderildi ? (
        <p className="flex items-center gap-2 rounded-lg bg-success-bg px-3 py-2 text-xs font-medium text-success-text">
          <Check size={14} className="shrink-0" />
          E-Fatura başvurunuz (demo) daha önce gönderildi. Aşağıdan bilgilerinizi güncelleyip yeniden
          gönderebilirsiniz.
        </p>
      ) : null}

      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <FileSignature size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">Satın Alınmak İstenen Ürünler</h3>
            <p className="text-xs text-muted-text">GİB e-Belge sisteminde hangi belge türlerini açmak istiyorsunuz?</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {URUN_SECENEKLERI.map((u) => (
            <label
              key={u.key}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                urunler.has(u.key) ? "border-primary bg-[#EFF6FF] text-primary" : "border-border bg-background text-foreground/70",
                u.zorunlu && "cursor-not-allowed opacity-90",
              )}
            >
              <input
                type="checkbox"
                checked={urunler.has(u.key)}
                onChange={() => toggleUrun(u.key)}
                disabled={u.zorunlu}
                className="h-3.5 w-3.5"
              />
              {u.label}
              {u.zorunlu ? <span className="text-[10px] text-muted-text">(zorunlu)</span> : null}
            </label>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <h3 className="text-sm font-bold text-foreground">Firma Bilgileri</h3>
        <div className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Firma Tipi</span>
          <div className="grid grid-cols-2 gap-2 sm:w-64">
            {(["Tüzel", "Şahıs"] as const).map((t) => (
              <label
                key={t}
                className={cn(
                  "flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                  firmaTipi === t ? "border-primary bg-[#EFF6FF] text-primary" : "border-border bg-background text-foreground/70",
                )}
              >
                <input type="radio" name="firmaTipi" checked={firmaTipi === t} onChange={() => setFirmaTipi(t)} className="sr-only" />
                {t}
              </label>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">{firmaTipi === "Tüzel" ? "Firma Unvanı" : "Ad Soyad (Şahıs)"}</span>
            <input
              value={firmaUnvani}
              onChange={(e) => setFirmaUnvani(e.target.value)}
              placeholder={firmaTipi === "Tüzel" ? "Örn. Yıldız Tekstil Ltd. Şti." : "Örn. Ahmet Yıldız"}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Vergi Dairesi</span>
            <input
              list="vergi-daireleri"
              value={vergiDairesi}
              onChange={(e) => setVergiDairesi(e.target.value)}
              placeholder="Yazmaya başlayın..."
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <datalist id="vergi-daireleri">
              {VERGI_DAIRELERI.map((v) => (
                <option key={v} value={v} />
              ))}
            </datalist>
          </label>
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <h3 className="text-sm font-bold text-foreground">Yetkili / Aktivasyon Bilgileri</h3>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Ad</span>
            <input
              value={yetkiliAd}
              onChange={(e) => setYetkiliAd(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Soyad</span>
            <input
              value={yetkiliSoyad}
              onChange={(e) => setYetkiliSoyad(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Doğum Tarihi</span>
            <input
              type="date"
              value={dogumTarihi}
              onChange={(e) => setDogumTarihi(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">TC Kimlik No</span>
            <input
              value={tcKimlikNo}
              onChange={(e) => setTcKimlikNo(e.target.value.replace(/\D/g, "").slice(0, 11))}
              inputMode="numeric"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-xs font-medium text-foreground/80">
          <input type="checkbox" checked={maviKimlik} onChange={(e) => setMaviKimlik(e.target.checked)} className="h-3.5 w-3.5" />
          Mavi Kimlik Kartına Sahibim
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-foreground">Kep Adresi</span>
          <input
            value={kepAdresi}
            onChange={(e) => setKepAdresi(e.target.value)}
            placeholder="ornek@hs01.kep.tr"
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <h3 className="text-sm font-bold text-foreground">İmza Sertifikası Türü</h3>
        <div className="flex flex-col gap-2">
          {IMZA_SERTIFIKASI_SECENEKLERI.map((s) => (
            <label
              key={s.value}
              className={cn(
                "flex cursor-pointer flex-col gap-0.5 rounded-lg border px-3 py-2.5 text-sm transition-colors",
                imzaSertifikasiTuru === s.value ? "border-primary bg-[#EFF6FF]" : "border-border bg-background",
              )}
            >
              <span className="flex items-center gap-2 font-semibold text-foreground">
                <input
                  type="radio"
                  name="imzaSertifikasiTuru"
                  checked={imzaSertifikasiTuru === s.value}
                  onChange={() => setImzaSertifikasiTuru(s.value)}
                />
                {s.label}
              </span>
              {"not" in s && s.not ? <span className="ml-5 text-[11px] text-muted-text">{s.not}</span> : null}
            </label>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <ShieldCheck size={16} />
          </div>
          <h3 className="text-sm font-bold text-foreground">E-imzanız veya mali mührünüz var mı?</h3>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:w-64">
          {(["var", "yok"] as const).map((v) => (
            <label
              key={v}
              className={cn(
                "flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors",
                imzaDurumu === v ? "border-primary bg-[#EFF6FF] text-primary" : "border-border bg-background text-foreground/70",
              )}
            >
              <input type="radio" name="imzaDurumu" checked={imzaDurumu === v} onChange={() => setImzaDurumu(v)} className="sr-only" />
              {v === "var" ? "Var" : "Yok"}
            </label>
          ))}
        </div>

        {imzaDurumu === "yok" ? (
          <div className="flex flex-col gap-2.5 rounded-lg border border-primary/30 bg-[#EFF6FF] p-3.5">
            <p className="text-xs font-semibold text-primary">
              Mali mühür veya e-imzanız yok mu? Uygun fiyatlarla hemen edinin:
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {EDINME_SECENEKLERI.map((o) => (
                <div key={o.key} className="flex items-center justify-between rounded-lg border border-border bg-card px-3 py-2.5">
                  <div>
                    <div className="text-xs font-bold text-foreground">{o.ad}</div>
                    <div className="text-sm font-bold text-primary">{o.fiyat}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => talepOlustur(o.ad)}
                    className="rounded-lg bg-primary px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#1B3696]"
                  >
                    Talep Oluştur (Demo)
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Card>

      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <button
          type="submit"
          className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Check size={14} />
          Başvuruyu Gönder (Demo)
        </button>
      </div>
    </form>
  );
}
