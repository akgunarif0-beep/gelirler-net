"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Copy, Loader2, PlugZap, RefreshCw, RotateCcw, Save, Search, ShieldCheck, Trash2, TriangleAlert, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  paytrAyarlariKaydet,
  paytrBaglantiTesti,
  paytrBildirimAdresiTesti,
  paytrDurumu,
  paytrIadeYap,
  paytrSiparisSorgula,
} from "@/app/actions/paytr";
import type { PaytrAyar } from "@/lib/paytr-ayar";
import { tarihGoster } from "./hesap-ortak";

type Durum = NonNullable<Awaited<ReturnType<typeof paytrDurumu>>>;
type Mesaj = { ok: boolean; mesaj: string } | null;

const girdi = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary disabled:bg-muted-bg disabled:text-muted-text";
const ikinciButon =
  "flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary disabled:opacity-50";
const TAKSIT_SECENEKLERI = [
  { v: 1, ad: "Tek çekim (taksit yok)" },
  { v: 0, ad: "PayTR'nin izin verdiği en fazla" },
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((v) => ({ v, ad: `En fazla ${v} taksit` })),
];
const para = (n: number) => `${n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₺`;

function SonucYazisi({ m }: { m: Mesaj }) {
  if (!m) return null;
  return <span className={cn("text-xs font-medium", m.ok ? "text-success-text" : "text-destructive-text")}>{m.mesaj}</span>;
}

function KaynakRozeti({ k, maske }: { k: "ortam" | "panel" | "yok"; maske?: string }) {
  if (k === "yok")
    return (
      <span className="flex items-center gap-1 text-[11px] font-semibold text-destructive-text">
        <XCircle size={12} /> Eksik
      </span>
    );
  return (
    <span className="flex items-center gap-1 text-[11px] font-semibold text-success-text">
      <CheckCircle2 size={12} /> {maske ? `${maske} · ` : ""}
      {k === "ortam" ? "sunucu ayar dosyasından" : "panelde kayıtlı"}
    </span>
  );
}

/**
 * Kurucu Paneli > Faturalama & Entegrasyon > Sanal POS > PayTR. Mağaza bilgileri (panelden girilirse veritabanında
 * şifreli tutulur, tarayıcıya geri gönderilmez), ödeme ayarları, bildirim adresi, bağlantı testi, siparişler, PayTR
 * durum sorgusu ve iade.
 */
