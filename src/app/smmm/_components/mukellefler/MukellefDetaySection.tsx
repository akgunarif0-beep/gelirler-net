"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ExternalLink,
  FileStack,
  Landmark,
  Loader2,
  Mail,
  MapPin,
  Phone,
  PiggyBank,
  ShieldCheck,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";
import { Card, PageHeading } from "@/components/ui/Card";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { useSmmmStore, type Mukellef } from "@/lib/smmm-store";
import { cn } from "@/lib/utils";

/**
 * Mükellef Portal (app.mukellefportal.com) rakip incelemesinde görülen
 * mükellef detay sayfasını model alır: bağlı kurum (GİB/SGK) bilgileri,
 * portal kısayolları, firma dosyaları, Bağ-Kur ve sözleşme takibi, e-belge
 * bağlantı rozetleri. Buradaki HİÇBİR alan gerçek bir GİB/SGK sunucusuna
 * bağlanmaz — "Bilgileri Doğrula" yalnızca alanların dolu olduğunu kontrol
 * edip demo bir doğrulama damgası basar.
 */

const PORTAL_KISAYOLLARI = [
  { label: "Dijital Vergi Dairesi", href: "https://dijital.gib.gov.tr" },
  { label: "GİB İnteraktif Vergi Dairesi", href: "https://ivd.gib.gov.tr" },
  { label: "Gelir İdaresi Başkanlığı", href: "https://www.gib.gov.tr" },
  { label: "SGK e-Bildirge", href: "https://uyg.sgk.gov.tr/EBildirgeV2" },
  { label: "SGK e-Devlet", href: "https://www.turkiye.gov.tr" },
  { label: "e-Arşiv Portalı", href: "https://earsivportal.efatura.gov.tr" },
];

function seeded01(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000;
}

interface MockDosya {
  id: string;
  ad: string;
  boyut: string;
  tarih: string;
}

