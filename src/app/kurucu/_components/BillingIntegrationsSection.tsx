"use client";

import { useState } from "react";
import {
  Building2,
  Check,
  Copy,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  Mail,
  MessageSquare,
  PlugZap,
  RefreshCw,
  TriangleAlert,
  Unlink,
  Zap,
} from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { Toggle } from "@/components/ui/Toggle";
import { cn, formatNumber } from "@/lib/utils";
import { KontorYonetimi } from "./hesap/KontorYonetimi";
import { PaytrAyarlari } from "./hesap/PaytrAyarlari";
import { eFaturaTopUpOptions, smsTopUpOptions, posProviders, HALKBANK_ODEME_MODELLERI } from "@/lib/mock-data";
import { useKurucuStore } from "@/lib/kurucu-store";
import { SMS_SAGLAYICILARI } from "@/lib/sms-entegrasyonlari";

function QuotaCard({
  title,
  kalan,
  toplam,
  yenilemeTarihi,
  topUpOptions,
  autoRenew,
  onTopUp,
  onToggleAutoRenew,
  unit,
}: {
  title: string;
  kalan: number;
  toplam: number;
  yenilemeTarihi: string;
  topUpOptions: readonly number[];
  autoRenew: boolean;
  onTopUp: (amount: number) => void;
  onToggleAutoRenew: () => void;
  unit: string;
}) {
  const pct = toplam > 0 ? Math.min(100, Math.round((kalan / toplam) * 100)) : 0;
  const low = pct <= 20;

  return (
    <Card className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between">
        <SectionLabel>{title.toUpperCase()}</SectionLabel>
        {low ? (
          <span className="rounded-full bg-warning-bg px-2 py-0.5 text-[11px] font-semibold text-warning-text">
            Azalıyor
          </span>
        ) : null}
      </div>

      <div className="flex items-end justify-between">
        <div className="flex flex-col">
          <span className="text-2xl font-bold text-foreground">
            {formatNumber(kalan)}
          </span>
          <span className="text-xs text-muted-text">
            / {formatNumber(toplam)} {unit} kalan
          </span>
        </div>
        <span className="text-xs text-muted-text">Yenileme: {yenilemeTarihi}</span>
      </div>

      <div className="h-2 w-full overflow-hidden rounded-full bg-muted-bg">
        <div
          className={cn(
            "h-full rounded-full transition-all",
            low ? "bg-[#D97706]" : "bg-primary",
          )}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {topUpOptions.map((amount) => (
          <button
            key={amount}
            type="button"
            onClick={() => onTopUp(amount)}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            +{formatNumber(amount)} Yükle
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-border pt-3">
        <span className="text-xs font-medium text-muted-text">
          Kontör bitince otomatik yenile
        </span>
        <Toggle
          checked={autoRenew}
          onChange={onToggleAutoRenew}
          label={`${title} otomatik yenileme`}
        />
      </div>
    </Card>
  );
}

export function BillingIntegrationsSection() {
  const store = useKurucuStore();
  const billing = store?.billing;
  const firmaKontorleri = store?.firmaKontorleri ?? [];

  const [selectedOffice, setSelectedOffice] = useState(
    firmaKontorleri[0]?.office ?? "",
  );
  const [provider, setProvider] = useState<(typeof posProviders)[number]>(
    billing?.pos.provider ?? posProviders[0],
  );
  const [merchantId, setMerchantId] = useState(billing?.pos.merchantId ?? "");
  const [apiKeyInput, setApiKeyInput] = useState(billing?.pos.apiKey ?? "");
  const [showPosKey, setShowPosKey] = useState(false);
  const [showAccessKey, setShowAccessKey] = useState(false);
  const [copied, setCopied] = useState(false);

  // Halkbank Sanal POS'a özgü alanlar — bkz. sanalpos.halkbank.com.tr
  // panelinin "Yönetim" menüsü (Ödeme Modeli, Üye İşyeri No, Terminal ID,
  // Api Kullanıcı Adı/Şifresi, Güvenlik Anahtarı).
  const [odemeModeli, setOdemeModeli] = useState<(typeof HALKBANK_ODEME_MODELLERI)[number] | "">(
    billing?.pos.odemeModeli ?? "",
  );
  const [terminalNo, setTerminalNo] = useState(billing?.pos.terminalNo ?? "");
  const [apiKullaniciAdi, setApiKullaniciAdi] = useState(billing?.pos.apiKullaniciAdi ?? "");
  const [apiSifresi, setApiSifresi] = useState(billing?.pos.apiSifresi ?? "");
  const [guvenlikAnahtari, setGuvenlikAnahtari] = useState(billing?.pos.guvenlikAnahtari ?? "");
  const [taksitSayisi, setTaksitSayisi] = useState(billing?.pos.taksitSayisi ?? 1);
  const [showHalkbankSecret, setShowHalkbankSecret] = useState(false);

  // e-Fatura Entegratörü (İsNet) — gelirler.net'in kendi abonelik
  // faturalarını SMMM/YMM ofislerine e-Fatura/e-Arşiv olarak kesebilmesi
  // için — bkz. src/lib/isnet-efatura-servisi.ts.
  const eFaturaKayitli = billing?.eFaturaEntegratoru;
  const [billingFirmaVkn, setBillingFirmaVkn] = useState(eFaturaKayitli?.firmaVkn ?? "");
  const [billingSunucuIp, setBillingSunucuIp] = useState(eFaturaKayitli?.sunucuIp ?? "");
  const [eFaturaTestEdiliyor, setEFaturaTestEdiliyor] = useState(false);

  // SMS Entegratörü (Ayarlar > Faturalama & Entegrasyon) — kurucu panelinin
  // kendi bildirim/OTP SMS'lerini hangi toplu SMS sağlayıcısı üzerinden
  // göndereceği (bkz. src/lib/sms-entegrasyonlari.ts).
  const [smsSaglayici, setSmsSaglayici] = useState(
    billing?.sms.saglayici || SMS_SAGLAYICILARI[0].key,
  );
  const [smsAlanlar, setSmsAlanlar] = useState<Record<string, string>>(
    billing?.sms.alanlar ?? {},
  );
  const [showSmsSecret, setShowSmsSecret] = useState(false);

  // E-posta (SMTP) Ayarları — kayıt/onay/fatura bildirimlerinin
  // gönderileceği SMTP sunucusu (demo: gerçek bir sunucuya bağlanmaz).
  const [smtpHost, setSmtpHost] = useState(billing?.smtp.host ?? "");
  const [smtpPort, setSmtpPort] = useState(billing?.smtp.port ?? "587");
  const [smtpKullaniciAdi, setSmtpKullaniciAdi] = useState(billing?.smtp.kullaniciAdi ?? "");
  const [smtpSifre, setSmtpSifre] = useState(billing?.smtp.sifre ?? "");
  const [smtpGonderenAdresi, setSmtpGonderenAdresi] = useState(billing?.smtp.gonderenAdresi ?? "");
  const [smtpGonderenAdi, setSmtpGonderenAdi] = useState(billing?.smtp.gonderenAdi ?? "gelirler.net");
  const [showSmtpSifre, setShowSmtpSifre] = useState(false);

  if (!store || !billing) return null;

  const isHalkbank = provider === "Halkbank";

  const posFormGecerli = isHalkbank
    ? !!odemeModeli && terminalNo.trim().length > 0 && apiKullaniciAdi.trim().length > 0 && apiSifresi.trim().length > 0
    : merchantId.trim().length > 0 && apiKeyInput.trim().length > 0;

  const ipOtomatikDoldur = () => {
    // Gerçek genel ağa yönlendirilemeyen TEST-NET-3 (203.0.113.0/24)
    // bloğundan sahte bir IP üretir (bkz. EFaturaEntegratorAyarlariTab).
    setBillingSunucuIp(`203.0.113.${10 + Math.floor(Math.random() * 240)}`);
  };

  const billingVknGecerli = /^\d{10}$/.test(billingFirmaVkn);

  const eFaturaBaglantiyiTestEt = async () => {
    if (!billingVknGecerli) {
      store.pushToast("Lütfen 10 haneli Firma VKN girin.", "destructive");
      return;
    }
    if (!billingSunucuIp.trim()) {
      store.pushToast("Lütfen sunucunuzun IP adresini girin.", "destructive");
      return;
    }
    setEFaturaTestEdiliyor(true);
    await new Promise((resolve) => setTimeout(resolve, 900));
    setEFaturaTestEdiliyor(false);
    store.setEFaturaBillingEntegratoru({
      firmaVkn: billingFirmaVkn,
      sunucuIp: billingSunucuIp.trim(),
      aktif: true,
    });
    store.pushToast(
      `İsNet e-Fatura bağlantısı (demo) başarılı — VKN ${billingFirmaVkn}, IP ${billingSunucuIp.trim()} ile eşleştirildi.`,
      "success",
    );
  };

  const seciliSmsSaglayiciTanim =
    SMS_SAGLAYICILARI.find((s) => s.key === smsSaglayici) ?? SMS_SAGLAYICILARI[0];
  const smsFormGecerli = seciliSmsSaglayiciTanim.alanlar.every(
    (alan) => (smsAlanlar[alan.key] ?? "").trim().length > 0,
  );
  const smtpFormGecerli =
    smtpHost.trim().length > 0 &&
    smtpPort.trim().length > 0 &&
    smtpKullaniciAdi.trim().length > 0 &&
    smtpSifre.trim().length > 0 &&
    /\S+@\S+\.\S+/.test(smtpGonderenAdresi.trim());

  const firma =
    firmaKontorleri.find((f) => f.office === selectedOffice) ?? firmaKontorleri[0];

  const maskedKey = billing.apiAccessKey.replace(/.(?=.{4})/g, "•");

  return (
    <div className="flex flex-col gap-4">
      {store.gercekVeri ? (
        <KontorYonetimi />
      ) : (
        <>
      <Card className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted-bg text-primary">
            <Building2 size={16} />
          </div>
          <div className="flex flex-col">
            <SectionLabel>KONTÖR YÜKLENECEK FİRMA</SectionLabel>
            <span className="text-xs text-muted-text">
              e-Belge ve SMS kontörü, seçilen firmanın hesabına yüklenir
            </span>
          </div>
        </div>
        <select
          value={selectedOffice}
          onChange={(e) => setSelectedOffice(e.target.value)}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm font-medium text-foreground outline-none focus:border-primary sm:w-72"
        >
          {firmaKontorleri.map((f) => (
            <option key={f.office} value={f.office}>
              {f.office}
            </option>
          ))}
        </select>
      </Card>

      {firma ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <QuotaCard
            title={`e-Belge Kalan Kontör — ${firma.office}`}
            kalan={firma.eFaturaKalan}
            toplam={firma.eFaturaToplam}
            yenilemeTarihi={firma.eFaturaYenilemeTarihi}
            topUpOptions={eFaturaTopUpOptions}
            autoRenew={firma.autoRenewEFatura}
            onTopUp={(amount) => store.topUpEFatura(firma.office, amount)}
            onToggleAutoRenew={() => store.toggleAutoRenew(firma.office, "eFatura")}
            unit="fatura"
          />
          <QuotaCard
            title={`SMS Kontör — ${firma.office}`}
            kalan={firma.smsKalan}
            toplam={firma.smsToplam}
            yenilemeTarihi={firma.smsYenilemeTarihi}
            topUpOptions={smsTopUpOptions}
            autoRenew={firma.autoRenewSms}
            onTopUp={(amount) => store.topUpSms(firma.office, amount)}
            onToggleAutoRenew={() => store.toggleAutoRenew(firma.office, "sms")}
            unit="SMS"
          />
        </div>
      ) : null}

        </>
      )}

      <Card className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <SectionLabel>SANAL POS ENTEGRASYONU</SectionLabel>
          {provider === "PayTR" ? null : (
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
              billing.pos.connected
                ? "bg-success-bg text-success-text"
                : "bg-muted-bg text-muted-text",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                billing.pos.connected ? "bg-success" : "bg-[#94A3B8]",
              )}
            />
            {billing.pos.connected ? "Bağlı" : "Bağlı Değil"}
          </span>
          )}
        </div>

        {provider !== "PayTR" ? (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>Demo/Simülasyon:</strong> Bu ekran hiçbir gerçek banka/ödeme kuruluşuna bağlanmaz — girdiğiniz
            hiçbir bilgi (Üye İşyeri No, Terminal No, API kullanıcı adı/şifresi, Güvenlik Anahtarı) hiçbir yere
            gönderilmez veya saklanmaz. Halkbank seçildiğinde gösterilen alanlar, Halkbank Sanal POS panelinin
            gerçek &quot;Yönetim&quot; menüsündeki alan adlarını birebir yansıtır (Ödeme Modeli, Üye İşyeri No,
            Terminal ID, Api Kullanıcı Adı/Şifresi, Güvenlik Anahtarı) — ancak gerçek bir 3D Secure/ödeme çağrısı
            yapılmaz. Gerçek bir üye işyeri sözleşmeniz olduğunda bu katman gerçek bir sanal POS entegrasyonuyla
            değiştirilebilir.
          </span>
        </div>
        ) : null}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!posFormGecerli) return;
            store.savePosIntegration(
              isHalkbank
                ? {
                    provider,
                    merchantId: terminalNo.trim(),
                    apiKey: apiKullaniciAdi.trim(),
                    odemeModeli,
                    terminalNo: terminalNo.trim(),
                    apiKullaniciAdi: apiKullaniciAdi.trim(),
                    apiSifresi: apiSifresi.trim(),
                    guvenlikAnahtari: guvenlikAnahtari.trim(),
                    taksitSayisi,
                  }
                : {
                    provider,
                    merchantId: merchantId.trim(),
                    apiKey: apiKeyInput.trim(),
                  },
            );
          }}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
        >
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Sağlayıcı</span>
            <select
              value={provider}
              onChange={(e) =>
                setProvider(e.target.value as (typeof posProviders)[number])
              }
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {posProviders.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>

          {provider === "PayTR" ? (
            <div className="sm:col-span-2">
              <PaytrAyarlari />
            </div>
          ) : isHalkbank ? (
            <>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Ödeme Modeli</span>
                <select
                  value={odemeModeli}
                  onChange={(e) => setOdemeModeli(e.target.value as (typeof HALKBANK_ODEME_MODELLERI)[number])}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  <option value="">Seçiniz</option>
                  {HALKBANK_ODEME_MODELLERI.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <span className="text-[11px] text-muted-text">
                  Halkbank panelinde &quot;Yönetim &gt; 3D Ayarları&quot; altındaki modelle aynı olmalı.
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Terminal ID</span>
                <input
                  value={terminalNo}
                  onChange={(e) => setTerminalNo(e.target.value)}
                  placeholder="Örn. 90123456"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Api Kullanıcı Adı</span>
                <input
                  value={apiKullaniciAdi}
                  onChange={(e) => setApiKullaniciAdi(e.target.value)}
                  placeholder="Halkbank panelinde oluşturulan API kullanıcısı"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Api Şifresi</span>
                <input
                  type={showHalkbankSecret ? "text" : "password"}
                  value={apiSifresi}
                  onChange={(e) => setApiSifresi(e.target.value)}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Güvenlik Anahtarı</span>
                <div className="flex items-center gap-2">
                  <input
                    type={showHalkbankSecret ? "text" : "password"}
                    value={guvenlikAnahtari}
                    onChange={(e) => setGuvenlikAnahtari(e.target.value)}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowHalkbankSecret((v) => !v)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-primary hover:text-primary"
                    aria-label={showHalkbankSecret ? "Gizle" : "Göster"}
                  >
                    {showHalkbankSecret ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                <span className="text-[11px] text-muted-text">
                  Halkbank panelinde &quot;Yönetim &gt; Güvenlik Anahtarı Değiştirme&quot; ile belirlenir — Api
                  Şifresi ile aynı değer girilmelidir, aksi halde gerçek entegrasyonda hash hatası alınır.
                </span>
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Taksit Sayısı</span>
                <select
                  value={taksitSayisi}
                  onChange={(e) => setTaksitSayisi(Number(e.target.value))}
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                >
                  {[1, 2, 3, 6, 9, 12].map((t) => (
                    <option key={t} value={t}>
                      {t === 1 ? "Tek Çekim" : `${t} Taksit`}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <>
              <label className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">Üye İşyeri No (Merchant ID)</span>
                <input
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value)}
                  placeholder="Örn. GLR-994213"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                />
              </label>
              <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
                <span className="font-medium text-foreground">API Anahtarı</span>
                <div className="flex items-center gap-2">
                  <input
                    type={showPosKey ? "text" : "password"}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder="Sağlayıcı API anahtarınız"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPosKey((v) => !v)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-primary hover:text-primary"
                    aria-label={showPosKey ? "Anahtarı gizle" : "Anahtarı göster"}
                  >
                    {showPosKey ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>
            </>
          )}

          <div className={cn("flex items-center gap-2.5 sm:col-span-2", provider === "PayTR" && "hidden")}>
            <button
              type="submit"
              disabled={!posFormGecerli}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Link2 size={14} />
              {billing.pos.connected ? "Bağlantıyı Güncelle" : "Kaydet ve Bağlan"}
            </button>
            {billing.pos.connected ? (
              <button
                type="button"
                onClick={() => store.disconnectPos()}
                className="flex items-center gap-2 rounded-lg border border-[#FECACA] px-4 py-2 text-sm font-semibold text-destructive-text transition-colors hover:bg-destructive-bg"
              >
                <Unlink size={14} />
                Bağlantıyı Kes
              </button>
            ) : null}
          </div>
        </form>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <SectionLabel>E-FATURA ENTEGRATÖRÜ (İSNET) — ABONELİK FATURALARI</SectionLabel>
          {eFaturaKayitli?.aktif ? (
            <span className="flex items-center gap-1.5 rounded-full bg-success-bg px-2.5 py-1 text-[11px] font-semibold text-success-text">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Bağlı
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full bg-muted-bg px-2.5 py-1 text-[11px] font-semibold text-muted-text">
              <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8]" />
              Bağlı Değil
            </span>
          )}
        </div>
        <p className="text-xs text-muted-text">
          gelirler.net&apos;in SMMM/YMM ofislerine kestiği abonelik faturalarının (Abonelik &amp; Faturalama &gt;
          Faturalar ekranındaki &quot;Fatura Kes&quot; aksiyonu) hangi e-Fatura entegratörü üzerinden gönderileceğini
          belirler.
        </p>

        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>Demo/Simülasyon:</strong> Gerçek İsNet InvoiceService SOAP servisinde kullanıcı adı/şifre veya
            API anahtarı yoktur — kimlik doğrulama, sunucunuzun IP adresinin gelirler.net&apos;in kendi firma
            VKN&apos;sine karşı İsNet güvenlik duvarında beyaz listeye alınmasıyla (IP-VKN eşleştirmesi) yapılır; bu
            form o modeli yansıtır. &quot;Bağlantıyı Test Et&quot; hiçbir gerçek İsNet servisine ağ çağrısı yapmaz ve
            girdiğiniz hiçbir bilgi hiçbir yere gönderilmez — Faturalar ekranındaki &quot;Fatura Kes&quot; aksiyonu
            da aynı şekilde GİB&apos;e gerçekte belge iletmeyen bir simülasyondur.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Firma VKN (gelirler.net)</span>
            <input
              value={billingFirmaVkn}
              onChange={(e) => setBillingFirmaVkn(e.target.value.replace(/\D/g, "").slice(0, 10))}
              inputMode="numeric"
              placeholder="10 haneli Vergi Kimlik No"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Sunucu IP Adresi</span>
            <div className="flex gap-2">
              <input
                value={billingSunucuIp}
                onChange={(e) => setBillingSunucuIp(e.target.value)}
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
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={eFaturaBaglantiyiTestEt}
            disabled={eFaturaTestEdiliyor}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:opacity-60"
          >
            {eFaturaTestEdiliyor ? <Loader2 size={13} className="animate-spin" /> : <PlugZap size={13} />}
            {eFaturaTestEdiliyor ? "Test ediliyor..." : "Bağlantıyı Test Et"}
          </button>
          {eFaturaKayitli?.aktif ? (
            <span className="flex items-center gap-1.5 text-xs font-medium text-success">
              <Check size={13} />
              Bağlantı aktif (demo) — VKN {eFaturaKayitli.firmaVkn} · IP {eFaturaKayitli.sunucuIp}
            </span>
          ) : (
            <span className="text-xs text-muted-text">Henüz bağlantı test edilmedi.</span>
          )}
        </div>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageSquare size={15} className="text-primary" />
            <SectionLabel>SMS ENTEGRATÖRÜ — BİLDİRİM/OTP SMS&apos;LERİ</SectionLabel>
          </div>
          {billing.sms.connected ? (
            <span className="flex items-center gap-1.5 rounded-full bg-success-bg px-2.5 py-1 text-[11px] font-semibold text-success-text">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Bağlı
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full bg-muted-bg px-2.5 py-1 text-[11px] font-semibold text-muted-text">
              <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8]" />
              Bağlı Değil
            </span>
          )}
        </div>
        <p className="text-xs text-muted-text">
          Kullanıcılara gönderilen kritik uyarı ve ödeme hatırlatması SMS&apos;lerinin (Bildirim Tercihleri
          kartındaki &quot;SMS bildirimleri&quot;) hangi toplu SMS sağlayıcısı üzerinden gönderileceğini belirler.
        </p>

        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>Demo/Simülasyon:</strong> Bu ekran hiçbir gerçek SMS sağlayıcısına bağlanmaz — girilen hiçbir
            bilgi hiçbir yere gönderilmez veya saklanmaz; &quot;Bağlantıyı Test Et&quot; gerçek bir SMS göndermez.
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!smsFormGecerli) return;
            store.saveSmsBillingIntegration({ saglayici: smsSaglayici, alanlar: smsAlanlar });
          }}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
        >
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Sağlayıcı</span>
            <select
              value={smsSaglayici}
              onChange={(e) => {
                setSmsSaglayici(e.target.value);
                setSmsAlanlar({});
              }}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            >
              {SMS_SAGLAYICILARI.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.ad}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-muted-text">{seciliSmsSaglayiciTanim.authAciklama}</span>
          </label>

          {seciliSmsSaglayiciTanim.alanlar.map((alan) => {
            const isSecret = alan.type === "password";
            return (
              <label key={alan.key} className="flex flex-col gap-1.5 text-sm">
                <span className="font-medium text-foreground">{alan.label}</span>
                {isSecret ? (
                  <div className="flex items-center gap-2">
                    <input
                      type={showSmsSecret ? "text" : "password"}
                      value={smsAlanlar[alan.key] ?? ""}
                      onChange={(e) =>
                        setSmsAlanlar((prev) => ({ ...prev, [alan.key]: e.target.value }))
                      }
                      placeholder={alan.placeholder}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSmsSecret((v) => !v)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-primary hover:text-primary"
                      aria-label={showSmsSecret ? "Gizle" : "Göster"}
                    >
                      {showSmsSecret ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                ) : (
                  <input
                    value={smsAlanlar[alan.key] ?? ""}
                    onChange={(e) =>
                      setSmsAlanlar((prev) => ({ ...prev, [alan.key]: e.target.value }))
                    }
                    placeholder={alan.placeholder}
                    className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                )}
              </label>
            );
          })}

          <div className="flex items-center gap-2.5 sm:col-span-2">
            <button
              type="submit"
              disabled={!smsFormGecerli}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Link2 size={14} />
              {billing.sms.connected ? "Bağlantıyı Güncelle" : "Kaydet ve Bağlan"}
            </button>
            {billing.sms.connected ? (
              <button
                type="button"
                onClick={() => store.disconnectSmsBilling()}
                className="flex items-center gap-2 rounded-lg border border-[#FECACA] px-4 py-2 text-sm font-semibold text-destructive-text transition-colors hover:bg-destructive-bg"
              >
                <Unlink size={14} />
                Bağlantıyı Kes
              </button>
            ) : null}
          </div>
        </form>
      </Card>

      <Card className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail size={15} className="text-primary" />
            <SectionLabel>E-POSTA (SMTP) AYARLARI</SectionLabel>
          </div>
          {billing.smtp.connected ? (
            <span className="flex items-center gap-1.5 rounded-full bg-success-bg px-2.5 py-1 text-[11px] font-semibold text-success-text">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              Bağlı
            </span>
          ) : (
            <span className="flex items-center gap-1.5 rounded-full bg-muted-bg px-2.5 py-1 text-[11px] font-semibold text-muted-text">
              <span className="h-1.5 w-1.5 rounded-full bg-[#94A3B8]" />
              Bağlı Değil
            </span>
          )}
        </div>
        <p className="text-xs text-muted-text">
          Yeni kayıt, onay ve fatura bildirimlerinin (Bildirim Tercihleri kartındaki &quot;E-posta bildirimleri&quot;)
          hangi SMTP sunucusu üzerinden gönderileceğini belirler.
        </p>

        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" />
          <span>
            <strong>Demo/Simülasyon:</strong> Bu ekran hiçbir gerçek SMTP sunucusuna bağlanmaz — girilen hiçbir
            bilgi hiçbir yere gönderilmez veya saklanmaz.
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!smtpFormGecerli) return;
            store.saveSmtpAyarlari({
              host: smtpHost.trim(),
              port: smtpPort.trim(),
              kullaniciAdi: smtpKullaniciAdi.trim(),
              sifre: smtpSifre,
              gonderenAdresi: smtpGonderenAdresi.trim(),
              gonderenAdi: smtpGonderenAdi.trim(),
            });
          }}
          className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
        >
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">SMTP Sunucu (Host)</span>
            <input
              value={smtpHost}
              onChange={(e) => setSmtpHost(e.target.value)}
              placeholder="Örn. smtp.gelirler.net"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Port</span>
            <input
              value={smtpPort}
              onChange={(e) => setSmtpPort(e.target.value.replace(/\D/g, "").slice(0, 5))}
              inputMode="numeric"
              placeholder="587"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Kullanıcı Adı</span>
            <input
              value={smtpKullaniciAdi}
              onChange={(e) => setSmtpKullaniciAdi(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Şifre</span>
            <div className="flex items-center gap-2">
              <input
                type={showSmtpSifre ? "text" : "password"}
                value={smtpSifre}
                onChange={(e) => setSmtpSifre(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowSmtpSifre((v) => !v)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-primary hover:text-primary"
                aria-label={showSmtpSifre ? "Gizle" : "Göster"}
              >
                {showSmtpSifre ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Gönderen Adresi</span>
            <input
              type="email"
              value={smtpGonderenAdresi}
              onChange={(e) => setSmtpGonderenAdresi(e.target.value)}
              placeholder="bildirim@gelirler.net"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Gönderen Adı</span>
            <input
              value={smtpGonderenAdi}
              onChange={(e) => setSmtpGonderenAdi(e.target.value)}
              placeholder="gelirler.net"
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>

          <div className="flex items-center gap-2.5 sm:col-span-2">
            <button
              type="submit"
              disabled={!smtpFormGecerli}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Link2 size={14} />
              {billing.smtp.connected ? "Bağlantıyı Güncelle" : "Kaydet ve Bağlan"}
            </button>
            {billing.smtp.connected ? (
              <button
                type="button"
                onClick={() => store.disconnectSmtp()}
                className="flex items-center gap-2 rounded-lg border border-[#FECACA] px-4 py-2 text-sm font-semibold text-destructive-text transition-colors hover:bg-destructive-bg"
              >
                <Unlink size={14} />
                Bağlantıyı Kes
              </button>
            ) : null}
          </div>
        </form>
      </Card>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-3.5">
          <SectionLabel>API ERİŞİM ANAHTARI</SectionLabel>
          <p className="text-xs text-muted-text">
            Bu anahtar, gelirler.net API&apos;sine erişim ve dış entegrasyonlar (muhasebe
            yazılımı, webhook vb.) için kullanılır.
          </p>
          <div className="flex items-center gap-2">
            <code className="flex-1 truncate rounded-lg border border-border bg-muted-bg px-3 py-2 text-xs text-foreground">
              {showAccessKey ? billing.apiAccessKey : maskedKey}
            </code>
            <button
              type="button"
              onClick={() => setShowAccessKey((v) => !v)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-primary hover:text-primary"
              aria-label={showAccessKey ? "Anahtarı gizle" : "Anahtarı göster"}
            >
              {showAccessKey ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== "undefined" && navigator.clipboard) {
                  navigator.clipboard.writeText(billing.apiAccessKey).catch(() => {});
                }
                setCopied(true);
                store.pushToast("API anahtarı panoya kopyalandı.", "info");
                setTimeout(() => setCopied(false), 1500);
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border text-muted-text hover:border-primary hover:text-primary"
              aria-label="Kopyala"
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
            </button>
          </div>
          <button
            type="button"
            onClick={() => store.regenerateApiKey()}
            className="flex w-fit items-center gap-2 rounded-lg border border-border px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <RefreshCw size={13} />
            Yeniden Oluştur
          </button>
        </Card>

        <Card className="flex flex-col gap-3.5">
          <SectionLabel>BİLDİRİM TERCİHLERİ</SectionLabel>
          <div className="flex items-center justify-between py-1.5">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-foreground">
                E-posta bildirimleri
              </span>
              <span className="text-xs text-muted-text">
                Yeni kayıt, onay ve fatura bildirimleri
              </span>
            </div>
            <Toggle
              checked={billing.notifyEmail}
              onChange={() => store.toggleNotification("email")}
              label="E-posta bildirimleri"
            />
          </div>
          <div className="flex items-center justify-between border-t border-border py-1.5 pt-3">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-foreground">
                SMS bildirimleri
              </span>
              <span className="text-xs text-muted-text">
                Kritik uyarılar ve ödeme hatırlatmaları
              </span>
            </div>
            <Toggle
              checked={billing.notifySms}
              onChange={() => store.toggleNotification("sms")}
              label="SMS bildirimleri"
            />
          </div>
          <div className="mt-1 flex items-center gap-2 rounded-lg bg-muted-bg px-3 py-2 text-xs text-muted-text">
            <Zap size={13} className="shrink-0 text-primary" />
            Bildirim tercihleri tüm kurucu paneli kullanıcıları için geçerlidir.
          </div>
        </Card>
      </div>
    </div>
  );
}