export function PaytrAyarlari() {
  const [d, setD] = useState<Durum | null>(null);
  const [yukHata, setYukHata] = useState(false);
  const [ayar, setAyar] = useState<PaytrAyar | null>(null);
  const [merchantId, setMerchantId] = useState<string | undefined>(undefined);
  const [key, setKey] = useState("");
  const [salt, setSalt] = useState("");
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [kayitMesaj, setKayitMesaj] = useState<Mesaj>(null);
  const [silOnay, setSilOnay] = useState(false);
  const [test, setTest] = useState<Mesaj>(null);
  const [testEdiliyor, setTestEdiliyor] = useState(false);
  const [adresTest, setAdresTest] = useState<Mesaj>(null);
  const [adresTestEdiliyor, setAdresTestEdiliyor] = useState(false);
  const [kopya, setKopya] = useState(false);
  const [islem, setIslem] = useState<string | null>(null);
  const [satirMesaj, setSatirMesaj] = useState<Record<string, Mesaj>>({});
  const [iadeAcik, setIadeAcik] = useState<string | null>(null);
  const [iadeTutar, setIadeTutar] = useState("");
  const [iadeNot, setIadeNot] = useState("");
  const [iadeOnay, setIadeOnay] = useState(false);

  const uygula = useCallback((r: Durum | null) => {
    if (!r) {
      setYukHata(true);
      return;
    }
    setD(r);
    setAyar(r.ayar);
  }, []);
  const yenile = useCallback(() => paytrDurumu().then(uygula).catch(() => setYukHata(true)), [uygula]);
  useEffect(() => {
    let iptal = false;
    paytrDurumu()
      .then((r) => {
        if (!iptal) uygula(r);
      })
      .catch(() => {
        if (!iptal) setYukHata(true);
      });
    return () => {
      iptal = true;
    };
  }, [uygula]);

  if (!d || !ayar) {
    return (
      <div className="flex items-center gap-2 py-4 text-xs text-muted-text">
        {yukHata ? (
          <>
            <XCircle size={14} className="text-destructive-text" /> PayTR durumu okunamadı. Sayfayı yenileyin.
          </>
        ) : (
          <>
            <Loader2 size={14} className="animate-spin" /> PayTR durumu okunuyor…
          </>
        )}
      </div>
    );
  }

  const kaydet = async (sil = false) => {
    setKaydediliyor(true);
    setKayitMesaj(null);
    const r = await paytrAyarlariKaydet(ayar, sil ? { sil: true } : { merchantId, key: key || undefined, salt: salt || undefined }).catch(() => ({
      ok: false as const,
      hata: "Sunucuya ulaşılamadı.",
    }));
    setKaydediliyor(false);
    setSilOnay(false);
    if (r.ok) {
      const kimlikDegisti = sil || Boolean(key || salt || merchantId);
      setKey("");
      setSalt("");
      setMerchantId(undefined);
      setKayitMesaj({ ok: true, mesaj: sil ? "Panelde kayıtlı mağaza bilgileri silindi." : "Ayarlar kaydedildi." });
      await yenile();
      if (kimlikDegisti) {
        // Yeni mağaza bilgileri hemen PayTR'ye karşı doğrulanır
        setTestEdiliyor(true);
        setTest(await paytrBaglantiTesti().catch(() => ({ ok: false, mesaj: "Sunucuya ulaşılamadı." })));
        setTestEdiliyor(false);
      }
    } else setKayitMesaj({ ok: false, mesaj: r.hata });
  };

  const satirIslem = async (oid: string, f: () => Promise<{ ok: boolean; mesaj: string }>) => {
    setIslem(oid);
    const r = await f().catch(() => ({ ok: false, mesaj: "Sunucuya ulaşılamadı." }));
    setSatirMesaj((m) => ({ ...m, [oid]: r }));
    setIslem(null);
    await yenile();
    return r;
  };

  const ortamMod = d.kaynak.mod === "ortam";
  const alan = (etiket: string, k: "id" | "key" | "salt", deger: string, set: (v: string) => void, gizli: boolean, ipucu: string) => (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="flex items-center justify-between gap-2">
        <span className="font-medium text-foreground">{etiket}</span>
        <KaynakRozeti k={d.kaynak[k]} maske={k === "id" ? d.merchantIdMaske : undefined} />
      </span>
      <input
        type={gizli ? "password" : "text"}
        autoComplete="off"
        value={deger}
        onChange={(e) => set(e.target.value.trim())}
        placeholder={d.kaynak[k] === "yok" ? ipucu : k === "id" ? `Kayıtlı: ${d.merchantIdMaske} — değiştirmek için yazın` : "Kayıtlı — değiştirmek için yeni değeri yazın"}
        className={girdi}
      />
    </label>
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Durum */}
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold", d.hazir ? "bg-success-bg text-success-text" : "bg-destructive-bg text-destructive-text")}>
          {d.hazir ? <CheckCircle2 size={12} /> : <XCircle size={12} />} {d.hazir ? "Mağaza bilgileri tam" : "Mağaza bilgileri eksik"}
        </span>
        <span className={cn("rounded-full px-2.5 py-1 font-semibold", d.testMode ? "bg-warning-bg-strong text-warning-text" : "bg-success-bg text-success-text")}>
          {d.testMode ? "Test modu — gerçek çekim yapılmaz" : "Canlı mod — gerçek ödeme alınır"}
        </span>
      </div>
      {d.cozulemeyen ? (
        <div className="flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2.5 text-xs text-red-900">
          <TriangleAlert size={14} className="mt-0.5 shrink-0" /> Panelde kayıtlı Mağaza Parola / Gizli Anahtar çözülemiyor (sunucunun şifreleme anahtarı değişmiş). Değerleri yeniden girip kaydedin.
        </div>
      ) : null}

      {/* Mağaza bilgileri */}
      <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-bold text-foreground">Mağaza bilgileri</span>
          <span className="text-xs text-muted-text">
            PayTR Mağaza Paneli &gt; <b>Destek &amp; Kurulum &gt; Entegrasyon Bilgileri</b> sayfasında yer alır (yalnızca Ana Kullanıcı ve Teknik Kullanıcı görebilir). Parola
            ve Gizli Anahtar veritabanında şifreli saklanır, bu ekrana bir daha gösterilmez. Panelde girilen değer sunucu ayar dosyasındakinin yerine geçer;
            yalnızca değiştirmek istediğiniz alanı doldurup “Ayarları kaydet”e basın.
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {alan("Mağaza No (merchant_id)", "id", merchantId ?? "", (v) => setMerchantId(v.replace(/\D/g, "")), false, "Örn. 123456")}
          {alan("Mağaza Parola (merchant_key)", "key", key, setKey, true, "Mağaza Parola")}
          {alan("Mağaza Gizli Anahtar (merchant_salt)", "salt", salt, setSalt, true, "Mağaza Gizli Anahtar")}
        </div>
      </div>

      {/* Ödeme ayarları */}
      <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <span className="text-sm font-bold text-foreground">Ödeme ayarları</span>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Çalışma modu</span>
            <select value={ayar.mod ?? ""} onChange={(e) => setAyar({ ...ayar, mod: e.target.value === "test" || e.target.value === "canli" ? e.target.value : null })} className={girdi}>
              <option value="">{ortamMod ? `Sunucu ayarına göre (şu an ${d.testMode ? "test" : "canlı"})` : "Varsayılan (test)"}</option>
              <option value="test">Test — gerçek çekim yapılmaz</option>
              <option value="canli">Canlı — gerçek ödeme alınır</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Aylık lisans ödemesinde taksit</span>
            <select value={ayar.aylikTaksit} onChange={(e) => setAyar({ ...ayar, aylikTaksit: Number(e.target.value) })} className={girdi}>
              {TAKSIT_SECENEKLERI.map((t) => (
                <option key={t.v} value={t.v}>
                  {t.ad}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Yıllık lisans ödemesinde taksit</span>
            <select value={ayar.yillikTaksit} onChange={(e) => setAyar({ ...ayar, yillikTaksit: Number(e.target.value) })} className={girdi}>
              {TAKSIT_SECENEKLERI.map((t) => (
                <option key={t.v} value={t.v}>
                  {t.ad}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Ödeme sayfası dili</span>
            <select value={ayar.dil} onChange={(e) => setAyar({ ...ayar, dil: e.target.value === "en" ? "en" : "tr" })} className={girdi}>
              <option value="tr">Türkçe</option>
              <option value="en">English</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium text-foreground">Ödeme süresi (dakika)</span>
            <input type="number" min={5} max={1440} value={ayar.zamanAsimi} onChange={(e) => setAyar({ ...ayar, zamanAsimi: Number(e.target.value) || 30 })} className={girdi} />
          </label>
        </div>
        {ayar.mod === "canli" ? (
          <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <TriangleAlert size={14} className="mt-0.5 shrink-0" />
            Canlı moda geçmeden önce test modunda bir ödemenin PayTR İşlemler sayfasında “Başarılı” göründüğünden ve PayTR&apos;nin mağazanızı canlıya aldığından emin olun.
          </div>
        ) : null}
        <span className="text-[11px] text-muted-text">Taksitlerde vade farkı müşteriye yansır; PayTR bildirimindeki tahsil edilen tutar sipariş tutarından yüksek olabilir.</span>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={kaydediliyor}
            onClick={() => void kaydet()}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3696] disabled:opacity-50"
          >
            {kaydediliyor ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />} Ayarları kaydet
          </button>
          {d.kaynak.key === "panel" || d.kaynak.salt === "panel" || d.kaynak.id === "panel" ? (
            silOnay ? (
              <>
                <button type="button" onClick={() => void kaydet(true)} className="flex items-center gap-1.5 rounded-lg bg-destructive px-3 py-2 text-xs font-semibold text-white">
                  <Trash2 size={13} /> Evet, sil (sunucu ayar dosyasındakiler kullanılır)
                </button>
                <button type="button" onClick={() => setSilOnay(false)} className={ikinciButon}>
                  Vazgeç
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setSilOnay(true)} className={ikinciButon}>
                <Trash2 size={13} /> Panelde kayıtlı mağaza bilgilerini sil
              </button>
            )
          ) : null}
          <SonucYazisi m={kayitMesaj} />
        </div>
      </div>

      {/* Bildirim URL ve testler */}
      <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
        <span className="text-sm font-bold text-foreground">Bildirim URL ve bağlantı</span>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <input readOnly value={d.bildirimUrl} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-lg border border-border bg-muted-bg px-2.5 py-1.5 font-mono text-[11px]" />
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(d.bildirimUrl);
                setKopya(true);
                setTimeout(() => setKopya(false), 1800);
              }}
              className={ikinciButon}
            >
              {kopya ? <CheckCircle2 size={13} className="text-success-text" /> : <Copy size={13} />} {kopya ? "Kopyalandı" : "Kopyala"}
            </button>
          </div>
          <span className="text-[11px] text-muted-text">
            PayTR Mağaza Paneli &gt; Destek &amp; Kurulum &gt; Ayarlar &gt; <b>Bildirim URL Ayarları</b> alanına <b>HTTPS</b> olarak yapıştırıp kaydedin. Bu adres yalnızca PayTR&apos;nin
            POST bildirimlerini kabul eder; tarayıcıda açıldığında yalnızca “çalışıyor” yazısı görünür.
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={testEdiliyor || !d.hazir}
            onClick={async () => {
              setTestEdiliyor(true);
              setTest(await paytrBaglantiTesti().catch(() => ({ ok: false, mesaj: "Sunucuya ulaşılamadı." })));
              setTestEdiliyor(false);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-[#1B3696] disabled:opacity-50"
          >
            {testEdiliyor ? <Loader2 size={13} className="animate-spin" /> : <PlugZap size={13} />} Mağaza bilgilerini test et
          </button>
          <SonucYazisi m={test} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={adresTestEdiliyor}
            onClick={async () => {
              setAdresTestEdiliyor(true);
              setAdresTest(await paytrBildirimAdresiTesti().catch(() => ({ ok: false, mesaj: "Sunucuya ulaşılamadı." })));
              setAdresTestEdiliyor(false);
            }}
            className={ikinciButon}
          >
            {adresTestEdiliyor ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={13} />} Bildirim adresini test et
          </button>
          <SonucYazisi m={adresTest} />
        </div>
      </div>

      {/* Siparişler */}
      <div className="flex flex-col gap-2 rounded-xl border border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-foreground">PayTR ödemeleri</span>
          <button type="button" onClick={() => void yenile()} className={ikinciButon}>
            <RefreshCw size={13} /> Yenile
          </button>
        </div>
        {d.siparisler.length === 0 ? (
          <span className="text-xs text-muted-text">Henüz PayTR üzerinden ödeme denemesi yok.</span>
        ) : (
          <div className="overflow-hidden rounded-lg border border-border">
            {d.siparisler.map((s) => {
              const kalan = Math.round(((s.odenenTutar ?? s.tutar) - s.iadeTutar) * 100) / 100;
              const m = satirMesaj[s.merchantOid];
              return (
                <div key={s.merchantOid} className="flex flex-col gap-2 border-b border-border px-3 py-2.5 text-xs last:border-b-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="min-w-0 truncate">
                      {tarihGoster(s.createdAt, true)} · {s.email}
                      <span className="ml-1 font-mono text-[10.5px] text-muted-text">{s.merchantOid}</span>
                    </span>
                    <span className="text-muted-text">
                      {s.plan} · {s.donem === "yillik" ? "Yıllık" : "Aylık"}
                      {s.testMode ? " · TEST" : ""}
                      {s.taksit && s.taksit > 1 ? ` · ${s.taksit} taksit` : ""}
                      {s.kartMarka ? ` · ${s.kartMarka}` : ""}
                    </span>
                    <span className="font-semibold tabular-nums">
                      {para(s.odenenTutar ?? s.tutar)}
                      {s.iadeTutar > 0 ? <span className="ml-1 text-destructive-text">(iade {para(s.iadeTutar)})</span> : null}
                    </span>
                    <span
                      title={s.hata ?? undefined}
                      className={cn(
                        "rounded-full px-2 py-0.5 font-semibold",
                        s.durum === "odendi" ? "bg-success-bg text-success-text" : s.durum === "basarisiz" ? "bg-destructive-bg text-destructive-text" : "bg-muted-bg text-muted-text",
                      )}
                    >
                      {s.durum === "odendi" ? (s.iadeTutar > 0 && kalan <= 0 ? "İade edildi" : "Ödendi") : s.durum === "basarisiz" ? "Başarısız" : "Bekliyor"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-text">
                    <span>
                      Bildirim: {s.bildirimSayisi > 0 ? `${s.bildirimSayisi} kez, son ${tarihGoster(s.sonBildirimAt ?? "", true)}` : "henüz gelmedi"}
                    </span>
                    {s.durum === "basarisiz" && s.hata ? <span className="text-destructive-text">· {s.hata}</span> : null}
                    <span className="ml-auto flex flex-wrap gap-1.5">
                      <button type="button" disabled={islem === s.merchantOid || !d.hazir} onClick={() => void satirIslem(s.merchantOid, () => paytrSiparisSorgula(s.merchantOid))} className={ikinciButon}>
                        {islem === s.merchantOid ? <Loader2 size={12} className="animate-spin" /> : <Search size={12} />} PayTR&apos;den sorgula
                      </button>
                      {s.durum === "odendi" && kalan > 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setIadeAcik(iadeAcik === s.merchantOid ? null : s.merchantOid);
                            setIadeTutar(String(kalan).replace(".", ","));
                            setIadeNot("");
                            setIadeOnay(false);
                          }}
                          className={ikinciButon}
                        >
                          <RotateCcw size={12} /> İade
                        </button>
                      ) : null}
                    </span>
                  </div>
                  {iadeAcik === s.merchantOid ? (
                    <div className="flex flex-wrap items-end gap-2 rounded-lg bg-muted-bg/60 p-2.5">
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold">İade tutarı (en fazla {para(kalan)})</span>
                        <input value={iadeTutar} onChange={(e) => setIadeTutar(e.target.value)} inputMode="decimal" className="w-32 rounded-lg border border-border bg-background px-2 py-1.5 text-xs" />
                      </label>
                      <label className="flex min-w-[180px] flex-1 flex-col gap-1">
                        <span className="text-[11px] font-semibold">Not (isteğe bağlı)</span>
                        <input value={iadeNot} onChange={(e) => setIadeNot(e.target.value)} maxLength={300} className="rounded-lg border border-border bg-background px-2 py-1.5 text-xs" />
                      </label>
                      {iadeOnay ? (
                        <button
                          type="button"
                          disabled={islem === s.merchantOid}
                          onClick={async () => {
                            const tutar = Number(iadeTutar.replace(/\./g, "").replace(",", "."));
                            const r = await satirIslem(s.merchantOid, () => paytrIadeYap(s.merchantOid, tutar, iadeNot));
                            if (r.ok) setIadeAcik(null);
                            setIadeOnay(false);
                          }}
                          className="flex items-center gap-1.5 rounded-lg bg-destructive px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                        >
                          {islem === s.merchantOid ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />} Evet, {iadeTutar} ₺ iade et
                        </button>
                      ) : (
                        <button type="button" onClick={() => setIadeOnay(true)} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-white">
                          İadeyi onayla
                        </button>
                      )}
                      <button type="button" onClick={() => setIadeAcik(null)} className={ikinciButon}>
                        Vazgeç
                      </button>
                      <span className="w-full text-[11px] text-muted-text">İade karta PayTR üzerinden yapılır ve geri alınamaz. Lisans süresi otomatik kısaltılmaz.</span>
                    </div>
                  ) : null}
                  {m ? <SonucYazisi m={m} /> : null}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