export function MukellefDetaySection({ mukellefId }: { mukellefId: string }) {
  const store = useSmmmStore();
  const mukellef = store?.mukellefListesi.find((m) => m.id === mukellefId);

  if (!store || !mukellef) {
    return (
      <div className="flex flex-col gap-4">
        <Link
          href="/smmm/mukelleflerim"
          className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-text hover:text-foreground"
        >
          <ArrowLeft size={14} />
          Mükelleflerim
        </Link>
        <p className="text-sm text-muted-text">Mükellef bulunamadı.</p>
      </div>
    );
  }

  const eFaturaBagli = store.ofisEntegrasyonlari["gib-e-beyanname"]?.bagli ?? false;
  const sgkBagli = store.ofisEntegrasyonlari["sgk-e-bildirge"]?.bagli ?? false;
  const eTebligatBagli = store.ofisEntegrasyonlari["e-tebligat-ptt-gib"]?.bagli ?? false;

  const eBelgeDurumu = {
    eFatura: seeded01(`${mukellef.id}-efatura`) > 0.3,
    eIrsaliye: seeded01(`${mukellef.id}-eirsaliye`) > 0.45,
    eDefter: seeded01(`${mukellef.id}-edefter`) > 0.4,
  };

  return (
    <div className="flex flex-col gap-4 pb-6">
      <Link
        href="/smmm/mukelleflerim"
        className="flex w-fit items-center gap-1.5 text-sm font-medium text-muted-text hover:text-foreground"
      >
        <ArrowLeft size={14} />
        Mükelleflerim
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D9488]/10 text-[#0D9488]">
            <Building2 size={20} />
          </div>
          <div>
            <PageHeading title={mukellef.name} subtitle={`VKN/TCKN: ${mukellef.vkn} · ${mukellef.type}`} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={mukellef.status} />
          <Badge tone={mukellef.sozlesmeDurumu === "Aktif" ? "success" : "muted"}>
            Sözleşme {mukellef.sozlesmeDurumu}
          </Badge>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
        <TriangleAlert size={15} className="mt-0.5 shrink-0" />
        <span>
          <strong>Demo/Simülasyon:</strong> Bu sayfadaki GİB/SGK bilgileri, dosya yükleme ve doğrulama adımlarının
          hiçbiri gerçek bir kuruma bağlanmaz. Gerçek hayatta bu bilgiler mükellefin GİB/SGK yetkilendirmesiyle
          alınır ve mali mühür/e-imza ile korunur.
        </span>
      </div>

      <FirmaBilgileriKart mukellef={mukellef} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <KurumBilgisiKart
          baslik="GİB Bilgileri"
          icon={Landmark}
          bagli={eFaturaBagli}
          entegrasyonHref="/smmm/ayarlar/entegrasyon-ayarlari"
          alanlar={[
            { key: "gibKullaniciAdi", label: "Kullanıcı Adı", value: mukellef.gibKullaniciAdi },
            { key: "gibParola", label: "GİB Parola", value: mukellef.gibParola, type: "password" },
            { key: "gibSifre", label: "GİB Şifre", value: mukellef.gibSifre, type: "password" },
          ]}
          dogrulandi={mukellef.gibDogrulandi}
          onKaydet={(patch) => store.updateMukellef(mukellef.id, patch)}
          onDogrula={(zaman) => store.updateMukellef(mukellef.id, { gibDogrulandi: zaman })}
          mukellef={mukellef}
          pushToast={store.pushToast}
        />
        <KurumBilgisiKart
          baslik="SGK Bilgileri"
          icon={ShieldCheck}
          bagli={sgkBagli}
          entegrasyonHref="/smmm/ayarlar/entegrasyon-ayarlari"
          alanlar={[
            { key: "sgkIsyeriKodu", label: "İşyeri Kodu", value: mukellef.sgkIsyeriKodu },
            { key: "sgkKullaniciKodu", label: "Kullanıcı Kodu", value: mukellef.sgkKullaniciKodu },
            { key: "sgkIsyeriSifresi", label: "İşyeri Şifresi", value: mukellef.sgkIsyeriSifresi, type: "password" },
          ]}
          dogrulandi={mukellef.sgkDogrulandi}
          onKaydet={(patch) => store.updateMukellef(mukellef.id, patch)}
          onDogrula={(zaman) => store.updateMukellef(mukellef.id, { sgkDogrulandi: zaman })}
          mukellef={mukellef}
          pushToast={store.pushToast}
        />
      </div>

      <Card className="flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <ExternalLink size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">Portal Kısayolları</h3>
            <p className="text-xs text-muted-text">
              {mukellef.name} için GİB/SGK resmi portallarına hızlı erişim. e-Tebligat (UETS) durumu:{" "}
              {eTebligatBagli ? (
                <span className="font-semibold text-success-text">Bağlı</span>
              ) : (
                <span className="font-semibold text-muted-text">Bağlı Değil</span>
              )}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {PORTAL_KISAYOLLARI.map((p) => (
            <a
              key={p.href}
              href={p.href}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-primary hover:text-primary"
            >
              <ExternalLink size={13} className="shrink-0" />
              {p.label}
            </a>
          ))}
        </div>
      </Card>

      <FirmaDosyalariKart />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BagKurKart mukellef={mukellef} onKaydet={(patch) => store.updateMukellef(mukellef.id, patch)} pushToast={store.pushToast} />
        <SozlesmeKart mukellef={mukellef} onKaydet={(patch) => store.updateMukellef(mukellef.id, patch)} pushToast={store.pushToast} />
      </div>

      <Card className="flex flex-col gap-3">
        <h3 className="text-sm font-bold text-foreground">E-Belge Bağlantı Durumu</h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <EBelgeRozeti label="E-Fatura" bagli={eBelgeDurumu.eFatura} />
          <EBelgeRozeti label="E-İrsaliye" bagli={eBelgeDurumu.eIrsaliye} />
          <EBelgeRozeti label="E-Defter" bagli={eBelgeDurumu.eDefter} />
        </div>
      </Card>
    </div>
  );
}

function EBelgeRozeti({ label, bagli }: { label: string; bagli: boolean }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-background px-3 py-2.5 text-sm">
      <span className="font-medium text-foreground">{label}</span>
      <Badge tone={bagli ? "success" : "muted"}>{bagli ? "Bağlı" : "Bağlı Değil"}</Badge>
    </div>
  );
}

