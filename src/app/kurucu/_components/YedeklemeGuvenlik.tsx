"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CloudUpload, DatabaseBackup, Loader2, RefreshCw, ShieldCheck, TriangleAlert, XCircle } from "lucide-react";
import { Card, SectionLabel } from "@/components/ui/Card";
import { DataTable } from "@/components/ui/Table";
import { StatusBadge } from "@/components/ui/Badge";
import { useKurucuStore } from "@/lib/kurucu-store";
import { kurucuYedekDurumu, kurucuYedekIste } from "@/app/actions/yedek";
import type { SunucuSagligi, YedekKaydi, YedekOzeti } from "@/lib/yedek-store";

/* Kurucu > Ayarlar > Yedekleme & Güvenlik — sunucudaki gelirler-yedek betiğinin yazdığı gerçek kayıtlar. */

const GECIKME_SAAT = 26;

function tarihSaat(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("tr-TR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function onceMetni(iso: string | null, simdi: number) {
  if (!iso) return "";
  const dk = Math.max(0, Math.round((simdi - new Date(iso).getTime()) / 60000));
  if (dk < 1) return "az önce";
  if (dk < 60) return `${dk} dk önce`;
  const sa = Math.round(dk / 60);
  if (sa < 48) return `${sa} saat önce`;
  return `${Math.round(sa / 24)} gün önce`;
}

function boyutMetni(b: number | null) {
  if (b === null || b === undefined) return "—";
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1024 ** 3) return `${(b / 1024 / 1024).toFixed(1)} MB`;
  return `${(b / 1024 ** 3).toFixed(2)} GB`;
}

function sureMetni(k: YedekKaydi) {
  if (!k.basladi || !k.bitti) return "—";
  const sn = Math.max(0, Math.round((new Date(k.bitti).getTime() - new Date(k.basladi).getTime()) / 1000));
  return sn < 60 ? `${sn} sn` : `${Math.floor(sn / 60)} dk ${sn % 60} sn`;
}

const DURUM_ETIKETI: Record<YedekKaydi["durum"], string> = {
  bekliyor: "Bekliyor",
  calisiyor: "Devam ediyor",
  basarili: "Başarılı",
  hatali: "Başarısız",
};
const TUR_ETIKETI: Record<YedekKaydi["tur"], string> = { otomatik: "Otomatik (Gece)", manuel: "Manuel", kontrol: "Kontrol" };

/** Bir sonraki 03:30 (Türkiye saati, UTC+3). */
function sonrakiOtomatik(simdi: number) {
  const tr = new Date(simdi + 3 * 3600_000);
  const hedef = Date.UTC(tr.getUTCFullYear(), tr.getUTCMonth(), tr.getUTCDate(), 3, 30) - 3 * 3600_000;
  return new Date(hedef > simdi ? hedef : hedef + 86_400_000).toISOString();
}

type KontrolDurumu = "Güvenli" | "Önerilir" | "Açık";
interface Kontrol {
  baslik: string;
  durum: KontrolDurumu;
  aciklama: string;
}

