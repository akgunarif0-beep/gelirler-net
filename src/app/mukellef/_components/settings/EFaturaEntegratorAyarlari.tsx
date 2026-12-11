"use client";

import { useState } from "react";
import { Check, Loader2, PlugZap, RefreshCw, TriangleAlert } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useMukellefStore } from "@/lib/mukellef-store";
import { ENTEGRASYON_OPTIONS } from "@/lib/document-modules";

/** Fatura oluşturma ekranındaki "E-Fatura Gönder" akışının hangi
 * entegratöre gittiğini belirler (bkz. src/lib/isnet-efatura-servisi.ts —
 * İsNet'in gerçek InvoiceService SOAP servisini model alır). Burada
 * seçilen/kaydedilen ayar `store.eFaturaEntegrator` içinde saklanır.
 *
 * Her sağlayıcının gerçek kimlik doğrulama modeli farklıdır — bu form
 * seçilen sağlayıcıya göre doğru alan grubunu gösterir:
 *  - İsnet/Uyumsoft/Foriba/Mikro/GİB Portalı: IP-VKN beyaz listesi (gerçek
 *    İsNet InvoiceService SOAP servisinde kullanıcı adı/şifre veya API
 *    anahtarı YOKTUR — kimlik doğrulama, çağrıyı yapan sunucunun IP
 *    adresinin firma VKN'sine karşı güvenlik duvarında beyaz listeye
 *    alınmasıyla yapılır).
 *  - Park Entegrasyon / izibiz: kullanıcı adı + şifre → Bearer accessToken.
 *  - Hızlı Teknoloji (e-Connect): ApiKey + şifrelenmiş kullanıcı adı/şifre
 *    (UtilEncrypt → Login akışı).
 *  - Luca (TÜRMOB üyeleri için e-Fatura API): T.C. Kimlik No + şifre →
 *    Bearer token + yetkili firma listesi (POST api/Account/Login).
 *
 * Hiçbir seçenekte gerçek bir ağ çağrısı yapılmaz; bu tamamen demo/
 * simülasyon amaçlı bir ekrandır. */

type AuthTipi = "ip-vkn" | "kullanici-sifre" | "apikey-kullanici-sifre" | "tckn-sifre";

const SAGLAYICI_AUTH_TIPI: Record<string, AuthTipi> = {
  "İsnet": "ip-vkn",
  "Uyumsoft": "ip-vkn",
  "Foriba": "ip-vkn",
  "Mikro": "ip-vkn",
  "GİB Portalı (e-Belge)": "ip-vkn",
  "Park Entegrasyon": "kullanici-sifre",
  "izibiz": "kullanici-sifre",
  "Hızlı Teknoloji (e-Connect)": "apikey-kullanici-sifre",
  Luca: "tckn-sifre",
};

const AUTH_ACIKLAMA: Record<AuthTipi, string> = {
  "ip-vkn":
    "Bu sağlayıcıda kullanıcı adı/şifre veya API anahtarı yoktur — kimlik doğrulama, sunucunuzun IP adresinin firma VKN'nize karşı sağlayıcının güvenlik duvarında beyaz listeye alınmasıyla (IP-VKN eşleştirmesi) yapılır.",
  "kullanici-sifre": "Bu sağlayıcıda kimlik doğrulama, kullanıcı adı ve şifre ile alınan bir Bearer erişim jetonu (accessToken) üzerinden yapılır.",
  "apikey-kullanici-sifre":
    "Bu sağlayıcıda kimlik doğrulama, bir ApiKey ile birlikte şifrelenmiş kullanıcı adı/şifrenin önce UtilEncrypt ile hazırlanıp ardından Login servisine gönderilmesiyle yapılır.",
  "tckn-sifre":
    "Bu sağlayıcıda kimlik doğrulama, T.C. Kimlik Numarası ve şifre ile yapılır; başarılı girişte bir Bearer token ve bu kullanıcının yetkili olduğu firmaların listesi (e-Arşiv, e-İrsaliye, e-SMM, e-MM vb. yetki bayraklarıyla) döner.",
};