function FirmaBilgileriKart({ mukellef }: { mukellef: Mukellef }) {
  const satirlar: { label: string; value: string; icon: React.ElementType }[] = [
    { label: "Vergi Dairesi", value: mukellef.vergiDairesi, icon: Landmark },
    { label: "Mersis No", value: mukellef.mersisNo, icon: Building2 },
    { label: "Ticaret Sicil No", value: mukellef.ticaretSicilNo, icon: Building2 },
    { label: "İl / İlçe", value: `${mukellef.il} / ${mukellef.ilce}`, icon: MapPin },
    { label: "Adres", value: mukellef.adres, icon: MapPin },
    { label: "Telefon", value: mukellef.telefon, icon: Phone },
    { label: "E-posta", value: mukellef.ePosta, icon: Mail },
  ];

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
            <Building2 size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-foreground">Firma Bilgileri</h3>
            <p className="text-xs text-muted-text">Mükellefin GİB/MERSİS kayıt ve iletişim bilgileri (salt okunur).</p>
          </div>
        </div>
        <Link
          href="/smmm/mukelleflerim"
          className="text-xs font-medium text-primary hover:underline"
        >
          Düzenle
        </Link>
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {satirlar.map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="flex items-start gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            <Icon size={14} className="mt-0.5 shrink-0 text-muted-text" />
            <div>
              <p className="text-xs text-muted-text">{label}</p>
              <p className="font-medium text-foreground">{value && value.trim() ? value : "—"}</p>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function KurumBilgisiKart({
  baslik,
  icon: Icon,
  bagli,
  entegrasyonHref,
  alanlar,
  dogrulandi,
  onKaydet,
  onDogrula,
  mukellef,
  pushToast,
}: {
  baslik: string;
  icon: React.ElementType;
  bagli: boolean;
  entegrasyonHref: string;
  alanlar: { key: keyof Mukellef; label: string; value: string; type?: "text" | "password" }[];
  dogrulandi: string;
  onKaydet: (patch: Partial<Mukellef>) => void;
  onDogrula: (zaman: string) => void;
  mukellef: Mukellef;
  pushToast: (message: string, tone?: "success" | "info" | "destructive") => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(alanlar.map((a) => [a.key as string, a.value])),
  );
  const [dogrulaniyor, setDogrulaniyor] = useState(false);

  const doluMu = alanlar.every((a) => (values[a.key as string] ?? "").trim().length > 0);

  // Alan bazlı kaydetme (onBlur) sessizdir — her alan için ayrı bir toast
  // göstermek, uygulamanın genelindeki "tek aksiyon = tek toast" düzenine
  // aykırı olur. Toast yalnızca aşağıdaki "Bilgileri Doğrula" aksiyonunda
  // gösterilir.
  const kaydetSessiz = () => {
    onKaydet(values as Partial<Mukellef>);
  };

  const dogrula = async () => {
    if (!bagli) {
      pushToast(
        "Önce Ayarlar > Entegrasyon Ayarları'ndan ofis düzeyinde bağlantı kurmanız gerekir.",
        "destructive",
      );
      return;
    }
    if (!doluMu) {
      pushToast("Lütfen tüm alanları doldurun.", "destructive");
      return;
    }
    onKaydet(values as Partial<Mukellef>);
    setDogrulaniyor(true);
    await new Promise((resolve) => setTimeout(resolve, 700));
    setDogrulaniyor(false);
    const pad = (n: number) => String(n).padStart(2, "0");
    const d = new Date();
    const zaman = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    onDogrula(zaman);
    pushToast(`${baslik} doğrulandı (demo) — ${mukellef.name}.`, "success");
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0D9488]/10 text-[#0D9488]">
          <Icon size={16} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground">{baslik}</h3>
          {!bagli ? (
            <Link href={entegrasyonHref} className="text-xs text-primary hover:underline">
              Ofis bağlantısı kurulmamış — Entegrasyon Ayarları&apos;na git
            </Link>
          ) : (
            <p className="text-xs text-muted-text">Mükellefe özel kimlik bilgileri</p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {alanlar.map((a) => (
          <label key={a.key as string} className="flex flex-col gap-1 text-xs">
            <span className="font-medium text-foreground">{a.label}</span>
            <input
              type={a.type === "password" ? "password" : "text"}
              value={values[a.key as string] ?? ""}
              onChange={(e) => setValues((prev) => ({ ...prev, [a.key as string]: e.target.value }))}
              onBlur={kaydetSessiz}
              placeholder="-"
              className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm outline-none focus:border-[#0D9488]"
            />
          </label>
        ))}
      </div>

      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={dogrula}
          disabled={dogrulaniyor}
          className="flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0b7d73] disabled:opacity-60"
        >
          {dogrulaniyor ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
          {dogrulaniyor ? "Doğrulanıyor..." : "Bilgileri Doğrula"}
        </button>
        {dogrulandi ? (
          <span className="text-xs font-medium text-success-text">Doğrulandı · {dogrulandi}</span>
        ) : (
          <span className="text-xs text-muted-text">Henüz doğrulanmadı.</span>
        )}
      </div>
    </Card>
  );
}

function FirmaDosyalariKart() {
  const [dosyalar, setDosyalar] = useState<MockDosya[]>([]);

  const dosyaEkle = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const pad = (n: number) => String(n).padStart(2, "0");
    const d = new Date();
    const tarih = `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
    const yeni: MockDosya[] = Array.from(files).map((f, i) => ({
      id: `dosya-${Date.now()}-${i}`,
      ad: f.name,
      boyut: f.size > 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`,
      tarih,
    }));
    setDosyalar((prev) => [...yeni, ...prev]);
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EFF6FF] text-primary">
          <FileStack size={16} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground">Firma Dosyaları</h3>
          <p className="text-xs text-muted-text">
            Vergi levhası, sözleşme, yetki belgesi ve diğer resmi evrakları yükleyin (demo — dosyalar yalnızca bu
            oturumda görünür).
          </p>
        </div>
      </div>

      <label
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          dosyaEkle(e.dataTransfer.files);
        }}
        className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border bg-background px-4 py-6 text-center transition-colors hover:border-[#0D9488]"
      >
        <Upload size={18} className="text-muted-text" />
        <span className="text-sm font-medium text-foreground">Dosyaları buraya sürükleyip bırakın ya da seçin</span>
        <span className="text-xs text-muted-text">PDF, Excel, Word veya görsel — maksimum 20 MB</span>
        <input type="file" multiple className="sr-only" onChange={(e) => dosyaEkle(e.target.files)} />
      </label>

      {dosyalar.length > 0 ? (
        <ul className="flex flex-col gap-1.5">
          {dosyalar.map((d) => (
            <li
              key={d.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2 text-xs"
            >
              <span className="flex-1 truncate font-medium text-foreground">{d.ad}</span>
              <span className="shrink-0 text-muted-text">{d.boyut}</span>
              <span className="shrink-0 text-muted-text">{d.tarih}</span>
              <button
                type="button"
                onClick={() => setDosyalar((prev) => prev.filter((x) => x.id !== d.id))}
                aria-label="Kaldır"
                className="shrink-0 text-muted-text hover:text-destructive-text"
              >
                <X size={13} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-text">Henüz dosya yüklenmemiş.</p>
      )}
    </Card>
  );
}

function BagKurKart({
  mukellef,
  onKaydet,
  pushToast,
}: {
  mukellef: Mukellef;
  onKaydet: (patch: Partial<Mukellef>) => void;
  pushToast: (message: string, tone?: "success" | "info" | "destructive") => void;
}) {
  const [bagkurNo, setBagkurNo] = useState(mukellef.bagkurNo);
  const [bagkurPrim, setBagkurPrim] = useState(mukellef.bagkurPrim);

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    onKaydet({ bagkurNo, bagkurPrim });
    pushToast("Bağ-Kur bilgileri kaydedildi.", "success");
  };

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FDF4E7] text-[#B45309]">
          <PiggyBank size={16} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground">Bağ-Kur Bilgileri</h3>
          <p className="text-xs text-muted-text">
            Mükellefin Bağ-Kur numarası ve aylık primi — Ödeme &gt; Aylık Ödeme Listesi&apos;nde ayrı bir kalem
            olarak toplama dahil edilir.
          </p>
        </div>
      </div>
      <form onSubmit={kaydet} className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-foreground">Bağ-Kur No</span>
          <input
            value={bagkurNo}
            onChange={(e) => setBagkurNo(e.target.value)}
            placeholder="-"
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm outline-none focus:border-[#0D9488]"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs">
          <span className="font-medium text-foreground">Aylık Prim (₺)</span>
          <input
            value={bagkurPrim}
            onChange={(e) => setBagkurPrim(e.target.value)}
            placeholder="-"
            className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm outline-none focus:border-[#0D9488]"
          />
        </label>
        <button
          type="submit"
          className="flex w-fit items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground/80 transition-colors hover:border-[#0D9488] hover:text-[#0D9488] sm:col-span-2"
        >
          <Check size={12} />
          Kaydet
        </button>
      </form>
    </Card>
  );
}

function SozlesmeKart({
  mukellef,
  onKaydet,
  pushToast,
}: {
  mukellef: Mukellef;
  onKaydet: (patch: Partial<Mukellef>) => void;
  pushToast: (message: string, tone?: "success" | "info" | "destructive") => void;
}) {
  const toggle = (durum: Mukellef["sozlesmeDurumu"]) => {
    onKaydet({ sozlesmeDurumu: durum });
    pushToast(`Sözleşme durumu "${durum}" olarak güncellendi.`, "success");
  };

  return (
    <Card className="flex flex-col gap-3">
      <h3 className="text-sm font-bold text-foreground">Sözleşme / Durum Bilgileri</h3>
      <div className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="text-muted-text">Sözleşme No</span>
          <span className="font-semibold text-foreground">{mukellef.sozlesmeNo}</span>
        </div>
        <div className="flex items-center justify-between border-b border-border pb-2">
          <span className="text-muted-text">Sözleşme Tarihi</span>
          <span className="font-semibold text-foreground">{mukellef.sozlesmeTarihi}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-text">Sözleşme Durumu</span>
          <div className="flex gap-1.5">
            {(["Aktif", "Pasif"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => toggle(d)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
                  mukellef.sozlesmeDurumu === d
                    ? "bg-[#0D9488] text-white"
                    : "bg-muted-bg text-muted-text hover:text-foreground",
                )}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