function sunucuKontrolleri(s: SunucuSagligi): Kontrol[] {
  const k: Kontrol[] = [];
  const ekle = (baslik: string, durum: KontrolDurumu, aciklama: string) => k.push({ baslik, durum, aciklama });

  ekle(
    "Güvenlik duvarı",
    s.ufw === "aktif" ? "Güvenli" : "Açık",
    s.ufw === "aktif" ? "Gelen bağlantılar varsayılan olarak engelleniyor." : "Sunucu güvenlik duvarı çalışmıyor. Sunucuda: gelirler-kalkan uygula",
  );
  const cfTamam = (s.cloudflare_kurali ?? 0) > 0 && (s.acik_web_kurali ?? 0) === 0;
  ekle(
    "Site yalnızca Cloudflare üzerinden erişilebilir",
    cfTamam ? "Güvenli" : "Açık",
    cfTamam
      ? "80/443 portları yalnızca Cloudflare IP'lerine açık; sunucu IP'sine doğrudan saldırı yapılamaz, DDoS Cloudflare'de karşılanır."
      : "80/443 portları herkese açık ya da Cloudflare kuralı yok — Cloudflare atlanabilir.",
  );
  ekle(
    "SSH kaba kuvvet koruması (fail2ban)",
    s.fail2ban === "aktif" ? "Güvenli" : "Açık",
    s.fail2ban === "aktif"
      ? `Çalışıyor. Bugüne kadar yasaklanan IP: ${s.yasakli_ip ?? 0}.`
      : "fail2ban çalışmıyor; SSH'ye parola deneme saldırıları sınırlanmıyor.",
  );
  ekle(
    "SSH parola ile giriş",
    s.ssh_sifre_girisi === "no" ? "Güvenli" : "Önerilir",
    s.ssh_sifre_girisi === "no" ? "Kapalı — yalnızca anahtar ile giriş yapılabiliyor." : "Parola ile SSH girişi açık; yalnızca anahtar ile girişe geçilmesi önerilir.",
  );
  ekle(
    "Otomatik güvenlik güncellemeleri",
    s.otomatik_guncelleme ? "Güvenli" : "Önerilir",
    s.otomatik_guncelleme ? "Güvenlik yamaları her gün kendiliğinden kuruluyor." : "Otomatik güncelleme kapalı.",
  );
  const bg = s.bekleyen_guvenlik ?? 0;
  if (s.yeniden_baslatma || bg > 0) {
    ekle(
      "Bekleyen güncelleme",
      "Önerilir",
      [bg > 0 ? `${bg} güvenlik güncellemesi bekliyor.` : "", s.yeniden_baslatma ? "Güncellemelerin etkinleşmesi için sunucunun yeniden başlatılması gerekiyor (sunucuda: reboot)." : ""]
        .filter(Boolean)
        .join(" "),
    );
  } else {
    ekle("Bekleyen güncelleme", "Güvenli", `Bekleyen güvenlik güncellemesi yok${s.bekleyen_guncelleme ? ` (${s.bekleyen_guncelleme} isteğe bağlı güncelleme var)` : ""}.`);
  }
  const disk = s.disk_yuzde ?? 0;
  ekle("Disk doluluğu", disk >= 90 ? "Açık" : disk >= 80 ? "Önerilir" : "Güvenli", `%${disk} dolu${s.bellek_yuzde != null ? `, bellek kullanımı %${s.bellek_yuzde}` : ""}.`);
  const uygOk = s.caddy === "aktif" && s.uygulama_http != null && s.uygulama_http >= 200 && s.uygulama_http < 500;
  ekle("Web sunucusu ve uygulama", uygOk ? "Güvenli" : "Açık", uygOk ? "Caddy ve uygulama yanıt veriyor." : `Caddy: ${s.caddy ?? "?"}, uygulama yanıt kodu: ${s.uygulama_http || "yok"}.`);
  if (s.sertifika_bitis) {
    const gun = Math.floor((new Date(s.sertifika_bitis).getTime() - new Date(s.olcum ?? Date.now()).getTime()) / 86_400_000);
    ekle("Sunucu TLS sertifikası", gun < 10 ? "Açık" : gun < 21 ? "Önerilir" : "Güvenli", `${gun} gün sonra yenilenmesi gerekiyor (Caddy otomatik yeniler).`);
  }
  ekle(
    "Cloudflare IP listesi güncellemesi",
    s.kalkan_cron ? "Güvenli" : "Önerilir",
    s.kalkan_cron ? "Güvenlik duvarındaki Cloudflare IP'leri her pazartesi tazeleniyor." : "Haftalık tazeleme kurulu değil.",
  );
  return k;
}

function uygulamaKontrolleri(ikiAsama: boolean): Kontrol[] {
  return [
    { baslik: "Web uygulama güvenlik duvarı (Cloudflare)", durum: "Güvenli", aciklama: "Saldırı araçları, açık tarama yolları (/.env, /wp-login vb.) ve izinsiz HTTP yöntemleri engelleniyor; giriş ve kayıt formlarında hız sınırı var." },
    { baslik: "Güvenlik başlıkları", durum: "Güvenli", aciklama: "İçerik güvenlik politikası (CSP), HSTS, clickjacking ve MIME-sniffing korumaları canlıda etkin." },
    { baslik: "Oturum çerezleri", durum: "Güvenli", aciklama: "Oturum ve kurucu kimlik çerezleri HttpOnly, Secure ve imzalı; sahte çerez kabul edilmez." },
    {
      baslik: "Kurucu hesabı iki aşamalı doğrulama",
      durum: ikiAsama ? "Güvenli" : "Önerilir",
      aciklama: ikiAsama ? "Etkin." : "Roller & İzinler sekmesinden Authenticator uygulamasıyla etkinleştirmeniz önerilir.",
    },
  ];
}