export function EFaturaEntegratorAyarlariTab() {
  const store = useMukellefStore();
  const kayitli = store?.eFaturaEntegrator;

  const [saglayici, setSaglayici] = useState(kayitli?.saglayici ?? ENTEGRASYON_OPTIONS[0]);
  const [ortam, setOrtam] = useState<"test" | "canli">(kayitli?.ortam ?? "test");
  const [sunucuIp, setSunucuIp] = useState(kayitli?.sunucuIp ?? "");
  const [firmaVkn, setFirmaVkn] = useState(kayitli?.firmaVkn ?? "");
  const [kullaniciAdi, setKullaniciAdi] = useState(kayitli?.kullaniciAdi ?? "");
  const [sifre, setSifre] = useState(kayitli?.sifre ?? "");
  const [apiKey, setApiKey] = useState(kayitli?.apiKey ?? "");
  const [tcKimlikNo, setTcKimlikNo] = useState(kayitli?.tcKimlikNo ?? "");
  const [testEdiliyor, setTestEdiliyor] = useState(false);

  const authTipi = SAGLAYICI_AUTH_TIPI[saglayici] ?? "ip-vkn";

  const ipOtomatikDoldur = () => {
    // Gerçek genel ağa yönlendirilemeyen, yalnızca dokümantasyon/demo amaçlı
    // ayrılmış TEST-NET-3 (203.0.113.0/24) bloğundan sahte bir IP üretir —
    // kullanıcının gerçek sunucu IP'siyle karıştırılmaması için bilinçli seçim.
    setSunucuIp(`203.0.113.${10 + Math.floor(Math.random() * 240)}`);
  };

  const gecerliVkn = /^\d{10}$/.test(firmaVkn);

  const alanlarGecerli = () => {
    if (!gecerliVkn) return false;
    if (authTipi === "ip-vkn") return sunucuIp.trim().length > 0;
    if (authTipi === "kullanici-sifre") return kullaniciAdi.trim().length > 0 && sifre.trim().length > 0;
    if (authTipi === "apikey-kullanici-sifre")
      return apiKey.trim().length > 0 && kullaniciAdi.trim().length > 0 && sifre.trim().length > 0;
    if (authTipi === "tckn-sifre") return /^\d{11}$/.test(tcKimlikNo) && sifre.trim().length > 0;
    return false;
  };

  const eksikAlanMesaji = () => {
    if (!gecerliVkn) return "Lütfen 10 haneli Firma VKN girin.";
    if (authTipi === "ip-vkn") return "Lütfen sunucunuzun IP adresini girin.";
    if (authTipi === "kullanici-sifre") return "Lütfen kullanıcı adı ve şifre girin.";
    if (authTipi === "apikey-kullanici-sifre") return "Lütfen ApiKey, kullanıcı adı ve şifre girin.";
    if (authTipi === "tckn-sifre") return "Lütfen 11 haneli T.C. Kimlik No ve şifre girin.";
    return "Lütfen tüm gerekli alanları doldurun.";
  };

  const guncelPatch = () => ({
    saglayici,
    ortam,
    sunucuIp: sunucuIp.trim(),
    firmaVkn,
    kullaniciAdi: kullaniciAdi.trim(),
    sifre: sifre.trim(),
    apiKey: apiKey.trim(),
    tcKimlikNo: tcKimlikNo.trim(),
  });

  const testEt = async () => {
    if (!alanlarGecerli()) {
      store?.pushToast(eksikAlanMesaji(), "destructive");
      return;
    }
    setTestEdiliyor(true);
    await new Promise((resolve) => setTimeout(resolve, 900));
    setTestEdiliyor(false);
    store?.setEFaturaEntegrator({ ...guncelPatch(), aktif: true });
    store?.pushToast(
      ortam === "test"
        ? `"${saglayici}" test ortamı bağlantısı (demo) başarılı — VKN ${firmaVkn}.`
        : `"${saglayici}" canlı ortam bağlantısı (demo) başarılı sayıldı — gerçek hayatta canlı ortama geçmeden önce ${saglayici}'in size özel onay/whitelist sürecini tamamlamanız gerekir.`,
      "success",
    );
  };

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!alanlarGecerli()) {
      store?.pushToast(eksikAlanMesaji(), "destructive");
      return;
    }
    store?.setEFaturaEntegrator(guncelPatch());
    store?.pushToast("E-Fatura entegratör ayarları kaydedildi.", "success");
  };

  return (
    <form onSubmit={kaydet} className="flex flex-col gap-4 pb-4">
      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <PlugZap size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">E-Fatura Entegratör Ayarları</h3>
            <p className="text-xs text-muted-text">
              Fatura ekranındaki &quot;E-Fatura Gönder&quot; işlemi ile Gelen/Giden e-Fatura ve e-Arşiv
              ekranlarındaki sorgulamalar bu ayarlardaki sağlayıcıyı kullanır.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>Demo/Simülasyon:</strong> Buradaki &quot;Bağlantıyı Test Et&quot; her zaman başarılı görünür ve
            hiçbir gerçek entegratöre ağ çağrısı yapmaz — girdiğiniz hiçbir bilgi (IP, VKN, kullanıcı adı, şifre, API
            anahtarı, T.C. Kimlik No) hiçbir yere gönderilmez ve saklanmaz. {AUTH_ACIKLAMA[authTipi]} Fatura
            ekranındaki gönderim de aynı şekilde <strong>GİB&apos;e gerçekte belge iletmeyen</strong> bir
            simülasyondur. Gerçek bir yetkilendirmeniz olduğunda bu servis katmanı gerçek çağrıyla değiştirilebilir.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Entegratör</span>
            <select
              value={saglayici}
              onChange={(e) => setSaglayici(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {ENTEGRASYON_OPTIONS.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Ortam</span>
            <div className="grid grid-cols-2 gap-2">
              {(["test", "canli"] as const).map((o) => (
                <label
                  key={o}
                  className={
                    "flex cursor-pointer items-center justify-center gap-2 rounded-lg border px-3 py-2 text-sm font-semibold transition-colors " +
                    (ortam === o ? "border-primary bg-[#EFF6FF] text-primary" : "border-border bg-background text-foreground/70")
                  }
                >
                  <input
                    type="radio"
                    name="efatura-ortam"
                    value={o}
                    checked={ortam === o}
                    onChange={() => setOrtam(o)}
                    className="sr-only"
                  />
                  {o === "test" ? "Test Ortamı" : "Canlı Ortam"}
                </label>
              ))}
            </div>
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Firma VKN</span>
            <input
              value={firmaVkn}
              onChange={(e) => setFirmaVkn(e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              placeholder="10 haneli Vergi Kimlik No"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <span className="text-[11px] text-muted-text">İşlemin yapıldığı mükellefi belirten VKN alanı budur.</span>
          </label>

          {authTipi === "ip-vkn" ? (
            <label className="flex flex-col gap-1.5 text-sm">
              <span className="font-medium text-foreground">Sunucu IP Adresi</span>
              <div className="flex gap-2">
                <input
                  value={sunucuIp}
                  onChange={(e) => setSunucuIp(e.target.value)}
                  placeholder="Örn. 203.0.113.42"
                  className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <button
                  type="button"
                  onClick={ipOtomatikDoldur}
                  title="IP adresimi (demo) otomatik doldur"
                  className="flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
                >
                  <RefreshCw size={12} />
                  Otomatik Doldur
                </button>
              </div>
              <span className="text-[11px] text-muted-text">
                {ortam === "canli"
                  ? "Canlı ortama geçmeden önce bu IP'yi VKN'nizle birlikte sağlayıcıya iletip güvenlik duvarında tanımlatmanız gerekir."
                  : "Test ortamında IP kısıtlaması uygulanmaz — doğrudan bağlanabilirsiniz."}
              </span>
            </label>
          ) : null}

          {authTipi === "kullanici-sifre" || authTipi === "apikey-kullanici-sifre" ? (
            <>
              {authTipi === "apikey-kullanici-sifre" ? (
                <label className="flex flex-col gap-1.5 text-sm">
                  <span className="font-medium text-foreground">ApiKey</span>
                  <input
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder="Sağlayıcının verdiği ApiKey"
                    className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </label>
              ) : null}
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Kullanıcı Adı</span>
                <input
                  value={kullaniciAdi}
                  onChange={(e) => setKullaniciAdi(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Şifre</span>
                <input
                  type="password"
                  value={sifre}
                  onChange={(e) => setSifre(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            </>
          ) : null}

          {authTipi === "tckn-sifre" ? (
            <>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">T.C. Kimlik No</span>
                <input
                  value={tcKimlikNo}
                  onChange={(e) => setTcKimlikNo(e.target.value.replace(/\D/g, "").slice(0, 11))}
                  inputMode="numeric"
                  placeholder="11 haneli T.C. Kimlik No"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
                <span className="text-[11px] text-muted-text">
                  Luca&apos;ya giriş yapan TÜRMOB üyesinin (muhasebecinin) kimlik numarasıdır — firma VKN&apos;sinden
                  farklıdır.
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Şifre</span>
                <input
                  type="password"
                  value={sifre}
                  onChange={(e) => setSifre(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
            </>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={testEt}
            disabled={testEdiliyor}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {testEdiliyor ? <Loader2 size={13} className="animate-spin" /> : <PlugZap size={13} />}
            {testEdiliyor ? "Test ediliyor..." : "Bağlantıyı Test Et"}
          </button>
          {kayitli?.aktif ? (
            <span className="flex items-center gap-1.5 text-xs font-medium text-success">
              <Check size={13} />
              Bağlantı aktif (demo) — {kayitli.saglayici} · {kayitli.ortam === "canli" ? "Canlı Ortam" : "Test Ortamı"} ·
              VKN {kayitli.firmaVkn}
            </span>
          ) : (
            <span className="text-xs text-muted-text">Henüz bağlantı test edilmedi.</span>
          )}
        </div>
      </Card>

      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
        <button
          type="submit"
          className="flex w-fit items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696]"
        >
          <Check size={14} />
          Kaydet
        </button>
      </div>
    </form>
  );
}