function KontrolListesi({ liste }: { liste: Kontrol[] }) {
  return (
    <div className="flex flex-col divide-y divide-border">
      {liste.map((c) => (
        <div key={c.baslik} className="flex items-start justify-between gap-3 py-2.5 text-sm">
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-foreground">{c.baslik}</span>
            <span className="text-xs text-muted-text">{c.aciklama}</span>
          </div>
          <div className="shrink-0">
            <StatusBadge status={c.durum} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function YedeklemeGuvenlik() {
  const store = useKurucuStore();
  const [ozet, setOzet] = useState<YedekOzeti | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const [yukleniyor, setYukleniyor] = useState(true);
  const [istek, setIstek] = useState<"manuel" | "kontrol" | null>(null);
  const [simdi, setSimdi] = useState(() => Date.now());

  const uygula = useCallback((r: Awaited<ReturnType<typeof kurucuYedekDurumu>>) => {
    if (r.ok) {
      setOzet(r.ozet);
      setHata(null);
    } else setHata(r.hata);
    setSimdi(Date.now());
    setYukleniyor(false);
  }, []);
  const yukle = useCallback(() => kurucuYedekDurumu().then(uygula), [uygula]);

  useEffect(() => {
    let iptal = false;
    kurucuYedekDurumu().then((r) => {
      if (!iptal) uygula(r);
    });
    return () => {
      iptal = true;
    };
  }, [uygula]);

  // Sunucuda iş bekliyor/sürüyorsa 15 sn'de bir tazele
  const bekleyen = ozet?.bekleyen ?? null;
  useEffect(() => {
    if (!bekleyen) return;
    const t = setInterval(() => void yukle(), 15_000);
    return () => clearInterval(t);
  }, [bekleyen, yukle]);

  const iste = async (tur: "manuel" | "kontrol") => {
    setIstek(tur);
    const r = await kurucuYedekIste(tur);
    setIstek(null);
    if (r.ok) {
      store?.pushToast(
        tur === "manuel" ? "Yedek isteği sunucuya iletildi; en geç 5 dakika içinde başlar." : "Kontrol isteği sunucuya iletildi; en geç 5 dakika içinde güncellenir.",
        "success",
      );
      void yukle();
    } else store?.pushToast(r.hata, "destructive");
  };

  const son = ozet?.sonBasarili ?? null;
  const gecikti = !son?.bitti || simdi - new Date(son.bitti).getTime() > GECIKME_SAAT * 3600_000;
  const sonTest = ozet?.sonTest ?? null;
  const sunucu = ozet?.saglik ? sunucuKontrolleri(ozet.saglik) : [];
  const uygulama = uygulamaKontrolleri(Boolean(store?.twoFactor?.enabled));
  const sorunSayisi = [...sunucu, ...uygulama].filter((c) => c.durum !== "Güvenli").length;

  const satirlar = (ozet?.kayitlar ?? []).map((k) => ({
    id: String(k.id),
    zaman: tarihSaat(k.bitti ?? k.basladi ?? k.istendi),
    tur: TUR_ETIKETI[k.tur] ?? k.tur,
    Durum: DURUM_ETIKETI[k.durum] ?? k.durum,
    db: boyutMetni(k.dbBoyut),
    dosya: k.dosyaSayisi != null ? `${k.dosyaSayisi} dosya · ${boyutMetni(k.dosyaBoyut)}` : "—",
    bulut: k.bulut ? "R2 ✓" : k.durum === "basarili" ? "—" : "",
    testDurum: k.geriYuklemeTesti === "basarili" ? "Başarılı" : k.geriYuklemeTesti === "hatali" ? "Başarısız" : "—",
    sure: sureMetni(k),
    mesaj: k.mesaj ?? "",
  }));

  return (
    <div className="flex flex-col gap-5">
      {hata ? (
        <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-xs text-red-900">{hata}</div>
      ) : null}

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <DatabaseBackup size={16} className="text-primary" />
            <SectionLabel>GÜNLÜK YEDEKLEME</SectionLabel>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setYukleniyor(true);
                void yukle();
              }}
              className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground/80 hover:border-primary hover:text-primary"
            >
              <RefreshCw size={13} className={yukleniyor ? "animate-spin" : ""} /> Yenile
            </button>
            <button
              type="button"
              disabled={istek !== null || Boolean(bekleyen)}
              onClick={() => void iste("manuel")}
              className="flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1B3696] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {istek === "manuel" || bekleyen?.tur === "manuel" ? <Loader2 size={13} className="animate-spin" /> : <CloudUpload size={13} />}
              {bekleyen && bekleyen.tur !== "kontrol" ? (bekleyen.durum === "calisiyor" ? "Yedekleniyor..." : "Sırada...") : "Şimdi Yedekle"}
            </button>
          </div>
        </div>

        {yukleniyor && !ozet ? (
          <div className="flex items-center gap-2 text-sm text-muted-text">
            <Loader2 size={14} className="animate-spin" /> Yükleniyor...
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            <div className={`rounded-xl border px-4 py-3 ${gecikti ? "border-red-300 bg-red-50" : "border-emerald-200 bg-emerald-50"}`}>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-text">
                {gecikti ? <XCircle size={13} className="text-red-600" /> : <CheckCircle2 size={13} className="text-emerald-600" />}
                Son başarılı yedek
              </div>
              <div className="mt-1 text-sm font-bold text-foreground">{son ? tarihSaat(son.bitti) : "Henüz yok"}</div>
              <div className="text-xs text-muted-text">
                {son ? `${onceMetni(son.bitti, simdi)} · veritabanı ${boyutMetni(son.dbBoyut)}, ${son.dosyaSayisi ?? 0} dosya` : "Sunucuda kurulum bekleniyor."}
                {gecikti && son ? ` — ${GECIKME_SAAT} saatten eski!` : ""}
              </div>
            </div>
            <div
              className={`rounded-xl border px-4 py-3 ${
                sonTest?.geriYuklemeTesti === "hatali" ? "border-red-300 bg-red-50" : sonTest ? "border-emerald-200 bg-emerald-50" : "border-border bg-muted-bg/40"
              }`}
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-text">
                {sonTest?.geriYuklemeTesti === "hatali" ? <TriangleAlert size={13} className="text-red-600" /> : <ShieldCheck size={13} className="text-emerald-600" />}
                Son geri yükleme testi
              </div>
              <div className="mt-1 text-sm font-bold text-foreground">{sonTest ? tarihSaat(sonTest.bitti) : "Henüz yapılmadı"}</div>
              <div className="text-xs text-muted-text">
                {sonTest
                  ? `${sonTest.geriYuklemeTesti === "basarili" ? "Başarılı" : "Sorunlu"} · ${sonTest.tabloSayisi ?? "?"} tablo, ${sonTest.satirSayisi ?? "?"} satır geri yüklendi`
                  : "Her pazar gecesi yedek gerçekten geri yüklenip doğrulanır."}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted-bg/40 px-4 py-3">
              <div className="text-xs font-semibold text-muted-text">Sonraki otomatik yedek</div>
              <div className="mt-1 text-sm font-bold text-foreground">{tarihSaat(sonrakiOtomatik(simdi))}</div>
              <div className="text-xs text-muted-text">
                {bekleyen
                  ? `İstek #${bekleyen.id} ${bekleyen.durum === "calisiyor" ? "sunucuda çalışıyor" : "sunucuya iletildi, 5 dk içinde başlar"}.`
                  : "Her gece 03:30 · hata olursa e-posta uyarısı gelir."}
              </div>
            </div>
          </div>
        )}

        <p className="text-xs text-muted-text">
          Her yedekte veritabanı, yüklenen dosyalar (destek ekleri vb.) ve sunucu ayarları şifrelenerek alınır; şifre çözme anahtarı yalnızca sizin
          bilgisayarınızdadır. Sunucuda son 7 gün, Cloudflare R2&apos;de son 30 gün ve her ayın ilk yedeği 1 yıl saklanır.
        </p>

        <DataTable
          columns={[
            { key: "zaman", label: "Zaman" },
            { key: "tur", label: "Tür" },
            { key: "Durum", label: "Durum" },
            { key: "db", label: "Veritabanı" },
            { key: "dosya", label: "Dosyalar" },
            { key: "bulut", label: "Uzak kopya" },
            { key: "testDurum", label: "Geri yükleme testi" },
            { key: "sure", label: "Süre" },
            { key: "mesaj", label: "Ayrıntı" },
          ]}
          rows={satirlar}
          rowKey={(r) => r.id}
          emptyMessage="Henüz panele yazılmış yedek kaydı yok. Sunucuda gelirler-yedek kurulumunu yapın."
        />
      </Card>

      <Card className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ShieldCheck size={16} className="text-primary" />
            <SectionLabel>GÜVENLİK DURUMU {sorunSayisi > 0 ? `(${sorunSayisi} öneri)` : "(Her Şey Güvenli)"}</SectionLabel>
          </div>
          <button
            type="button"
            disabled={istek !== null || Boolean(bekleyen)}
            onClick={() => void iste("kontrol")}
            className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {istek === "kontrol" || bekleyen?.tur === "kontrol" ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
            Sunucuyu Yeniden Kontrol Et
          </button>
        </div>
        <div className="text-[11px] font-bold tracking-wide text-muted-text">
          SUNUCU {ozet?.saglikZamani ? `· son ölçüm ${tarihSaat(ozet.saglikZamani)} (${onceMetni(ozet.saglikZamani, simdi)})` : ""}
        </div>
        {sunucu.length ? (
          <KontrolListesi liste={sunucu} />
        ) : (
          <p className="text-xs text-muted-text">Sunucudan henüz ölçüm gelmedi. İlk yedekle birlikte burası dolar.</p>
        )}
        <div className="mt-2 text-[11px] font-bold tracking-wide text-muted-text">UYGULAMA</div>
        <KontrolListesi liste={uygulama} />
      </Card>
    </div>
  );
}
